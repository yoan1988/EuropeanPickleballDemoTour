-- Structured tester tests (one row per tested paddle model) and simple brand purchase flag.

alter table public.testers
  add column if not exists email_normalized text generated always as (lower(btrim(email))) stored;

create unique index if not exists testers_email_event_unique
  on public.testers (email_normalized, event_id)
  where event_id is not null;

create table if not exists public.tester_tests (
  id uuid primary key default gen_random_uuid(),
  tester_id uuid not null references public.testers(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  product_id uuid references public.brand_products(id) on delete set null,
  demo_paddle_id uuid references public.demo_paddles(id) on delete set null,
  model_name text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists tester_tests_tester_brand_model_unique
  on public.tester_tests (tester_id, brand_id, model_name);

create index if not exists tester_tests_brand_idx on public.tester_tests (brand_id);
create index if not exists tester_tests_tester_idx on public.tester_tests (tester_id);
create index if not exists tester_tests_product_idx on public.tester_tests (product_id);

create table if not exists public.tester_brand_flags (
  tester_id uuid not null references public.testers(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  made_purchase boolean not null default false,
  updated_by_email text,
  updated_at timestamptz not null default now(),
  primary key (tester_id, brand_id)
);

create index if not exists tester_brand_flags_brand_idx on public.tester_brand_flags (brand_id);

alter table public.tester_tests enable row level security;
alter table public.tester_brand_flags enable row level security;

-- Backfill legacy brand selections as brand-level tests.
insert into public.tester_tests (tester_id, brand_id, model_name, created_at)
select t.id, b.brand_id, 'Model not specified', t.created_at
from public.testers t
cross join lateral unnest(coalesce(t.brand_ids, '{}'::uuid[])) as b(brand_id)
where b.brand_id is not null
on conflict do nothing;

drop view if exists public.admin_contacts;

create view public.admin_contacts as
select 'enquiry'::text as source,
  e.id,
  e.type,
  e.contact_name,
  e.email,
  e.organization,
  e.role_title,
  e.region,
  e.country,
  e.city,
  e.website,
  e.status,
  e.estimated_participants,
  e.created_at,
  e.locale,
  null::uuid[] as brand_ids,
  null::uuid as event_id,
  null::text as event_title,
  e.assigned_staff_id,
  e.phone,
  e.whatsapp,
  e.wechat,
  e.zalo,
  e.instagram,
  e.tiktok,
  e.next_action_date,
  e.preferred_dates,
  null::boolean as consent_marketing,
  e.consent_at,
  null::date as event_start_date,
  null::text as event_status,
  null::text as event_city,
  null::text as event_country
from public.enquiries e
union all
select 'tester'::text as source,
  t.id,
  'tester'::text as type,
  t.full_name as contact_name,
  t.email,
  null::text as organization,
  null::text as role_title,
  t.region,
  t.country,
  t.city,
  null::text as website,
  null::text as status,
  null::integer as estimated_participants,
  t.created_at,
  t.locale,
  coalesce(
    (select array_agg(distinct tt.brand_id) from public.tester_tests tt where tt.tester_id = t.id),
    '{}'::uuid[]
  ) as brand_ids,
  t.event_id,
  ev.title as event_title,
  null::uuid as assigned_staff_id,
  t.phone,
  null::text as whatsapp,
  null::text as wechat,
  null::text as zalo,
  null::text as instagram,
  null::text as tiktok,
  null::date as next_action_date,
  null::text as preferred_dates,
  t.consent_marketing,
  t.consent_at,
  ev.start_date as event_start_date,
  ev.status as event_status,
  ev.city as event_city,
  ev.country as event_country
from public.testers t
left join public.events ev on ev.id = t.event_id;

grant select, insert, update, delete on public.tester_tests to service_role;
grant select, insert, update, delete on public.tester_brand_flags to service_role;
grant select on public.admin_contacts to service_role;
