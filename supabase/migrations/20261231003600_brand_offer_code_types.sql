alter table public.brand_offers
  add column if not exists code_type text;

update public.brand_offers
set code_type = 'discount'
where code_type is null;

alter table public.brand_offers
  alter column code_type set default 'discount';

alter table public.brand_offers
  alter column code_type set not null;

alter table public.brand_offers
  drop constraint if exists brand_offers_code_type_check;

alter table public.brand_offers
  add constraint brand_offers_code_type_check
  check (code_type in ('attribution', 'discount', 'perk'));
