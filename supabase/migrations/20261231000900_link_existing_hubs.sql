-- Link existing unassigned hubs to the single active staff member covering the hub region
-- when ownership is unambiguous. Unassigned hubs (e.g. regions with no manager) stay unassigned.
update public.shipping_locations sl
set manager_staff_id = s.id
from public.staff_users s
where sl.manager_staff_id is null
  and s.active = true
  and sl.region_code = any(s.regions)
  and (
    (array_length(coalesce(s.countries, '{}'::text[]), 1) is null)
    or (sl.applies_to_country is not null and lower(sl.applies_to_country) = any(select lower(c) from unnest(coalesce(s.countries, '{}'::text[])) c))
  )
  and (
    select count(*)
    from public.staff_users s2
    where s2.active = true
      and sl.region_code = any(s2.regions)
      and (
        (array_length(coalesce(s2.countries, '{}'::text[]), 1) is null)
        or (sl.applies_to_country is not null and lower(sl.applies_to_country) = any(select lower(c) from unnest(coalesce(s2.countries, '{}'::text[])) c))
      )
  ) = 1;
