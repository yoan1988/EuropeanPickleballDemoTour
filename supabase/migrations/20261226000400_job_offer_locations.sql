alter table public.job_offers add column if not exists locations text[] not null default '{}';

update public.job_offers
set locations = array[btrim(location)]
where cardinality(locations) = 0
  and location is not null
  and btrim(location) <> '';
