-- Recruiting countries displayed in Team & Network > Recruiting coverage and on the public Career page.
insert into public.network_countries (country_code, status, display_order, note) values
  ('CN', 'recruiting', 1, 'Recruiting local region/country manager'),
  ('TW', 'recruiting', 2, 'Recruiting local region/country manager'),
  ('TH', 'recruiting', 3, 'Recruiting local region/country manager'),
  ('KH', 'recruiting', 4, 'Recruiting local region/country manager'),
  ('LA', 'recruiting', 5, 'Recruiting local region/country manager'),
  ('IN', 'recruiting', 6, 'Recruiting local region/country manager'),
  ('BD', 'recruiting', 7, 'Recruiting local region/country manager'),
  ('PH', 'recruiting', 8, 'Recruiting local region/country manager'),
  ('ID', 'recruiting', 9, 'Recruiting local region/country manager'),
  ('MY', 'recruiting', 10, 'Recruiting local region/country manager'),
  ('SG', 'recruiting', 11, 'Recruiting local region/country manager'),
  ('VN', 'recruiting', 12, 'Recruiting local region/country manager'),
  ('US', 'recruiting', 13, 'Recruiting local region/country manager'),
  ('CA', 'recruiting', 14, 'Recruiting local region/country manager'),
  ('BR', 'recruiting', 15, 'Recruiting local region/country manager')
on conflict (country_code) do update
set status = excluded.status,
    display_order = excluded.display_order,
    note = excluded.note,
    updated_at = now();

-- Open job offer so candidates from the network cards can apply through the existing Career flow.
insert into public.job_offers (
  title, slug, employment_type, work_mode, location, locations,
  short_description, description, responsibilities, requirements,
  status, published_at, sort_order, created_by_email, created_at, updated_at
) values (
  'Region / Country Manager',
  'region-country-manager',
  'contract',
  'remote',
  'Asia · North America · South America',
  ARRAY['Asia', 'North America', 'South America'],
  'Build our local presence: coordinate paddle demos, clubs and brand partnerships in your region.',
  E'Pickleball Demo Tour is recruiting local Region / Country Managers in:\nChina, Taiwan, Thailand, Cambodia, Laos, India, Bangladesh, Philippines, Indonesia, Malaysia, Singapore, Vietnam, United States, Canada and Brazil.\n\nYou are the local face of the tour in your country or region. You coordinate paddle demonstrations, develop club and venue relationships and help brands connect with players on court.',
  E'Coordinate local demo events with clubs, venues and tournament organisers.\nRecruit and coordinate local volunteers or event helpers.\nRepresent Pickleball Demo Tour with brands, partners and media in your area.\nShare local event feedback, photos and social content with the tour team.',
  E'Strong local pickleball network and event experience.\nFluent communication in the local language and English.\nComfortable working independently and reporting progress digitally.\nAvailable to coordinate events during the 2027 tour.',
  'open', now(), -1, 'yoansimons@gmail.com', now(), now()
)
on conflict (slug) do update
set title = excluded.title,
    employment_type = excluded.employment_type,
    work_mode = excluded.work_mode,
    location = excluded.location,
    locations = excluded.locations,
    short_description = excluded.short_description,
    description = excluded.description,
    responsibilities = excluded.responsibilities,
    requirements = excluded.requirements,
    status = 'open',
    published_at = coalesce(public.job_offers.published_at, now()),
    sort_order = -1,
    updated_at = now();
