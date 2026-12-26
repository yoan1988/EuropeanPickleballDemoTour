-- Advanced workflow structures: stock ledger, credit notes, finance reporting, mailbox threading.

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  location_id uuid not null references public.shipping_locations(id) on delete restrict,
  demo_paddle_id uuid references public.demo_paddles(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  movement_type text not null check (movement_type in ('received','allocated','released','removed','adjustment')),
  quantity integer not null check (quantity <> 0),
  note text,
  created_by_email text,
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_brand_location_idx on public.stock_movements(brand_id, location_id, demo_paddle_id);
create index if not exists stock_movements_event_idx on public.stock_movements(event_id);

insert into public.stock_movements (brand_id, location_id, demo_paddle_id, movement_type, quantity, note, created_at)
select r.brand_id, r.location_id, r.demo_paddle_id, 'received', r.quantity, 'Backfilled from stock receipt', r.created_at
from public.brand_stock_receipts r
where not exists (
  select 1 from public.stock_movements m
  where m.brand_id = r.brand_id and m.location_id = r.location_id
    and coalesce(m.demo_paddle_id::text, '') = coalesce(r.demo_paddle_id::text, '')
    and m.movement_type = 'received'
    and m.created_at = r.created_at
);

create table if not exists public.credit_notes (
  id uuid primary key default gen_random_uuid(),
  credit_note_number text not null unique,
  brand_id uuid not null references public.brands(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  invoice_id uuid not null references public.brand_invoices(id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'EUR',
  status text not null default 'pending' check (status in ('pending','refunded','void')),
  reason text,
  issue_date date not null default current_date,
  pdf_path text,
  refunded_at timestamptz,
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists credit_notes_invoice_idx on public.credit_notes(invoice_id);
create index if not exists credit_notes_brand_idx on public.credit_notes(brand_id);

alter table public.brand_invoices add column if not exists refunded_amount_cents integer not null default 0;
alter table public.brand_invoices drop constraint if exists brand_invoices_status_check;
alter table public.brand_invoices
  add constraint brand_invoices_status_check
  check (status in ('requested','sent','invoice_issued','paid','partially_refunded','refunded','cancelled'));

alter table public.expenses add column if not exists region text references public.regions(code);
update public.expenses e
set region = mc.region_code
from public.market_countries mc
where e.region is null and e.country is not null and lower(e.country) = lower(mc.name);

create table if not exists public.export_logs (
  id uuid primary key default gen_random_uuid(),
  export_type text not null,
  filters jsonb not null default '{}'::jsonb,
  row_count integer not null default 0,
  created_by_email text,
  created_at timestamptz not null default now()
);

create table if not exists public.email_threads (
  id uuid primary key default gen_random_uuid(),
  subject text,
  contact_source text check (contact_source in ('enquiry','tester','brand')),
  contact_id uuid,
  assigned_staff_id uuid references public.staff_users(id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_threads_contact_idx on public.email_threads(contact_source, contact_id);
create index if not exists email_threads_last_idx on public.email_threads(last_message_at desc);

alter table public.email_messages add column if not exists thread_id uuid references public.email_threads(id) on delete set null;
alter table public.email_messages add column if not exists in_reply_to text;
alter table public.email_messages add column if not exists references_header text;
alter table public.email_messages add column if not exists message_id_header text;

create table if not exists public.system_emails (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  status text not null default 'sent',
  error text,
  resend_email_id text,
  created_at timestamptz not null default now()
);
create index if not exists system_emails_created_idx on public.system_emails(created_at desc);

do $$
declare t record;
begin
  for t in select unnest(array['stock_movements','credit_notes','export_logs','email_threads','system_emails']) as name
  loop
    execute format('alter table public.%I enable row level security', t.name);
  end loop;
end $$;
revoke all on public.stock_movements, public.credit_notes, public.export_logs, public.email_threads, public.system_emails from anon, authenticated;
grant all on public.stock_movements, public.credit_notes, public.export_logs, public.email_threads, public.system_emails to service_role;
