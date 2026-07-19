-- Record deletion intent, hide the public profile, and audit the transition in
-- one transaction. A service-role maintenance worker performs the final purge
-- after the 30-day recovery window.

begin;

alter table public.account_deletion_requests
  add column locked_at timestamptz,
  add column locked_by text,
  add constraint account_deletion_locked_by_length
    check (locked_by is null or char_length(locked_by) between 1 and 200);

create or replace function public.request_account_deletion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_request public.account_deletion_requests%rowtype;
  v_created boolean := false;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  -- Serialise requests for the same account so two concurrent clicks cannot
  -- both reach the partial unique index before either has inserted.
  perform 1
  from public.profiles
  where user_id = v_user_id and account_status in ('active', 'deleting')
  for update;
  if not found then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  select *
  into v_request
  from public.account_deletion_requests
  where user_id = v_user_id
    and status in ('requested', 'processing')
  order by requested_at desc
  limit 1
  for update;

  if v_request.id is null then
    insert into public.account_deletion_requests (user_id)
    values (v_user_id)
    returning * into v_request;
    v_created := true;
  end if;

  update public.profiles
  set account_status = 'deleting',
      profile_visibility = 'private'
  where user_id = v_user_id;

  if v_created then
    insert into public.audit_events (
      actor_user_id, subject_user_id, event_type, metadata
    ) values (
      v_user_id,
      v_user_id,
      'account.deletion.requested',
      jsonb_build_object(
        'requestId', v_request.id,
        'purgeAfter', v_request.purge_after
      )
    );
  end if;

  return jsonb_build_object(
    'requestId', v_request.id,
    'purgeAfter', v_request.purge_after
  );
end;
$$;

revoke all on function public.request_account_deletion() from public;
grant execute on function public.request_account_deletion() to authenticated;

comment on function public.request_account_deletion() is
  'Atomically hides an active account and records its deletion recovery window.';

create or replace function public.claim_due_account_deletions(
  p_worker_id text,
  p_limit integer default 20
)
returns table (
  id uuid,
  user_id uuid,
  purge_after timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user not in ('service_role', 'postgres') then
    raise exception using errcode = '42501', message = 'service role required';
  end if;
  if p_worker_id is null or char_length(p_worker_id) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'invalid worker id';
  end if;

  return query
  with candidates as (
    select deletion.id
    from public.account_deletion_requests deletion
    where deletion.purge_after <= timezone('utc', now())
      and (
        deletion.status = 'requested'
        or (
          deletion.status = 'processing'
          and (
            deletion.locked_at is null
            or deletion.locked_at < timezone('utc', now()) - interval '15 minutes'
          )
        )
      )
    order by deletion.purge_after, deletion.id
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 20), 100))
  )
  update public.account_deletion_requests deletion
  set status = 'processing',
      locked_at = timezone('utc', now()),
      locked_by = p_worker_id
  from candidates
  where deletion.id = candidates.id
  returning deletion.id, deletion.user_id, deletion.purge_after;
end;
$$;

revoke all on function public.claim_due_account_deletions(text, integer) from public;
grant execute on function public.claim_due_account_deletions(text, integer) to service_role;

comment on function public.claim_due_account_deletions(text, integer) is
  'Claims due account purges with SKIP LOCKED and recovers abandoned claims.';

commit;
