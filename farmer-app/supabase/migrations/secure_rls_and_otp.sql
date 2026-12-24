-- Migration: secure_rls_and_otp.sql
-- Target: TEST Supabase project only. Do NOT run on production without testing.
-- Rollback: see the commented section at the bottom of this file.

-- ============================================================
-- 1. Add auth_user_id uuid columns (keep existing farmer_id text intact)
-- ============================================================
alter table public.profiles add column if not exists auth_user_id uuid;
alter table public.orders add column if not exists auth_user_id uuid;
alter table public.crops add column if not exists auth_user_id uuid;

-- ============================================================
-- 2. Create order_otps table (delivery OTP stored server-side)
-- ============================================================
create table if not exists public.order_otps (
  order_id uuid primary key references public.orders(id) on delete cascade,
  otp text not null,
  attempts int default 0,
  verified_at timestamptz
);

alter table public.order_otps enable row level security;

-- Only the buyer who owns the order can read its OTP. Farmers cannot.
create policy "order_otps_buyer_select" on public.order_otps for select
  using (
    exists (
      select 1 from public.orders o
      where o.id::text = order_otps.order_id::text
        and (o.auth_user_id = auth.uid() or o.buyer_id = auth.uid()::text)
    )
  );

-- ============================================================
-- 3. Strict RLS policies using auth_user_id = auth.uid()
-- ============================================================

-- profiles: owner only
alter table public.profiles enable row level security;
drop policy if exists "profiles_read_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_read_own" on public.profiles for select
  using (auth_user_id = auth.uid() or id = auth.uid());
create policy "profiles_update_own" on public.profiles for update
  using (auth_user_id = auth.uid() or id = auth.uid())
  with check (auth_user_id = auth.uid() or id = auth.uid());

-- crops: public read (marketplace), owner write
alter table public.crops enable row level security;
drop policy if exists "crops_public_read" on public.crops;
drop policy if exists "crops_owner_write" on public.crops;
create policy "crops_public_read" on public.crops for select using (true);
create policy "crops_owner_write" on public.crops for all
  using (auth_user_id = auth.uid() or farmer_id = auth.uid()::text)
  with check (auth_user_id = auth.uid() or farmer_id = auth.uid()::text);

-- orders: buyer reads own, farmer reads involved, buyer inserts, involved update
alter table public.orders enable row level security;
drop policy if exists "orders_read_own" on public.orders;
drop policy if exists "orders_insert_buyer" on public.orders;
drop policy if exists "orders_update_involved" on public.orders;
create policy "orders_read_own" on public.orders for select
  using (auth_user_id = auth.uid() or buyer_id = auth.uid()::text or farmer_id = auth.uid()::text);
create policy "orders_insert_buyer" on public.orders for insert
  with check (auth_user_id = auth.uid() or buyer_id = auth.uid()::text);
create policy "orders_update_involved" on public.orders for update
  using (auth_user_id = auth.uid() or buyer_id = auth.uid()::text or farmer_id = auth.uid()::text)
  with check (auth_user_id = auth.uid() or buyer_id = auth.uid()::text or farmer_id = auth.uid()::text);

-- Helpful indexes
create index if not exists idx_orders_auth_user_id on public.orders (auth_user_id);
create index if not exists idx_crops_auth_user_id on public.crops (auth_user_id);
create index if not exists idx_profiles_auth_user_id on public.profiles (auth_user_id);

-- ============================================================
-- ROLLBACK (commented out - uncomment to revert)
-- ============================================================
-- drop policy if exists "order_otps_buyer_select" on public.order_otps;
-- drop table if exists public.order_otps;
-- drop policy if exists "profiles_read_own" on public.profiles;
-- drop policy if exists "profiles_update_own" on public.profiles;
-- drop policy if exists "crops_public_read" on public.crops;
-- drop policy if exists "crops_owner_write" on public.crops;
-- drop policy if exists "orders_read_own" on public.orders;
-- drop policy if exists "orders_insert_buyer" on public.orders;
-- drop policy if exists "orders_update_involved" on public.orders;
-- alter table public.profiles disable row level security;
-- alter table public.crops disable row level security;
-- alter table public.orders disable row level security;
-- alter table public.order_otps disable row level security;
-- alter table public.profiles drop column if exists auth_user_id;
-- alter table public.orders drop column if exists auth_user_id;
-- alter table public.crops drop column if exists auth_user_id;
-- drop index if exists public.idx_orders_auth_user_id;
-- drop index if exists public.idx_crops_auth_user_id;
-- drop index if exists public.idx_profiles_auth_user_id;
