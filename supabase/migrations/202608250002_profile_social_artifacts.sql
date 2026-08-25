begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-social-cards',
  'profile-social-cards',
  false,
  5242880,
  array['image/png']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table public.profile_social_artifacts (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  username extensions.citext not null unique,
  projection_hash text not null check (projection_hash ~ '^[0-9a-f]{64}$'),
  object_path text not null check (
    object_path ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.png$'
  ),
  generated_at timestamptz not null default timezone('utc', now()),
  invalidated_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.profile_social_artifact_jobs (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  generation bigint not null default 1 check (generation > 0),
  reason text not null check (char_length(reason) between 3 and 80),
  status text not null default 'pending'
    check (status in ('pending', 'running', 'retryable', 'failed')),
  attempts integer not null default 0 check (attempts between 0 and 8),
  next_run_at timestamptz not null default timezone('utc', now()),
  locked_at timestamptz,
  locked_by text,
  last_error_code text,
  requested_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index profile_social_artifact_jobs_claim_idx
  on public.profile_social_artifact_jobs
  (status, next_run_at, requested_at)
  where status in ('pending', 'retryable');

alter table public.profile_social_artifacts enable row level security;
alter table public.profile_social_artifact_jobs enable row level security;

revoke all on public.profile_social_artifacts,
  public.profile_social_artifact_jobs from anon, authenticated;
grant all privileges on public.profile_social_artifacts,
  public.profile_social_artifact_jobs to service_role;

create or replace function public.queue_profile_social_artifact(
  p_user_id uuid,
  p_reason text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_generation bigint;
begin
  if p_user_id is null or p_reason is null
    or char_length(p_reason) not between 3 and 80 then
    raise exception using errcode = '22023', message = 'invalid artifact request';
  end if;

  update public.profile_social_artifacts
  set invalidated_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  where user_id = p_user_id and invalidated_at is null;

  insert into public.profile_social_artifact_jobs (
    user_id, generation, reason, status, attempts, next_run_at,
    locked_at, locked_by, last_error_code, requested_at, updated_at
  ) values (
    p_user_id, 1, p_reason, 'pending', 0, timezone('utc', now()),
    null, null, null, timezone('utc', now()), timezone('utc', now())
  )
  on conflict (user_id) do update
  set generation = public.profile_social_artifact_jobs.generation + 1,
      reason = excluded.reason,
      status = 'pending',
      attempts = 0,
      next_run_at = timezone('utc', now()),
      locked_at = null,
      locked_by = null,
      last_error_code = null,
      requested_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  returning generation into next_generation;

  return next_generation;
end;
$$;

create or replace function public.queue_profile_social_artifact_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_user_id uuid;
begin
  affected_user_id := case
    when tg_op = 'DELETE' then old.user_id
    else new.user_id
  end;

  if not exists (
    select 1 from public.profiles where user_id = affected_user_id
  ) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  perform public.queue_profile_social_artifact(
    affected_user_id,
    'projection_' || lower(tg_table_name) || '_' || lower(tg_op)
  );
  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

do $$
declare
  source_table text;
begin
  foreach source_table in array array[
    'profiles',
    'profile_privacy_settings',
    'user_preferences',
    'user_taxonomy_preferences',
    'user_games',
    'user_game_statuses',
    'play_sessions'
  ]
  loop
    execute format(
      'create trigger queue_profile_social_artifact_after_change '
      'after insert or update or delete on public.%I '
      'for each row execute function public.queue_profile_social_artifact_trigger()',
      source_table
    );
  end loop;
end
$$;

insert into public.profile_social_artifact_jobs (user_id, reason)
select user_id, 'initial_backfill'
from public.profiles
where account_status = 'active' and profile_visibility <> 'private'
on conflict (user_id) do nothing;

create or replace function public.claim_profile_social_artifact_jobs(
  p_worker_id text,
  p_limit integer default 8
)
returns setof public.profile_social_artifact_jobs
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_worker_id is null or char_length(p_worker_id) not between 3 and 100 then
    raise exception using errcode = '22023', message = 'invalid worker id';
  end if;

  update public.profile_social_artifact_jobs
  set status = case when attempts < 8 then 'retryable' else 'failed' end,
      locked_at = null,
      locked_by = null,
      next_run_at = timezone('utc', now()),
      last_error_code = 'worker_lease_expired',
      updated_at = timezone('utc', now())
  where status = 'running'
    and locked_at < timezone('utc', now()) - interval '15 minutes';

  return query
  with claimable as (
    select user_id
    from public.profile_social_artifact_jobs
    where status in ('pending', 'retryable')
      and next_run_at <= timezone('utc', now())
      and attempts < 8
    order by next_run_at, requested_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 8), 8))
  )
  update public.profile_social_artifact_jobs jobs
  set status = 'running',
      attempts = jobs.attempts + 1,
      locked_at = timezone('utc', now()),
      locked_by = p_worker_id,
      updated_at = timezone('utc', now())
  from claimable
  where jobs.user_id = claimable.user_id
  returning jobs.*;
end;
$$;

create or replace function public.claim_profile_social_artifact_job(
  p_user_id uuid,
  p_worker_id text
)
returns setof public.profile_social_artifact_jobs
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or p_worker_id is null
    or char_length(p_worker_id) not between 3 and 100 then
    raise exception using errcode = '22023', message = 'invalid job claim';
  end if;

  return query
  update public.profile_social_artifact_jobs jobs
  set status = 'running',
      attempts = jobs.attempts + 1,
      locked_at = timezone('utc', now()),
      locked_by = p_worker_id,
      updated_at = timezone('utc', now())
  where jobs.user_id = p_user_id
    and jobs.attempts < 8
    and jobs.next_run_at <= timezone('utc', now())
    and (
      jobs.status in ('pending', 'retryable')
      or (
        jobs.status = 'running'
        and jobs.locked_at < timezone('utc', now()) - interval '15 minutes'
      )
    )
  returning jobs.*;
end;
$$;

create or replace function public.get_profile_social_projection(
  p_user_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  profile_username extensions.citext;
  projection jsonb;
begin
  select username into profile_username
  from public.profiles
  where user_id = p_user_id
    and account_status = 'active'
    and profile_visibility in ('public', 'unlisted');
  if profile_username is null then return null; end if;

  projection := public.get_public_profile_v3(profile_username);
  if projection is null then return null; end if;

  return jsonb_build_object(
    'userId', p_user_id,
    'profile', projection
  );
end;
$$;

create or replace function public.publish_profile_social_artifact(
  p_user_id uuid,
  p_generation bigint,
  p_username extensions.citext,
  p_projection_hash text,
  p_object_path text,
  p_worker_id text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_projection_hash !~ '^[0-9a-f]{64}$'
    or p_object_path !~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.png$' then
    raise exception using errcode = '22023', message = 'invalid artifact metadata';
  end if;

  perform 1
  from public.profile_social_artifact_jobs
  where user_id = p_user_id
    and generation = p_generation
    and status = 'running'
    and locked_by = p_worker_id
  for update;
  if not found then return false; end if;

  insert into public.profile_social_artifacts (
    user_id, username, projection_hash, object_path,
    generated_at, invalidated_at, updated_at
  ) values (
    p_user_id, p_username, p_projection_hash, p_object_path,
    timezone('utc', now()), null, timezone('utc', now())
  )
  on conflict (user_id) do update
  set username = excluded.username,
      projection_hash = excluded.projection_hash,
      object_path = excluded.object_path,
      generated_at = excluded.generated_at,
      invalidated_at = null,
      updated_at = excluded.updated_at;

  delete from public.profile_social_artifact_jobs
  where user_id = p_user_id and generation = p_generation;
  return true;
end;
$$;

revoke all on function public.queue_profile_social_artifact(uuid, text),
  public.claim_profile_social_artifact_job(uuid, text),
  public.claim_profile_social_artifact_jobs(text, integer),
  public.get_profile_social_projection(uuid),
  public.publish_profile_social_artifact(
    uuid, bigint, extensions.citext, text, text, text
  ) from public, anon, authenticated, service_role;
grant execute on function public.queue_profile_social_artifact(uuid, text),
  public.claim_profile_social_artifact_job(uuid, text),
  public.claim_profile_social_artifact_jobs(text, integer),
  public.get_profile_social_projection(uuid),
  public.publish_profile_social_artifact(
    uuid, bigint, extensions.citext, text, text, text
  ) to service_role;

revoke all on function public.queue_profile_social_artifact_trigger()
from public, anon, authenticated, service_role;

comment on table public.profile_social_artifacts is
  'Private stored PNG metadata. Delivery rechecks current public projection and invalidation state.';
comment on table public.profile_social_artifact_jobs is
  'Idempotent generation queue; generation prevents stale workers from publishing after a privacy change.';

commit;
