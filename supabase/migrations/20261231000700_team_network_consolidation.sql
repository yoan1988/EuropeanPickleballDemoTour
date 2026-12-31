-- Team & Network consolidation: public profiles keyed to staff, hub ownership, global market countries.
create table if not exists public.staff_public_profiles (
  staff_id uuid primary key references public.staff_users(id) on delete cascade,
  public_name text not null,
  bio text not null,
  photo_url text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  consent_confirmed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists staff_public_profiles_public_order_idx
  on public.staff_public_profiles (is_published, is_featured desc, display_order asc, published_at desc);

grant select, insert, update, delete on public.staff_public_profiles to service_role;

alter table public.shipping_locations
  add column if not exists manager_staff_id uuid references public.staff_users(id) on delete set null;

create index if not exists shipping_locations_manager_staff_idx
  on public.shipping_locations (manager_staff_id);

-- Expand market countries beyond the original Europe-only catalogue so APAC/GCC/Africa/Americas
-- staff coverage and shipping hubs can resolve to the public network map.
insert into public.market_countries (code, name, region_code) values
  ('US', 'United States', 'north_america'),
  ('CA', 'Canada', 'north_america'),
  ('MX', 'Mexico', 'north_america'),
  ('CR', 'Costa Rica', 'north_america'),
  ('PA', 'Panama', 'north_america'),
  ('GT', 'Guatemala', 'north_america'),
  ('DO', 'Dominican Republic', 'north_america'),
  ('BR', 'Brazil', 'south_america'),
  ('AR', 'Argentina', 'south_america'),
  ('CL', 'Chile', 'south_america'),
  ('CO', 'Colombia', 'south_america'),
  ('PE', 'Peru', 'south_america'),
  ('UY', 'Uruguay', 'south_america'),
  ('EC', 'Ecuador', 'south_america'),
  ('PY', 'Paraguay', 'south_america'),
  ('BO', 'Bolivia', 'south_america'),
  ('VE', 'Venezuela', 'south_america'),
  ('AU', 'Australia', 'apac'),
  ('NZ', 'New Zealand', 'apac'),
  ('JP', 'Japan', 'apac'),
  ('KR', 'South Korea', 'apac'),
  ('CN', 'China', 'apac'),
  ('HK', 'Hong Kong', 'apac'),
  ('TW', 'Taiwan', 'apac'),
  ('SG', 'Singapore', 'apac'),
  ('MY', 'Malaysia', 'apac'),
  ('TH', 'Thailand', 'apac'),
  ('VN', 'Vietnam', 'apac'),
  ('PH', 'Philippines', 'apac'),
  ('ID', 'Indonesia', 'apac'),
  ('IN', 'India', 'apac'),
  ('PK', 'Pakistan', 'apac'),
  ('BD', 'Bangladesh', 'apac'),
  ('LK', 'Sri Lanka', 'apac'),
  ('KH', 'Cambodia', 'apac'),
  ('LA', 'Laos', 'apac'),
  ('MM', 'Myanmar', 'apac'),
  ('BN', 'Brunei', 'apac'),
  ('MN', 'Mongolia', 'apac'),
  ('MV', 'Maldives', 'apac'),
  ('NP', 'Nepal', 'apac'),
  ('AE', 'United Arab Emirates', 'gcc'),
  ('SA', 'Saudi Arabia', 'gcc'),
  ('QA', 'Qatar', 'gcc'),
  ('KW', 'Kuwait', 'gcc'),
  ('BH', 'Bahrain', 'gcc'),
  ('OM', 'Oman', 'gcc'),
  ('JO', 'Jordan', 'gcc'),
  ('LB', 'Lebanon', 'gcc'),
  ('IL', 'Israel', 'gcc'),
  ('IQ', 'Iraq', 'gcc'),
  ('ZA', 'South Africa', 'africa'),
  ('MA', 'Morocco', 'africa'),
  ('EG', 'Egypt', 'africa'),
  ('TN', 'Tunisia', 'africa'),
  ('DZ', 'Algeria', 'africa'),
  ('NG', 'Nigeria', 'africa'),
  ('KE', 'Kenya', 'africa'),
  ('GH', 'Ghana', 'africa'),
  ('ET', 'Ethiopia', 'africa'),
  ('TZ', 'Tanzania', 'africa'),
  ('UG', 'Uganda', 'africa'),
  ('RW', 'Rwanda', 'africa'),
  ('SN', 'Senegal', 'africa'),
  ('CI', 'Côte d''Ivoire', 'africa'),
  ('CM', 'Cameroon', 'africa'),
  ('ZW', 'Zimbabwe', 'africa'),
  ('ZM', 'Zambia', 'africa'),
  ('BW', 'Botswana', 'africa'),
  ('NA', 'Namibia', 'africa'),
  ('MU', 'Mauritius', 'africa'),
  ('TR', 'Turkey', 'europe'),
  ('UA', 'Ukraine', 'europe'),
  ('MD', 'Moldova', 'europe')
on conflict (code) do nothing;
