-- Migration: inputs_catalog.sql
-- Creates table for agricultural input store (seeds, fertilizers, pesticides, equipment).

create table if not exists public.inputs_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Seeds', 'Fertilizer', 'Pesticide', 'Equipment')),
  brand text,
  price numeric not null check (price >= 0),
  unit text not null,
  seller_contact text,
  created_at timestamptz default now()
);

alter table public.inputs_catalog enable row level security;

drop policy if exists "inputs_catalog_public_read" on public.inputs_catalog;
drop policy if exists "inputs_catalog_public_insert" on public.inputs_catalog;

create policy "inputs_catalog_public_read" on public.inputs_catalog for select using (true);
create policy "inputs_catalog_public_insert" on public.inputs_catalog for insert with check (true);

create index if not exists idx_inputs_catalog_category on public.inputs_catalog (category);
create index if not exists idx_inputs_catalog_created_at on public.inputs_catalog (created_at desc);
