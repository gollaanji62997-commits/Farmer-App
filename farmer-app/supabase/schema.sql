-- FreshFarm AI - Supabase schema
-- Run this in the Supabase SQL editor to create all tables used by the app.
-- Row Level Security is disabled for demo/admin use.

create extension if not exists "uuid-ossp";

-- Users / profiles
create table if not exists users (
  id text primary key,
  full_name text,
  name text,
  email text,
  role text default 'buyer',
  phone text,
  village text,
  state text,
  district text,
  main_crops text,
  kyc_status text default 'pending',
  kyc_grade text default 'C',
  rating numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists profiles (
  id uuid primary key,
  full_name text,
  name text,
  email text,
  role text default 'buyer',
  phone text,
  village text,
  state text,
  district text,
  main_crops text,
  kyc_status text default 'pending',
  kyc_grade text default 'C',
  rating numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Crop listings (direct farmer-to-buyer marketplace)
create table if not exists crops (
  id uuid primary key default uuid_generate_v4(),
  farmer_id text,
  farmer_name text,
  crop_name text not null,
  price_per_kg numeric not null default 0,
  quantity_kg numeric not null default 0,
  location text,
  village text,
  district text,
  state text,
  category text,
  image_url text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Harvest lots (alternative listing table)
create table if not exists harvest_lots (
  id text primary key,
  farmer_id text,
  farmer_name text,
  crop_name text,
  price_per_kg numeric,
  quantity_kg numeric,
  location text,
  village text,
  district text,
  state text,
  category text,
  image_url text,
  grade text,
  rating numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Bids
create table if not exists bids (
  id text primary key,
  lot_id text,
  lot_title text,
  buyer_id text,
  buyer_name text,
  farmer_id text,
  bid_amount numeric,
  quantity_kg numeric,
  type text,
  payment_mode text,
  status text default 'open',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Orders (direct, no middleman)
create table if not exists orders (
  id uuid primary key default uuid_generate_v4(),
  order_code text,
  crop_id text,
  buyer_id text,
  buyer_name text,
  farmer_id text,
  farmer_name text,
  crop_name text,
  quantity numeric,
  quantity_kg numeric,
  price_per_kg numeric,
  total_amount numeric,
  total_price numeric,
  payment_mode text,
  status text default 'PENDING',
  delivery_partner text,
  tracking_id text,
  delivery_address text,
  delivery_otp text,
  village text,
  buyer_phone text,
  farmer_phone text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists order_items (
  id text primary key,
  order_id text,
  product_id text,
  quantity numeric,
  price numeric,
  farmer_id text,
  created_at timestamptz default now()
);

-- Logistics
create table if not exists logistics_bookings (
  id text primary key,
  user_id text,
  crop_volume numeric,
  volume_unit text,
  pickup_village text,
  pickup_district text,
  destination_mandi text,
  vehicle_type text,
  pooled boolean default false,
  is_pooled boolean default false,
  quantity numeric,
  unit text,
  from_location text,
  to_location text,
  estimated_fare numeric,
  driver_name text,
  driver_phone text,
  vehicle_number text,
  status text default 'booked',
  created_at timestamptz default now()
);

create table if not exists logistics_shipments (
  id text primary key,
  order_id text,
  driver_name text,
  driver_phone text,
  vehicle_type text,
  vehicle_number text,
  pickup_location text,
  drop_location text,
  status text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Mandi rates
create table if not exists mandi_rates (
  id text primary key,
  state text,
  district text,
  market text,
  commodity text,
  variety text,
  grade text,
  min_price numeric,
  max_price numeric,
  modal_price numeric,
  arrival_date text,
  created_at timestamptz default now()
);

-- Disputes
create table if not exists disputes (
  id text primary key,
  reporter_id text,
  reporter_name text,
  reporter_role text,
  subject text,
  description text,
  status text default 'open',
  resolution text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Announcements
create table if not exists announcements (
  id text primary key,
  title_en text,
  title_te text,
  body_en text,
  body_te text,
  created_at timestamptz default now()
);

-- Reviews
create table if not exists reviews (
  id text primary key,
  order_id text,
  crop_id text,
  farmer_id text,
  buyer_id text,
  rating numeric,
  comment text,
  created_at timestamptz default now()
);

-- In-app notifications
create table if not exists notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id text,
  role text,
  title text,
  message text,
  order_id text,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- Disable RLS for demo/admin use
alter table users disable row level security;
alter table profiles disable row level security;
alter table crops disable row level security;
alter table harvest_lots disable row level security;
alter table bids disable row level security;
alter table orders disable row level security;
alter table order_items disable row level security;
alter table logistics_bookings disable row level security;
alter table logistics_shipments disable row level security;
alter table mandi_rates disable row level security;
alter table disputes disable row level security;
alter table announcements disable row level security;
alter table reviews disable row level security;
alter table notifications disable row level security;

-- Grants for anon/authenticated roles
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;

-- Storage bucket for crop images (create in Supabase dashboard if missing)
-- insert into storage.buckets (id, name, public) values ('crop-images','crop-images',true) on conflict do nothing;

-- Treatments (crop disease -> approved medicine). Created EMPTY; filled only by an agriculture officer.
create table if not exists treatments (
  id uuid primary key default uuid_generate_v4(),
  crop_key text not null,
  disease_key text not null,
  active_ingredient text,
  formulation text,
  dose_per_acre text,
  water_per_acre text,
  max_sprays text,
  days_before_harvest text,
  safety_te text,
  source_url text,
  source_date text,
  approved_by text,
  approved_on timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table treatments disable row level security;
grant select, insert, update, delete on table treatments to anon, authenticated;

-- Input Store (విత్తనాలు & ఎరువులు)
create table if not exists public.input_products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null check (category in ('Insecticide','Fungicide','Fertilizer','Seeds')),
  price numeric not null default 0,
  unit text not null,
  brand text,
  stock_count integer not null default 0,
  verified_qr_code text not null unique,
  shop_name text,
  location text,
  created_at timestamptz default now()
);

create table if not exists public.input_orders (
  id uuid primary key default uuid_generate_v4(),
  items jsonb not null default '[]'::jsonb,
  total_amount numeric not null default 0,
  farmer_phone text,
  farmer_location text,
  payment_method text not null check (payment_method in ('COD','UPI')),
  status text not null default 'pending',
  created_at timestamptz default now()
);

-- Enable Realtime on input_products
do $$
begin
  alter publication supabase_realtime add table public.input_products;
exception when others then null;
end $$;

-- RLS
alter table public.input_products enable row level security;
alter table public.input_orders enable row level security;

drop policy if exists "input_products_read" on public.input_products;
create policy "input_products_read" on public.input_products for select to anon, authenticated using (true);

drop policy if exists "input_products_insert" on public.input_products;
create policy "input_products_insert" on public.input_products for insert to anon, authenticated with check (true);

drop policy if exists "input_orders_read" on public.input_orders;
create policy "input_orders_read" on public.input_orders for select to anon, authenticated using (true);

drop policy if exists "input_orders_insert" on public.input_orders;
create policy "input_orders_insert" on public.input_orders for insert to anon, authenticated with check (true);

grant select, insert on public.input_products to anon, authenticated;
grant select, insert on public.input_orders to anon, authenticated;

-- Input Store (legacy home card catalog)
create table if not exists public.inputs_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Seeds', 'Fertilizer', 'Pesticide', 'Equipment')),
  brand text,
  price numeric not null check (price >= 0),
  unit text not null,
  seller_contact text,
  approval_status text not null default 'pending',
  created_at timestamptz default now()
);

alter table public.inputs_catalog enable row level security;

drop policy if exists "inputs_catalog_public_read" on public.inputs_catalog;
drop policy if exists "inputs_catalog_public_insert" on public.inputs_catalog;

create policy "inputs_catalog_public_read" on public.inputs_catalog for select using (true);
create policy "inputs_catalog_public_insert" on public.inputs_catalog for insert with check (true);

create index if not exists idx_inputs_catalog_category on public.inputs_catalog (category);
create index if not exists idx_inputs_catalog_created_at on public.inputs_catalog (created_at desc);

update public.inputs_catalog set approval_status = 'approved' where approval_status is null;
