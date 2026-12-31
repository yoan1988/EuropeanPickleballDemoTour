-- Add European recruiting countries. France is intentionally excluded because the published active
-- manager currently covers France; active staff coverage takes precedence over recruiting rows.
insert into public.network_countries (country_code, status, display_order, note) values
  ('GB', 'recruiting', 20, 'Recruiting local region/country manager'),
  ('ES', 'recruiting', 21, 'Recruiting local region/country manager'),
  ('IT', 'recruiting', 22, 'Recruiting local region/country manager'),
  ('DE', 'recruiting', 23, 'Recruiting local region/country manager'),
  ('BE', 'recruiting', 24, 'Recruiting local region/country manager'),
  ('NL', 'recruiting', 25, 'Recruiting local region/country manager'),
  ('IE', 'recruiting', 26, 'Recruiting local region/country manager'),
  ('SE', 'recruiting', 27, 'Recruiting local region/country manager'),
  ('CH', 'recruiting', 28, 'Recruiting local region/country manager'),
  ('PT', 'recruiting', 29, 'Recruiting local region/country manager'),
  ('CZ', 'recruiting', 30, 'Recruiting local region/country manager'),
  ('DK', 'recruiting', 31, 'Recruiting local region/country manager'),
  ('FI', 'recruiting', 32, 'Recruiting local region/country manager')
on conflict (country_code) do update
set status = excluded.status,
    display_order = excluded.display_order,
    note = excluded.note,
    updated_at = now();

update public.job_offers
set location = 'Europe · Asia · North America · South America',
    locations = ARRAY['Europe', 'Asia', 'North America', 'South America'],
    description = E'Pickleball Demo Tour is recruiting local Region / Country Managers in:\nChina, Taiwan, Thailand, Cambodia, Laos, India, Bangladesh, Philippines, Indonesia, Malaysia, Singapore, Vietnam, United States, Canada, Brazil, Argentina, Chile, Colombia, Venezuela, United Kingdom, Spain, Italy, Germany, Belgium, Netherlands, Ireland, Sweden, Switzerland, Portugal, Czech Republic, Denmark and Finland.\n\nYou are the local face of the tour in your country or region. You coordinate paddle demonstrations, develop club and venue relationships and help brands connect with players on court.',
    updated_at = now()
where slug = 'region-country-manager';
