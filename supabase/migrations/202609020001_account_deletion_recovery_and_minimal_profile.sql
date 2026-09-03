begin;

-- The browser owns the runtime time zone now that it is no longer an editable
-- profile field. Validate play dates against the submitted zone in the same
-- snapshot, not the legacy zone stored before this transaction.
create or replace function public.save_account_state_v2(
  p_expected_revision bigint,
  p_state jsonb,
  p_locale text default null,
  p_complete_onboarding boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_next_revision bigint;
  v_contact_links jsonb;
  v_time_zone text := p_state #>> '{profile,timeZone}';
begin
  if jsonb_typeof(p_state #> '{profile,contactLinks}') <> 'array'
    or jsonb_typeof(p_state #> '{profile,showContactLinks}') <> 'boolean' then
    raise exception using errcode = '22023', message = 'invalid contact settings';
  end if;
  if p_state #>> '{profile,playStyle}' not in (
    'unspecified', 'casual', 'competitive', 'cooperative', 'mixed'
  ) then
    raise exception using errcode = '22023', message = 'invalid play style';
  end if;
  if v_time_zone is null or not exists (
    select 1
    from pg_catalog.pg_timezone_names
    where name = v_time_zone
  ) then
    raise exception using errcode = '22023', message = 'invalid time zone';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_state -> 'plays') play
    where (play ->> 'playedOn')::date
      > timezone(v_time_zone, now())::date
  ) then
    raise exception using errcode = '22023', message = 'future play dates are not allowed';
  end if;

  v_contact_links := jsonb_build_object(
    'links',
    p_state #> '{profile,contactLinks}'
  );
  if not public.is_safe_contact_links(v_contact_links) then
    raise exception using errcode = '22023', message = 'unsafe contact links';
  end if;

  v_next_revision := public.save_account_state(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.profiles
  set contact_links = v_contact_links,
      play_style = p_state #>> '{profile,playStyle}'
  where user_id = v_user_id;

  update public.profile_privacy_settings
  set contact_visibility = case
    when (p_state #>> '{profile,showContactLinks}')::boolean then 'public'
    else 'private'
  end
  where user_id = v_user_id;

  update public.play_sessions session
  set broad_location = nullif(play ->> 'location', ''),
      visibility = case
        when (p_state #>> '{profile,showRecentPlays}')::boolean then 'public'
        else 'private'
      end
  from jsonb_array_elements(p_state -> 'plays') play
  where session.id = (play ->> 'id')::uuid
    and session.user_id = v_user_id;

  return v_next_revision;
end;
$$;

comment on function public.save_account_state_v2(bigint, jsonb, text, boolean) is
  'Compatibility snapshot writer that validates play dates against the submitted browser time zone.';

-- A deleting account is intentionally hidden by normal owner RLS. Expose only
-- the small workflow status needed by the auth callback and recovery screen.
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
        'purgeAfter', v_request.purge_after,
        'canRestore', v_request.status = 'requested'
          and v_request.purge_after > timezone('utc', now())
      )
    end
  );
end;
$$;

-- Cancellation is allowed only during the recovery window and before a purge
-- worker has claimed the request. The profile remains private after recovery;
-- the member must explicitly publish it again.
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
    and status = 'requested'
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

revoke all on function public.get_own_account_status()
from public, anon, authenticated, service_role;
revoke all on function public.cancel_account_deletion()
from public, anon, authenticated, service_role;
grant execute on function public.get_own_account_status() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

comment on function public.get_own_account_status() is
  'Minimal owner-only auth workflow status, including a server-authoritative deletion recovery window.';
comment on function public.cancel_account_deletion() is
  'Restores a deleting account only before its unclaimed 30-day purge deadline.';

-- Province/area, invitation availability, and contact links are no longer
-- product features. Keep the legacy columns for rollback/export compatibility,
-- but remove them from every public v3 projection at the database boundary.
create or replace function public.get_public_profile_v3(
  p_username extensions.citext
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  profile_user_id uuid;
  profile_visibility text;
  ordered_games jsonb;
begin
  select profile.user_id, profile.profile_visibility
  into profile_user_id, profile_visibility
  from public.profiles profile
  where profile.username = p_username
    and profile.account_status = 'active';

  if profile_user_id is null then
    return null;
  end if;

  if profile_visibility = 'private'
    and auth.uid() is distinct from profile_user_id then
    return null;
  end if;

  if auth.uid() is not null and not public.has_sufficient_aal() then
    return null;
  end if;

  result := public.get_public_profile_v2(p_username);
  if result is null then
    return null;
  end if;

  select coalesce(jsonb_agg(item order by
      coalesce(user_game.pin_position, 32767),
      item ->> 'name'
    ), '[]'::jsonb)
  into ordered_games
  from jsonb_array_elements(result -> 'games') item
  left join public.games game
    on game.bgg_id = (item ->> 'bggId')::integer
  left join public.user_games user_game
    on user_game.user_id = profile_user_id
   and user_game.game_id = game.id;

  return jsonb_set(result, '{games}', ordered_games, true)
    - 'area'
    - 'openToInvites'
    - 'contactLinks';
end;
$$;

comment on function public.get_public_profile_v3(extensions.citext) is
  'Fail-closed minimal public profile projection with legacy location/contact fields removed.';

commit;
