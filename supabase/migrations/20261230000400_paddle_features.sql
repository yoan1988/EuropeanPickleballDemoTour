-- Paddle play style, tester ratings and brand athletes JSON.

alter table public.brand_products
  add column if not exists play_style text;

alter table public.brand_products
  drop constraint if exists brand_products_play_style_check;
alter table public.brand_products
  add constraint brand_products_play_style_check
  check (play_style is null or play_style in ('power', 'control', 'all_court'));

alter table public.tester_tests
  add column if not exists power smallint,
  add column if not exists pop smallint,
  add column if not exists control smallint,
  add column if not exists spin smallint,
  add column if not exists forgiveness smallint;

alter table public.tester_tests drop constraint if exists tester_tests_power_check;
alter table public.tester_tests add constraint tester_tests_power_check check (power is null or (power between 1 and 10));
alter table public.tester_tests drop constraint if exists tester_tests_pop_check;
alter table public.tester_tests add constraint tester_tests_pop_check check (pop is null or (pop between 1 and 10));
alter table public.tester_tests drop constraint if exists tester_tests_control_check;
alter table public.tester_tests add constraint tester_tests_control_check check (control is null or (control between 1 and 10));
alter table public.tester_tests drop constraint if exists tester_tests_spin_check;
alter table public.tester_tests add constraint tester_tests_spin_check check (spin is null or (spin between 1 and 10));
alter table public.tester_tests drop constraint if exists tester_tests_forgiveness_check;
alter table public.tester_tests add constraint tester_tests_forgiveness_check check (forgiveness is null or (forgiveness between 1 and 10));

alter table public.brands
  add column if not exists athletes jsonb not null default '[]'::jsonb;

create or replace view public.product_rating_summaries as
select
  product_id,
  count(*)::integer as review_count,
  round(avg(power)::numeric, 2) as power,
  round(avg(pop)::numeric, 2) as pop,
  round(avg(control)::numeric, 2) as control,
  round(avg(spin)::numeric, 2) as spin,
  round(avg(forgiveness)::numeric, 2) as forgiveness,
  round(avg((power + pop + control + spin + forgiveness)::numeric / 5), 2) as overall
from public.tester_tests
where product_id is not null
  and power is not null
  and pop is not null
  and control is not null
  and spin is not null
  and forgiveness is not null
group by product_id;

revoke all on public.product_rating_summaries from anon, authenticated;
grant select on public.product_rating_summaries to service_role;
