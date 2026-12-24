-- Migration: escrow_upi_otp.sql
-- Target: TEST Supabase project only. Do NOT run on production without testing.

-- ============================================================
-- 1. Escrow columns on orders
-- ============================================================
alter table public.orders add column if not exists payment_status text default 'pending_payment';
alter table public.orders add column if not exists upi_ref_id text;
alter table public.orders add column if not exists escrow_amount numeric default 0;
alter table public.orders add column if not exists escrow_released_at timestamptz;

-- ============================================================
-- 2. order_otps table (secure hash only)
-- ============================================================
create table if not exists public.order_otps (
  order_id uuid primary key references public.orders(id) on delete cascade,
  otp_hash text not null,
  attempts int default 0,
  verified boolean default false,
  created_at timestamptz default now()
);

alter table public.order_otps enable row level security;

-- Only the buyer who owns the order may read its OTP row.
drop policy if exists "order_otps_buyer_select" on public.order_otps;
create policy "order_otps_buyer_select" on public.order_otps for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_otps.order_id
        and (o.buyer_id = auth.uid()::text or o.auth_user_id = auth.uid())
    )
  );

-- Only the buyer who owns the order may insert its OTP row.
drop policy if exists "order_otps_buyer_insert" on public.order_otps;
create policy "order_otps_buyer_insert" on public.order_otps for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_otps.order_id
        and (o.buyer_id = auth.uid()::text or o.auth_user_id = auth.uid())
    )
  );

-- ============================================================
-- 3. Secure delivery OTP verification RPC
-- ============================================================
create extension if not exists pgcrypto;

create or replace function public.verify_delivery_otp(p_order_id uuid, p_otp text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_otp record;
  v_hash text;
  v_is_admin boolean;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return json_build_object('success', false, 'error', 'Order not found');
  end if;

  v_is_admin := exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );

  if not (v_is_admin or v_order.farmer_id = auth.uid()::text) then
    return json_build_object('success', false, 'error', 'Not authorized');
  end if;

  select * into v_otp from public.order_otps where order_id = p_order_id;
  if not found then
    return json_build_object('success', false, 'error', 'OTP not found');
  end if;

  if coalesce(v_otp.verified, false) then
    return json_build_object('success', false, 'error', 'Already verified');
  end if;

  if coalesce(v_otp.attempts, 0) >= 5 then
    return json_build_object('success', false, 'error', 'Max attempts exceeded');
  end if;

  v_hash := encode(digest(coalesce(p_otp, ''), 'sha256'), 'hex');

  if v_hash <> v_otp.otp_hash then
    update public.order_otps
      set attempts = coalesce(attempts, 0) + 1
      where order_id = p_order_id;
    return json_build_object('success', false, 'error', 'Invalid OTP');
  end if;

  update public.order_otps set verified = true where order_id = p_order_id;
  update public.orders
    set status = 'delivered',
        payment_status = 'released_to_farmer',
        escrow_released_at = now()
    where id = p_order_id;

  return json_build_object('success', true);
end;
$$;

grant execute on function public.verify_delivery_otp(uuid, text) to authenticated;