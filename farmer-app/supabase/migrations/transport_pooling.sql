-- Migration: transport_pooling.sql
-- Creates tables for shared transport pooling.

create table if not exists public.transport_pools (
  id uuid primary key default gen_random_uuid(),
  from_village text not null,
  to_market text not null,
  vehicle_type text not null,
  total_cost numeric not null check (total_cost > 0),
  capacity_kg numeric not null check (capacity_kg > 0),
  departure_at timestamptz,
  driver_phone text,
  created_by text,
  created_at timestamptz default now()
);

create table if not exists public.transport_pool_participants (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.transport_pools(id) on delete cascade,
  farmer_name text not null,
  farmer_id text,
  crop text,
  weight_kg numeric not null check (weight_kg > 0),
  share_amount numeric,
  joined_at timestamptz default now()
);

alter table public.transport_pools enable row level security;
alter table public.transport_pool_participants enable row level security;

drop policy if exists "transport_pools_public_read" on public.transport_pools;
drop policy if exists "transport_pools_public_insert" on public.transport_pools;
drop policy if exists "transport_pool_participants_public_read" on public.transport_pool_participants;
drop policy if exists "transport_pool_participants_public_insert" on public.transport_pool_participants;

create policy "transport_pools_public_read" on public.transport_pools for select using (true);
create policy "transport_pools_public_insert" on public.transport_pools for insert with check (true);
create policy "transport_pool_participants_public_read" on public.transport_pool_participants for select using (true);
create policy "transport_pool_participants_public_insert" on public.transport_pool_participants for insert with check (true);

create index if not exists idx_transport_pool_participants_pool_id on public.transport_pool_participants (pool_id);
