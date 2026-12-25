-- Live Mandi Rates: store official data.gov.in records in Supabase.
-- Run this in the Supabase SQL editor.

-- 1. Add columns needed for official records (if missing).
alter table public.mandi_rates add column if not exists state text;
alter table public.mandi_rates add column if not exists market text;
alter table public.mandi_rates add column if not exists commodity text;
alter table public.mandi_rates add column if not exists variety text;
alter table public.mandi_rates add column if not exists grade text;
alter table public.mandi_rates add column if not exists arrival_date text;
alter table public.mandi_rates add column if not exists fetched_at timestamptz default now();

-- 2. Backfill fetched_at for existing rows.
update public.mandi_rates
set fetched_at = coalesce(fetched_at, updated_at, created_at, now())
where fetched_at is null;

-- 3. Remove duplicate rows for the upsert key (keep one).
delete from public.mandi_rates a
using public.mandi_rates b
where a.ctid < b.ctid
  and a.state is not distinct from b.state
  and a.district is not distinct from b.district
  and a.market is not distinct from b.market
  and a.commodity is not distinct from b.commodity
  and a.variety is not distinct from b.variety
  and a.grade is not distinct from b.grade;

-- 4. Unique key used for upsert.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'mandi_rates_unique_key'
  ) then
    alter table public.mandi_rates
      add constraint mandi_rates_unique_key
      unique (state, district, market, commodity, variety, grade);
  end if;
end $$;

-- 5. Enable RLS and allow public read.
alter table public.mandi_rates enable row level security;

drop policy if exists mandi_rates_read on public.mandi_rates;
create policy mandi_rates_read
  on public.mandi_rates
  for select
  to anon, authenticated
  using (true);

-- Writes are done by the service role (bypasses RLS). No anon write policy.