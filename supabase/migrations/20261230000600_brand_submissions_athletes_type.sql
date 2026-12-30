alter table public.brand_submissions
  drop constraint if exists brand_submissions_type_check;
alter table public.brand_submissions
  add constraint brand_submissions_type_check
  check (type in ('profile','product_create','product_update','product_delete','offer_create','offer_update','offer_delete','athletes'));
