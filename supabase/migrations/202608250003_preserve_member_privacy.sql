begin;

create or replace function public.save_account_state_v6(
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
  v_previous public.profile_privacy_settings%rowtype;
  v_next_revision bigint;
begin
  if v_user_id is null or not public.has_sufficient_aal() then
    raise exception using errcode = '42501', message = 'eligible account required';
  end if;

  select * into v_previous
  from public.profile_privacy_settings
  where user_id = v_user_id
  for update;
  if v_previous.user_id is null then
    raise exception using errcode = 'P0002', message = 'privacy settings not found';
  end if;

  v_next_revision := public.save_account_state_v5(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then return null; end if;

  update public.profile_privacy_settings
  set area_visibility = case
        when v_previous.area_visibility = 'members'
          and (p_state #>> '{profile,showArea}')::boolean
        then 'members' else area_visibility end,
      contact_visibility = case
        when v_previous.contact_visibility = 'members'
          and (p_state #>> '{profile,showContactLinks}')::boolean
        then 'members' else contact_visibility end,
      interests_visibility = case
        when v_previous.interests_visibility = 'members'
          and (p_state #>> '{profile,showInterests}')::boolean
        then 'members' else interests_visibility end,
      recent_plays_visibility = case
        when v_previous.recent_plays_visibility = 'members'
          and (p_state #>> '{profile,showRecentPlays}')::boolean
        then 'members' else recent_plays_visibility end,
      library_visibility = case
        when v_previous.library_visibility = 'members'
          and (p_state #>> '{profile,showLibrary}')::boolean
        then 'members' else library_visibility end
  where user_id = v_user_id;

  if v_previous.recent_plays_visibility = 'members'
    and (p_state #>> '{profile,showRecentPlays}')::boolean then
    update public.play_sessions
    set visibility = 'members'
    where user_id = v_user_id and visibility = 'public';
  end if;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v5(
  bigint, jsonb, text, boolean
) from authenticated;
revoke all on function public.save_account_state_v6(
  bigint, jsonb, text, boolean
) from public, anon, authenticated, service_role;
grant execute on function public.save_account_state_v6(
  bigint, jsonb, text, boolean
) to authenticated;

comment on function public.save_account_state_v6(bigint, jsonb, text, boolean) is
  'Current atomic account writer. Boolean UI fields cannot widen existing members-only visibility to public.';

commit;
