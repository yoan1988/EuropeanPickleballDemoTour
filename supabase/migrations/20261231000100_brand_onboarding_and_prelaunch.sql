-- Brand onboarding workflow: draft -> pre-launch portal -> live portal.
alter table public.brands
  add column if not exists portal_stage text not null default 'draft',
  add column if not exists portal_opened_at timestamptz,
  add column if not exists launched_at timestamptz,
  add column if not exists source_enquiry_id uuid references public.enquiries(id) on delete set null;

-- Existing brands were already live before this workflow was introduced.
update public.brands
set
  portal_stage = 'live',
  portal_opened_at = coalesce(portal_opened_at, created_at),
  launched_at = coalesce(launched_at, created_at)
where portal_stage = 'draft';

alter table public.brands alter column portal_stage set default 'draft';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'brands_portal_stage_check'
  ) then
    alter table public.brands
      add constraint brands_portal_stage_check
      check (portal_stage in ('draft', 'prelaunch', 'live'));
  end if;
end $$;

create index if not exists brands_source_enquiry_id_idx
  on public.brands (source_enquiry_id);

insert into public.ui_translations (key, locale, value) values
  ('email.brandRequestNotification.subject', 'en', 'New brand page request — {brand}'),
  ('email.brandRequestNotification.open', 'en', 'Prepare brand page in admin'),
  ('email.brandRequestNotification.footer', 'en', 'Use the prefilled admin form to prepare the logo, page and portal access.')
on conflict (key, locale) do update
set value = excluded.value, updated_at = now();
