-- Hiring module: job offers, public applications, and private CV storage.

create table if not exists public.job_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  employment_type text not null check (employment_type in ('full_time','part_time','contract','volunteer','internship')),
  work_mode text not null check (work_mode in ('onsite','hybrid','remote')),
  location text not null,
  short_description text,
  description text not null,
  responsibilities text,
  requirements text,
  compensation text,
  status text not null default 'draft' check (status in ('draft','open','closed')),
  expires_at date,
  published_at timestamptz,
  sort_order integer not null default 0,
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_offers_status_idx on public.job_offers(status, sort_order, created_at desc);
create index if not exists job_offers_slug_idx on public.job_offers(slug);

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.job_offers(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  location text,
  cover_note text,
  cv_path text,
  cv_filename text,
  portfolio_url text,
  linkedin_url text,
  status text not null default 'new' check (status in ('new','reviewing','shortlisted','rejected','hired')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_applications_offer_idx on public.job_applications(offer_id, created_at desc);
create index if not exists job_applications_status_idx on public.job_applications(status, created_at desc);
create index if not exists job_applications_created_idx on public.job_applications(created_at desc);

alter table public.job_offers enable row level security;
alter table public.job_applications enable row level security;
revoke all on public.job_offers, public.job_applications from anon, authenticated;
grant all on public.job_offers, public.job_applications to service_role;

insert into storage.buckets (id, name, public)
values ('hiring', 'hiring', false)
on conflict (id) do nothing;
