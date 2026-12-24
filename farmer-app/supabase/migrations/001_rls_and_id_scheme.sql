-- Migration 001: Row Level Security + ID scheme
-- Target: TEST Supabase project only. Do NOT run on production.
-- Run this in the Supabase SQL editor of a TEST project.
-- Rollback: supabase/rollbacks/001_rls_and_id_scheme.sql

-- 1. Helpful indexes for per-user filters.
create index if not exists idx_orders_buyer_id on public.orders (buyer_id);
create index if not exists idx_orders_farmer_id on public.orders (farmer_id);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_crops_farmer_id on public.crops (farmer_id);
create index if not exists idx_harvest_lots_farmer_id on public.harvest_lots (farmer_id);
create index if not exists idx_profiles_role on public.profiles (role);

-- 2. Enable Row Level Security on every app table.
alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.crops enable row level security;
alter table public.harvest_lots enable row level security;
alter table public.bids enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.logistics_bookings enable row level security;
alter table public.logistics_shipments enable row level security;
alter table public.mandi_rates enable row level security;
alter table public.disputes enable row level security;
alter table public.announcements enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.treatments enable row level security;

-- 3. Public read for marketplace data.
create policy "crops_public_read" on public.crops for select using (true);
create policy "harvest_lots_public_read" on public.harvest_lots for select using (true);
create policy "mandi_rates_public_read" on public.mandi_rates for select using (true);
create policy "announcements_public_read" on public.announcements for select using (true);
create policy "treatments_public_read" on public.treatments for select using (true);
create policy "reviews_public_read" on public.reviews for select using (true);

-- 4. Owner write for crop listings.
create policy "crops_owner_write" on public.crops for all
  using (farmer_id = auth.uid()::text)
  with check (farmer_id = auth.uid()::text);
create policy "harvest_lots_owner_write" on public.harvest_lots for all
  using (farmer_id = auth.uid()::text)
  with check (farmer_id = auth.uid()::text);

-- 5. Orders: read own, insert by buyer, update by involved parties.
create policy "orders_read_own" on public.orders for select
  using (buyer_id = auth.uid()::text or farmer_id = auth.uid()::text);
create policy "orders_insert_buyer" on public.orders for insert
  with check (buyer_id = auth.uid()::text);
create policy "orders_update_involved" on public.orders for update
  using (buyer_id = auth.uid()::text or farmer_id = auth.uid()::text)
  with check (buyer_id = auth.uid()::text or farmer_id = auth.uid()::text);

-- 6. Profiles and users: read/update own.
create policy "profiles_read_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy "users_read_own" on public.users for select using (id = auth.uid()::text);
create policy "users_update_own" on public.users for update
  using (id = auth.uid()::text) with check (id = auth.uid()::text);

-- 7. Reviews: insert by the buyer of the order.
create policy "reviews_insert_buyer" on public.reviews for insert
  with check (buyer_id = auth.uid()::text);

-- 8. Notifications: read own; any authenticated user may insert.
create policy "notifications_read_own" on public.notifications for select
  using (user_id = auth.uid()::text);
create policy "notifications_insert_authenticated" on public.notifications for insert
  with check (auth.uid() is not null);

-- 9. Looser scoped access for bids, disputes, logistics, order_items.
create policy "bids_read_authenticated" on public.bids for select using (auth.uid() is not null);
create policy "bids_insert_authenticated" on public.bids for insert with check (auth.uid() is not null);
create policy "disputes_read_authenticated" on public.disputes for select using (auth.uid() is not null);
create policy "disputes_insert_authenticated" on public.disputes for insert with check (auth.uid() is not null);
create policy "logistics_read_authenticated" on public.logistics_bookings for select using (auth.uid() is not null);
create policy "logistics_insert_authenticated" on public.logistics_bookings for insert with check (auth.uid() is not null);
create policy "shipments_read_authenticated" on public.logistics_shipments for select using (auth.uid() is not null);
create policy "shipments_insert_authenticated" on public.logistics_shipments for insert with check (auth.uid() is not null);
create policy "order_items_read_authenticated" on public.order_items for select using (auth.uid() is not null);
create policy "order_items_insert_authenticated" on public.order_items for insert with check (auth.uid() is not null);
