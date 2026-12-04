-- Kaagaz Supabase schema
-- Run this in the Supabase SQL editor once, before filling in .env.local.

create table if not exists public.kaagaz_orders (
  id text primary key,
  customer_name text not null,
  customer_phone text not null,
  service_id text not null,
  status text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kaagaz_orders_phone_idx
  on public.kaagaz_orders (customer_phone);
create index if not exists kaagaz_orders_status_idx
  on public.kaagaz_orders (status);
create index if not exists kaagaz_orders_created_idx
  on public.kaagaz_orders (created_at desc);

create table if not exists public.kaagaz_users (
  id text primary key,
  name text not null,
  email text not null unique,
  phone text not null unique,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists kaagaz_users_phone_idx
  on public.kaagaz_users (phone);

-- Customer details contain phone numbers and password hashes, so keep the
-- tables closed to the public API. The app connects with the service role key,
-- which bypasses row level security.
alter table public.kaagaz_orders enable row level security;
alter table public.kaagaz_users enable row level security;
