-- ============================================================
-- Morsel — Initial schema migration
-- Run this in your Supabase project:
--   Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- food_entries table
create table if not exists food_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  name        text not null,
  calories    numeric not null,
  serving_size text,
  meal_tag    text check (meal_tag in ('Breakfast','Lunch','Dinner','Snack')),
  logged_at   timestamptz default now()
);

alter table food_entries enable row level security;

create policy "Users can manage their own entries"
  on food_entries for all
  using (auth.uid() = user_id);

-- weight_entries table
create table if not exists weight_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  weight_lbs  numeric not null,
  logged_at   timestamptz default now()
);

alter table weight_entries enable row level security;

create policy "Users can manage their own weight"
  on weight_entries for all
  using (auth.uid() = user_id);

-- Indexes for performance
create index if not exists food_entries_user_logged
  on food_entries (user_id, logged_at desc);

create index if not exists weight_entries_user_logged
  on weight_entries (user_id, logged_at desc);
