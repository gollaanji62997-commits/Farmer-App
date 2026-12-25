-- Migration: orders_fix_all_columns.sql
-- Ensures every column written by /api/orders/create exists on public.orders.
-- Safe to run on an existing or fresh table (IF NOT EXISTS).

alter table public.orders add column if not exists quantity numeric;
alter table public.orders add column if not exists quantity_kg numeric;
alter table public.orders add column if not exists total_price numeric;
alter table public.orders add column if not exists total_amount numeric;
alter table public.orders add column if not exists status text default 'PENDING';
alter table public.orders add column if not exists delivery_address text;
alter table public.orders add column if not exists delivery_otp text;
alter table public.orders add column if not exists otp text;
alter table public.orders add column if not exists order_code text;
alter table public.orders add column if not exists buyer_id text;
alter table public.orders add column if not exists crop_id text;
alter table public.orders add column if not exists farmer_id text;
alter table public.orders add column if not exists payment_mode text;
alter table public.orders add column if not exists payment_status text;
alter table public.orders add column if not exists price_per_kg numeric;
alter table public.orders add column if not exists crop_name text;
alter table public.orders add column if not exists buyer_name text;
alter table public.orders add column if not exists farmer_name text;
alter table public.orders add column if not exists buyer_phone text;
alter table public.orders add column if not exists farmer_phone text;
alter table public.orders add column if not exists village text;
alter table public.orders add column if not exists phone text;

notify pgrst, 'reload schema';
