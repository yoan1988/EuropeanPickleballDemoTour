alter table public.job_applications add column if not exists instagram_account text;
alter table public.job_applications add column if not exists tiktok_account text;
alter table public.job_applications add column if not exists plays_pickleball boolean;
alter table public.job_applications add column if not exists dupr_rating numeric(4,2);
alter table public.job_applications add column if not exists country text;
alter table public.job_applications add column if not exists city text;
