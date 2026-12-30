alter table public.testers
  add column if not exists marketing_unsubscribe_token uuid not null default gen_random_uuid(),
  add column if not exists marketing_unsubscribed_at timestamptz;

create unique index if not exists testers_marketing_unsubscribe_token_idx
  on public.testers (marketing_unsubscribe_token);
