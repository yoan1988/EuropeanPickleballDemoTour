create table if not exists public.email_videos (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  r2_object_key text not null unique,
  original_filename text not null,
  content_type text not null,
  reserved_size_bytes bigint not null check (reserved_size_bytes > 0 and reserved_size_bytes <= 60000000),
  actual_size_bytes bigint check (actual_size_bytes is null or (actual_size_bytes > 0 and actual_size_bytes <= 60000000)),
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed', 'deleted')),
  created_by_email text,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz,
  deleted_at timestamptz
);

create index if not exists email_videos_status_idx on public.email_videos (status);
create index if not exists email_videos_created_at_idx on public.email_videos (created_at desc);

alter table public.email_videos enable row level security;
revoke all on public.email_videos from anon, authenticated;
grant select, insert, update, delete on public.email_videos to service_role;

create or replace function public.reserve_email_video(
  p_token text,
  p_object_key text,
  p_filename text,
  p_content_type text,
  p_size bigint,
  p_cap bigint,
  p_created_by text
) returns setof public.email_videos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used bigint;
  v_row public.email_videos;
begin
  if p_size is null or p_size <= 0 or p_size > 60000000 then
    raise exception 'INVALID_VIDEO_SIZE';
  end if;
  if p_cap is null or p_cap <= 0 then
    raise exception 'INVALID_CAP';
  end if;
  perform pg_advisory_xact_lock(hashtext('email_videos_storage'));
  select coalesce(sum(
    case when status = 'ready' then coalesce(actual_size_bytes, reserved_size_bytes)
         else reserved_size_bytes end
  ), 0)
  into v_used
  from public.email_videos
  where status in ('pending', 'ready');
  if v_used + p_size > p_cap then
    raise exception 'VIDEO_STORAGE_CAP';
  end if;
  insert into public.email_videos (
    token, r2_object_key, original_filename, content_type, reserved_size_bytes, created_by_email
  ) values (
    p_token, p_object_key, left(coalesce(p_filename, 'video'), 255),
    left(coalesce(p_content_type, 'video/mp4'), 120), p_size, p_created_by
  ) returning * into v_row;
  return next v_row;
  return;
end;
$$;

create or replace function public.confirm_email_video(
  p_id uuid,
  p_actual_size bigint,
  p_cap bigint
) returns setof public.email_videos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.email_videos;
  v_used bigint;
begin
  if p_actual_size is null or p_actual_size <= 0 or p_actual_size > 60000000 then
    raise exception 'INVALID_VIDEO_SIZE';
  end if;
  perform pg_advisory_xact_lock(hashtext('email_videos_storage'));
  select * into v_row from public.email_videos where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'VIDEO_NOT_PENDING';
  end if;
  select coalesce(sum(
    case when status = 'ready' then coalesce(actual_size_bytes, reserved_size_bytes)
         else reserved_size_bytes end
  ), 0)
  into v_used
  from public.email_videos
  where status in ('pending', 'ready');
  if v_used - v_row.reserved_size_bytes + p_actual_size > p_cap then
    raise exception 'VIDEO_STORAGE_CAP';
  end if;
  update public.email_videos
  set status = 'ready', actual_size_bytes = p_actual_size, uploaded_at = now()
  where id = p_id
  returning * into v_row;
  return next v_row;
  return;
end;
$$;

revoke all on function public.reserve_email_video(text, text, text, text, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.confirm_email_video(uuid, bigint, bigint) from public, anon, authenticated;
grant execute on function public.reserve_email_video(text, text, text, text, bigint, bigint, text) to service_role;
grant execute on function public.confirm_email_video(uuid, bigint, bigint) to service_role;
