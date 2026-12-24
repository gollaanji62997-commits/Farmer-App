-- Rollback for migration 001 (RLS + ID scheme)
-- Run only on the TEST project where migration 001 was applied.

-- 1. Drop all policies created by migration 001.
drop policy if exists "crops_public_read" on public.crops;
drop policy if exists "harvest_lots_public_read" on public.harvest_lots;
drop policy if exists "mandi_rates_public_read" on public.mandi_rates;
drop policy if exists "announcements_public_read" on public.announcements;
drop policy if exists "treatments_public_read" on public.treatments;
drop policy if exists "reviews_public_read" on public.reviews;
drop policy if exists "crops_owner_write" on public.crops;
drop policy if exists "harvest_lots_owner_write" on public.harvest_lots;
drop policy if exists "orders_read_own" on public.orders;
drop policy if exists "orders_insert_buyer" on public.orders;
drop policy if exists "orders_update_involved" on public.orders;
drop policy if exists "profiles_read_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "users_read_own" on public.users;
drop policy if exists "users_update_own" on public.users;
drop policy if exists "reviews_insert_buyer" on public.reviews;
drop policy if exists "notifications_read_own" on public.notifications;
drop policy if exists "notifications_insert_authenticated" on public.notifications;
drop policy if exists "bids_read_authenticated" on public.bids;
drop policy if exists "bids_insert_authenticated" on public.bids;
drop policy if exists "disputes_read_authenticated" on public.disputes;
drop policy if exists "disputes_insert_authenticated" on public.disputes;
drop policy if exists "logistics_read_authenticated" on public.logistics_bookings;
drop policy if exists "logistics_insert_authenticated" on public.logistics_bookings;
drop policy if exists "shipments_read_authenticated" on public.logistics_shipments;
drop policy if exists "shipments_insert_authenticated" on public.logistics_shipments;
drop policy if exists "order_items_read_authenticated" on public.order_items;
drop policy if exists "order_items_insert_authenticated" on public.order_items;

-- 2. Disable RLS again (returns to demo/open mode).
alter table public.users disable row level security;
alter table public.profiles disable row level security;
alter table public.crops disable row level security;
alter table public.harvest_lots disable row level security;
alter table public.bids disable row level security;
alter table public.orders disable row level security;
alter table public.order_items disable row level security;
alter table public.logistics_bookings disable row level security;
alter table public.logistics_shipments disable row level security;
alter table public.mandi_rates disable row level security;
alter table public.disputes disable row level security;
alter table public.announcements disable row level security;
alter table public.reviews disable row level security;
alter table public.notifications disable row level security;
alter table public.treatments disable row level security;

-- 3. Drop indexes created by migration 001.
drop index if exists public.idx_orders_buyer_id;
drop index if exists public.idx_orders_farmer_id;
drop index if exists public.idx_orders_status;
drop index if exists public.idx_crops_farmer_id;
drop index if exists public.idx_harvest_lots_farmer_id;
drop index if exists public.idx_profiles_role;
