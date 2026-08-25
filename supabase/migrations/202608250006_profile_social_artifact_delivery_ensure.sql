begin;

create or replace function public.ensure_profile_social_artifact_job(
  p_user_id uuid,
  p_reason text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_generation bigint;
  current_status text;
begin
  if p_user_id is null or p_reason is null
    or char_length(p_reason) not between 3 and 80 then
    raise exception using errcode = '22023', message = 'invalid artifact request';
  end if;

  perform 1
  from public.profiles
  where user_id = p_user_id
  for update;
  if not found then
    raise exception using errcode = '22023', message = 'unknown artifact owner';
  end if;

  update public.profile_social_artifacts
  set invalidated_at = coalesce(invalidated_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where user_id = p_user_id;

  select generation, status
  into current_generation, current_status
  from public.profile_social_artifact_jobs
  where user_id = p_user_id
  for update;

  if found and current_status in ('pending', 'running', 'retryable') then
    return current_generation;
  end if;

  if found then
    update public.profile_social_artifact_jobs
    set generation = generation + 1,
        reason = p_reason,
        status = 'pending',
        attempts = 0,
        next_run_at = timezone('utc', now()),
        locked_at = null,
        locked_by = null,
        last_error_code = null,
        requested_at = timezone('utc', now()),
        updated_at = timezone('utc', now())
    where user_id = p_user_id
    returning generation into current_generation;
    return current_generation;
  end if;

  insert into public.profile_social_artifact_jobs (
    user_id, generation, reason, status, attempts, next_run_at,
    locked_at, locked_by, last_error_code, requested_at, updated_at
  ) values (
    p_user_id, 1, p_reason, 'pending', 0, timezone('utc', now()),
    null, null, null, timezone('utc', now()), timezone('utc', now())
  )
  returning generation into current_generation;
  return current_generation;
end;
$$;

revoke all on function public.ensure_profile_social_artifact_job(uuid, text)
from public, anon, authenticated, service_role;
grant execute on function public.ensure_profile_social_artifact_job(uuid, text)
to service_role;

comment on function public.ensure_profile_social_artifact_job(uuid, text) is
  'Service-only delivery repair that coalesces pending, running and retryable social-card work without replacing its lease.';

commit;
