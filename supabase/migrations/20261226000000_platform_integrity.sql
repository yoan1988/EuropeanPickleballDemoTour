-- Platform-wide security and integrity hardening.
-- 1. Public API access is removed; all server loaders use the service role with explicit projections.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- 2. Enable RLS everywhere and remove old permissive public policies.
do $$
declare t record;
begin
  for t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('alter table public.%I enable row level security', t.relname);
  end loop;
end $$;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 3. Missing uniqueness constraints.
create unique index if not exists brand_invoices_event_brand_active_uidx
  on public.brand_invoices (brand_id, event_id)
  where event_id is not null and status <> 'cancelled';

create unique index if not exists brand_products_demo_paddle_uidx
  on public.brand_products (demo_paddle_id)
  where demo_paddle_id is not null;

create unique index if not exists shipping_locations_region_default_uidx
  on public.shipping_locations (region_code)
  where applies_to_country is null;

create unique index if not exists shipping_locations_region_country_uidx
  on public.shipping_locations (region_code, lower(applies_to_country))
  where applies_to_country is not null;

create unique index if not exists brand_submissions_pending_uidx
  on public.brand_submissions (
    brand_id,
    type,
    coalesce(target_id::text, payload->>'demo_paddle_id', '')
  )
  where status = 'pending';

-- 4. Staff country overrides must be valid market countries inside assigned regions and exclusive.
create or replace function public.validate_staff_country_overrides()
returns trigger
language plpgsql
as $$
declare
  c text;
  mc record;
  normalized text[] := array[]::text[];
  conflict_email text;
begin
  if new.regions is null then new.regions := array[]::text[]; end if;
  if new.countries is null then new.countries := array[]::text[]; end if;
  foreach c in array new.countries loop
    if trim(c) = '' then continue; end if;
    select name, region_code into mc
    from public.market_countries
    where lower(name) = lower(trim(c))
    limit 1;
    if not found then
      raise exception 'Unknown country override: %', c using errcode = '22023';
    end if;
    if mc.region_code is null or not (mc.region_code = any(new.regions)) then
      raise exception 'Country % is outside the selected regions.', mc.name using errcode = '22023';
    end if;
    if not (mc.name = any(normalized)) then
      normalized := array_append(normalized, mc.name);
    end if;
  end loop;
  new.countries := normalized;
  if new.active then
    select s.email into conflict_email
    from public.staff_users s
    where s.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and s.active
      and exists (
        select 1 from unnest(s.countries) sc
        where lower(sc) = any(select lower(nc) from unnest(normalized) nc)
      )
    limit 1;
    if conflict_email is not null then
      raise exception 'Country override already assigned to %.', conflict_email using errcode = '23505';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_staff_country_overrides_trigger on public.staff_users;
create trigger validate_staff_country_overrides_trigger
before insert or update of countries, regions, active on public.staff_users
for each row execute function public.validate_staff_country_overrides();

-- 5. Audit fields for event clearance/cancellation.
alter table public.events add column if not exists cleared_by_email text;
alter table public.events add column if not exists cleared_at timestamptz;
alter table public.events add column if not exists cancellation_reason text;
alter table public.events add column if not exists cancelled_at timestamptz;
alter table public.events add column if not exists cancelled_by_email text;

-- 6. Storage media no longer accepts SVG uploads.
update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
where id = 'media';

alter table public.brand_submissions add column if not exists reviewed_by_email text;

alter table public.brand_event_requests drop constraint if exists brand_event_requests_status_check;
alter table public.brand_event_requests
  add constraint brand_event_requests_status_check
  check (status in ('requested', 'invoiced', 'paid', 'cancelled'));

create or replace function public.mark_reimbursement_request_paid(
  p_request_id uuid,
  p_expense_ids uuid[],
  p_amount_cents integer,
  p_payment_reference text,
  p_paid_date date,
  p_paid_by_email text,
  p_admin_note text
) returns void
language plpgsql
as $$
declare
  req public.staff_payment_requests%rowtype;
  valid_count integer;
  valid_sum integer;
  updated_count integer;
begin
  select * into req from public.staff_payment_requests where id = p_request_id for update;
  if not found then raise exception 'Payment request not found'; end if;
  if req.request_type <> 'reimbursement' then raise exception 'Not a reimbursement request'; end if;
  if req.status <> 'pending' then raise exception 'Payment request is no longer pending'; end if;
  if coalesce(array_length(p_expense_ids, 1), 0) = 0 then raise exception 'No linked expenses'; end if;

  select count(*), coalesce(sum(e.amount_cents), 0) into valid_count, valid_sum
  from public.expenses e
  where e.id = any(p_expense_ids)
    and e.event_id = req.event_id
    and e.expense_type = 'direct_event'
    and e.status = 'approved'
    and e.created_by_staff_id = req.staff_id;
  if valid_count <> array_length(p_expense_ids, 1) or valid_sum <> req.amount_cents or valid_sum <> p_amount_cents then
    raise exception 'Linked expenses no longer match this reimbursement request';
  end if;

  update public.expenses
    set status = 'reimbursed', reimbursed_at = now(), updated_at = now()
    where id = any(p_expense_ids) and status = 'approved';
  get diagnostics updated_count = row_count;
  if updated_count <> array_length(p_expense_ids, 1) then
    raise exception 'Could not update all linked expenses';
  end if;

  update public.staff_payment_requests
    set status = 'paid',
        payment_reference = p_payment_reference,
        paid_date = p_paid_date,
        paid_at = now(),
        paid_by_email = p_paid_by_email,
        admin_note = p_admin_note,
        updated_at = now()
    where id = p_request_id;
end;
$$;
grant execute on function public.mark_reimbursement_request_paid(uuid, uuid[], integer, text, date, text, text) to service_role;

alter table public.expenses add column if not exists rejection_reason text;
