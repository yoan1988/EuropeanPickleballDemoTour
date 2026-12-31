-- Align Europe pricing with the public flat-rate pricing table.
update public.event_pricing
set amount_cents = 10000, updated_at = now()
where region_code = 'europe' and pricing_track = 'club_demo';

update public.event_pricing
set amount_cents = 15000, updated_at = now()
where region_code = 'europe' and pricing_track = 'tournament_demo';
