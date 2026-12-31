-- Add Argentina, Chile, Colombia and Venezuela to recruiting coverage and career role copy.
insert into public.network_countries (country_code, status, display_order, note) values
  ('AR', 'recruiting', 16, 'Recruiting local region/country manager'),
  ('CL', 'recruiting', 17, 'Recruiting local region/country manager'),
  ('CO', 'recruiting', 18, 'Recruiting local region/country manager'),
  ('VE', 'recruiting', 19, 'Recruiting local region/country manager')
on conflict (country_code) do update
set status = excluded.status,
    display_order = excluded.display_order,
    note = excluded.note,
    updated_at = now();

update public.job_offers
set description = E'Pickleball Demo Tour is recruiting local Region / Country Managers in:\nChina, Taiwan, Thailand, Cambodia, Laos, India, Bangladesh, Philippines, Indonesia, Malaysia, Singapore, Vietnam, United States, Canada, Brazil, Argentina, Chile, Colombia and Venezuela.\n\nYou are the local face of the tour in your country or region. You coordinate paddle demonstrations, develop club and venue relationships and help brands connect with players on court.',
    updated_at = now()
where slug = 'region-country-manager';
