begin;

-- An opted-in user expects their second factor to protect direct Data API
-- access as well as the Next.js UI. AAL1 remains valid only for accounts that
-- do not yet have a verified factor.
create or replace function public.has_sufficient_aal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null then false
    when exists (
      select 1
      from auth.mfa_factors factor
      where factor.user_id = auth.uid()
        and factor.status = 'verified'
    ) then coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    else true
  end;
$$;

revoke all on function public.has_sufficient_aal()
from public, anon, authenticated, service_role;
grant execute on function public.has_sufficient_aal() to authenticated;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_sufficient_aal() and exists (
    select 1 from public.profiles
    where user_id = auth.uid() and account_status = 'active'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_sufficient_aal() and exists (
    select 1
    from public.user_roles roles
    join public.profiles profile on profile.user_id = roles.user_id
    where roles.user_id = auth.uid()
      and roles.role in ('moderator', 'admin')
      and profile.account_status = 'active'
  );
$$;

-- Restrictive policies compose with every existing owner/moderator policy and
-- prevent an AAL1 token from bypassing the application through PostgREST.
do $$
declare
  protected_table text;
begin
  foreach protected_table in array array[
    'profiles',
    'profile_privacy_settings',
    'user_preferences',
    'user_taxonomy_preferences',
    'user_games',
    'user_game_statuses',
    'play_sessions',
    'play_participants',
    'recommendation_runs',
    'recommendation_items',
    'recommendation_feedback',
    'user_hidden_recommendations',
    'profile_blocks',
    'profile_reports',
    'audit_events',
    'data_export_requests',
    'account_deletion_requests',
    'product_events',
    'account_consents'
  ]
  loop
    execute format(
      'create policy mfa_sufficient_aal on public.%I as restrictive for all to authenticated using ((select public.has_sufficient_aal())) with check ((select public.has_sufficient_aal()))',
      protected_table
    );
  end loop;
end
$$;

-- This function is SECURITY DEFINER and intentionally serves anonymous public
-- projections. A signed-in owner with an enrolled factor must not receive
-- private/owner fields until the JWT has reached AAL2.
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
  ordered_games jsonb;
begin
  if auth.uid() is not null and not public.has_sufficient_aal() then
    return null;
  end if;

  result := public.get_public_profile_v2(p_username);
  if result is null then
    return null;
  end if;

  select user_id into profile_user_id
  from public.profiles
  where username = p_username and account_status = 'active';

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

  return jsonb_set(result, '{games}', ordered_games, true);
end;
$$;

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
  if v_user_id is null or not public.has_sufficient_aal() then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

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

revoke all on function public.get_public_profile_v3(extensions.citext)
from public, anon, authenticated, service_role;
grant execute on function public.get_public_profile_v3(extensions.citext)
to anon, authenticated;

revoke all on function public.request_account_deletion()
from public, anon, authenticated, service_role;
grant execute on function public.request_account_deletion()
to authenticated;

comment on function public.has_sufficient_aal() is
  'Optional-MFA database boundary: verified factors require an AAL2 JWT.';

commit;
