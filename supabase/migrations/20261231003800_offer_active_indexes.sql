drop index if exists public.brand_offers_one_active_key;

create unique index if not exists brand_offers_one_active_attribution_key
  on public.brand_offers (brand_id)
  where active = true and code_type = 'attribution';

create unique index if not exists brand_offers_one_active_public_key
  on public.brand_offers (brand_id)
  where active = true and code_type in ('discount', 'perk');
