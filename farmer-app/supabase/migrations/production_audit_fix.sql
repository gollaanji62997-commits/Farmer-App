-- Production audit fix migration (idempotent)
-- Run this in the Supabase SQL Editor. Safe to run multiple times.

-- 1. Orders: UUID primary key with auto-generation + human-readable code columns.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders'
      and column_name = 'id' and data_type <> 'uuid'
  ) then
    if not exists (
      select 1 from public.orders
      where id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) then
      alter table public.orders
        alter column id type uuid using id::uuid,
        alter column id set default uuid_generate_v4();
    end if;
  end if;
end $$;

alter table public.orders add column if not exists order_code text;
alter table public.orders add column if not exists reference_code text;
create index if not exists idx_orders_order_code on public.orders (order_code);

-- 2. Farmer verification flag on profiles.
alter table public.profiles add column if not exists is_verified boolean not null default false;

-- 3. Disputes / complaints table.
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id text,
  raised_by_name text,
  reporter_name text,
  reporter_id text,
  reporter_role text,
  role text,
  issue_type text,
  subject text,
  description text,
  status text not null default 'open',
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz default now()
);

-- 4. Input store approval status.
do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'inputs_catalog'
  ) then
    create table public.inputs_catalog (
      id uuid primary key default gen_random_uuid(),
      name text,
      category text,
      brand text,
      price numeric,
      unit text,
      seller_contact text,
      approval_status text not null default 'pending',
      created_at timestamptz default now()
    );
  end if;
end $$;

alter table public.inputs_catalog add column if not exists approval_status text not null default 'pending';
update public.inputs_catalog
set approval_status = 'approved'
where approval_status is null or approval_status = 'pending';

-- 5. Ensure text PK tables accept application-generated UUID strings (no change needed).
-- 6. Grants.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
