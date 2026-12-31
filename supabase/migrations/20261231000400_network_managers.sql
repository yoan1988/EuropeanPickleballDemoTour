-- Public international network: country managers and upcoming/recruiting countries.
create table if not exists public.network_managers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  role_title text not null default 'Country Manager',
  bio text not null,
  photo_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_featured boolean not null default false,
  display_order integer not null default 0,
  published_at timestamptz,
  consent_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists network_managers_one_published_per_country
  on public.network_managers (country_code)
  where status = 'published';

create index if not exists network_managers_public_order_idx
  on public.network_managers (status, is_featured desc, display_order asc, published_at desc);

create table if not exists public.network_countries (
  country_code text primary key check (country_code ~ '^[A-Z]{2}$'),
  status text not null default 'coming_soon' check (status in ('coming_soon', 'recruiting')),
  display_order integer not null default 0,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists network_countries_order_idx
  on public.network_countries (display_order asc, country_code asc);

grant select, insert, update, delete on public.network_managers to service_role;
grant select, insert, update, delete on public.network_countries to service_role;
