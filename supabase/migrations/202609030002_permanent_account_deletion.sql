begin;

alter table public.account_deletion_requests
  add column deletion_mode text not null default 'scheduled'
  check (deletion_mode in ('scheduled', 'permanent'));

-- Survives Auth/profile cascades so failed cleanup and late in-flight uploads
-- can still be removed. Contains only an opaque UUID prefix, never profile data.
create table public.account_storage_cleanup_jobs (
  user_id uuid primary key,
  created_at timestamptz not null default now(),
  auth_deleted_at timestamptz,
  cleanup_after timestamptz not null default now() + interval '15 minutes'
);
alter table public.account_storage_cleanup_jobs enable row level security;
revoke all on public.account_storage_cleanup_jobs from public, anon, authenticated;
grant all on public.account_storage_cleanup_jobs to service_role;

create or replace function public.request_permanent_account_deletion(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_deletion jsonb;
begin
  if p_confirmation is distinct from 'DELETE' then
    raise exception using errcode = '22023', message = 'permanent deletion confirmation required';
  end if;
  -- Preserves the owner/AAL/profile lock checks, invalidation triggers and
  -- audit entry. The legacy no-argument RPC itself keeps its 30-day promise.
  v_deletion := public.request_account_deletion();
  insert into public.audit_events(actor_user_id, subject_user_id, event_type, metadata)
  select v_user_id, v_user_id, 'account.deletion.permanent_confirmed',
    jsonb_build_object('requestId', id, 'deletionMode', 'permanent', 'purgeAfter', now())
  from public.account_deletion_requests
  where id = (v_deletion ->> 'requestId')::uuid and user_id = v_user_id and deletion_mode = 'scheduled';
  update public.account_deletion_requests
  set deletion_mode = 'permanent', purge_after = least(purge_after, now())
  where id = (v_deletion ->> 'requestId')::uuid and user_id = v_user_id;
  insert into public.account_storage_cleanup_jobs(user_id)
  values (v_user_id) on conflict (user_id) do nothing;
  return jsonb_build_object('requestId', v_deletion ->> 'requestId', 'mode', 'permanent');
end;
$$;
revoke all on function public.request_permanent_account_deletion(text) from public, anon, authenticated, service_role;
grant execute on function public.request_permanent_account_deletion(text) to authenticated;

-- Retry is bound to already confirmed intent. A stale tab from another
-- account must never turn Retry into a new irreversible deletion request.
create or replace function public.retry_permanent_account_deletion(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_sufficient_aal() then
    raise exception using errcode = '42501', message = 'eligible deletion request required';
  end if;
  perform 1 from public.profiles
    where user_id = auth.uid() and account_status = 'deleting' for update;
  if not found or not exists (
    select 1 from public.account_deletion_requests
    where id = p_request_id and user_id = auth.uid() and deletion_mode = 'permanent'
      and status in ('requested', 'processing')
  ) then
    raise exception using errcode = '42501', message = 'eligible deletion request required';
  end if;
  return jsonb_build_object('requestId', p_request_id, 'mode', 'permanent');
end;
$$;
revoke all on function public.retry_permanent_account_deletion(uuid) from public, anon, authenticated, service_role;
grant execute on function public.retry_permanent_account_deletion(uuid) to authenticated;

create or replace function public.get_own_account_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_request public.account_deletion_requests%rowtype;
begin
  if v_user_id is null or not public.has_sufficient_aal() then
    raise exception using errcode = '42501', message = 'authenticated account required';
  end if;

  select *
  into v_profile
  from public.profiles
  where user_id = v_user_id;

  if v_profile.user_id is null then
    raise exception using errcode = '42501', message = 'authenticated account required';
  end if;

  select *
  into v_request
  from public.account_deletion_requests
  where user_id = v_user_id
    and status in ('requested', 'processing')
  order by requested_at desc
  limit 1;

  return jsonb_build_object(
    'accountStatus', v_profile.account_status,
    'onboardingCompletedAt', v_profile.onboarding_completed_at,
    'deletion', case
      when v_request.id is null then null
      else jsonb_build_object(
        'requestId', v_request.id,
        'status', v_request.status,
        'mode', v_request.deletion_mode,
        'purgeAfter', v_request.purge_after,
        'canRestore', v_request.deletion_mode = 'scheduled' and v_request.status = 'requested'
          and v_request.purge_after > timezone('utc', now())
      )
    end
  );
end;
$$;

create or replace function public.cancel_account_deletion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_request public.account_deletion_requests%rowtype;
begin
  if v_user_id is null or not public.has_sufficient_aal() then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  select *
  into v_profile
  from public.profiles
  where user_id = v_user_id
  for update;

  if v_profile.user_id is null then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  if v_profile.account_status = 'active' then
    return jsonb_build_object(
      'restored', false,
      'accountStatus', 'active',
      'onboardingCompletedAt', v_profile.onboarding_completed_at
    );
  end if;

  if v_profile.account_status <> 'deleting' then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  select *
  into v_request
  from public.account_deletion_requests
  where user_id = v_user_id
    and status = 'requested' and deletion_mode = 'scheduled'
    and purge_after > timezone('utc', now())
  order by requested_at desc
  limit 1
  for update;

  if v_request.id is null then
    raise exception using
      errcode = '55000',
      message = 'account deletion can no longer be cancelled';
  end if;

  update public.account_deletion_requests
  set status = 'cancelled',
      completed_at = timezone('utc', now()),
      locked_at = null,
      locked_by = null
  where id = v_request.id;

  update public.profiles
  set account_status = 'active',
      profile_visibility = 'private'
  where user_id = v_user_id;

  insert into public.audit_events (
    actor_user_id, subject_user_id, event_type, metadata
  ) values (
    v_user_id,
    v_user_id,
    'account.deletion.cancelled',
    jsonb_build_object(
      'requestId', v_request.id,
      'purgeAfter', v_request.purge_after
    )
  );

  return jsonb_build_object(
    'restored', true,
    'accountStatus', 'active',
    'onboardingCompletedAt', v_profile.onboarding_completed_at
  );
end;
$$;
commit;
