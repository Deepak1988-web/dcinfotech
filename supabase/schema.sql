create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  password text not null,
  mobile text null,
  role text not null check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null unique,
  mobile_number text not null,
  referred_by_customer_id uuid null references public.customers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  report_type text not null check (report_type in ('weekly', 'monthly')),
  start_date date not null,
  end_date date not null,
  percentage numeric not null,
  total_positive_points numeric not null default 0,
  total_negative_points numeric not null default 0,
  calculated_negative_value numeric not null default 0,
  final_value numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.report_details (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  customer_code text not null,
  mobile_number text not null,
  previous_points numeric not null default 0,
  current_total_points numeric not null default 0,
  actual_points numeric not null default 0,
  points numeric not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_users_name on public.app_users using gin (name gin_trgm_ops);
create index if not exists idx_app_users_username on public.app_users using gin (username gin_trgm_ops);
create index if not exists idx_customers_customer_id on public.customers using gin (customer_id gin_trgm_ops);
create index if not exists idx_customers_mobile_number on public.customers using gin (mobile_number gin_trgm_ops);
create index if not exists idx_customers_referred_by on public.customers(referred_by_customer_id);
create index if not exists idx_reports_customer_id on public.reports(customer_id);
create index if not exists idx_report_details_report_id on public.report_details(report_id);

alter table public.app_users disable row level security;
alter table public.customers disable row level security;
alter table public.reports disable row level security;
alter table public.report_details disable row level security;

insert into public.app_users (name, username, password, mobile, role)
values ('Deepak Challa', 'deepakchalla', 'Deepak@1988', null, 'admin')
on conflict (username) do nothing;
