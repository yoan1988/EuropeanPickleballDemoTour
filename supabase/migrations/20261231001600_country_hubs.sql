-- Country-based receiving hubs: one active hub per country and one active hub per manager.
alter table public.shipping_locations
  add column if not exists country_code text;

-- Backfill existing hubs from their known coverage.
update public.shipping_locations
set country_code = 'FR', applies_to_country = 'France'
where country_code is null and region_code = 'europe' and (label ilike '%france%' or applies_to_country is null);

update public.shipping_locations
set country_code = 'VN', applies_to_country = 'Vietnam'
where country_code is null and region_code = 'apac' and (label ilike '%vietnam%' or applies_to_country is null);

-- Legacy unassigned hubs cannot be active under the one-country-manager model.
update public.shipping_locations
set active = false, updated_at = now()
where active = true and manager_staff_id is null;

-- Ensure remaining active hubs have a country.
update public.shipping_locations
set active = false, updated_at = now()
where active = true and country_code is null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'shipping_locations_active_country_manager_check') then
    alter table public.shipping_locations
      add constraint shipping_locations_active_country_manager_check
      check (not active or (country_code is not null and manager_staff_id is not null));
  end if;
end $$;

create unique index if not exists shipping_locations_one_active_per_country
  on public.shipping_locations (country_code)
  where active = true;

create unique index if not exists shipping_locations_one_active_per_manager
  on public.shipping_locations (manager_staff_id)
  where active = true and manager_staff_id is not null;

create index if not exists shipping_locations_country_code_idx
  on public.shipping_locations (country_code);
