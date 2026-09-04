begin;

alter table public.profiles
  add column play_styles text[] not null default '{}'::text[];
alter table public.profiles
  add constraint profiles_play_styles_check check (
    cardinality(play_styles) <= 3
    and array_position(play_styles, null::text) is null
    and (cardinality(play_styles) < 2 or play_styles[1] <> play_styles[2])
    and (cardinality(play_styles) < 3 or (
      play_styles[1] <> play_styles[3]
      and play_styles[2] <> play_styles[3]
    ))
    and play_styles <@ array[
      'casual', 'competitive', 'cooperative', 'strategic',
      'social', 'solo', 'thematic', 'party'
    ]::text[]
  );

update public.profiles
set play_styles = array[play_style]
where play_style in ('casual', 'competitive', 'cooperative');

alter table public.profile_privacy_settings
  add column play_styles_visibility text not null default 'private'
  check (play_styles_visibility in ('private', 'members', 'public'));
update public.profile_privacy_settings
set play_styles_visibility = interests_visibility;

create or replace function public.save_account_state_v7(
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
  v_previous_visibility text;
  v_next_revision bigint;
begin
  if coalesce(jsonb_typeof(p_state #> '{profile,playStyles}'), '') <> 'array'
    or jsonb_array_length(p_state #> '{profile,playStyles}') > 3
    or coalesce(jsonb_typeof(p_state #> '{profile,showPlayStyles}'), '') <> 'boolean'
    or exists (
      select 1
      from jsonb_array_elements_text(p_state #> '{profile,playStyles}') selected(style)
      where selected.style is null
        or selected.style not in (
        'casual', 'competitive', 'cooperative', 'strategic',
        'social', 'solo', 'thematic', 'party'
      )
    )
    or (
      select count(*) <> count(distinct selected.style)
      from jsonb_array_elements_text(p_state #> '{profile,playStyles}') selected(style)
    ) then
    raise exception using errcode = '22023', message = 'invalid play styles';
  end if;

  select play_styles_visibility into v_previous_visibility
  from public.profile_privacy_settings
  where user_id = v_user_id
  for update;

  v_next_revision := public.save_account_state_v6(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then return null; end if;

  update public.profiles
  set play_styles = array(
    select style
    from jsonb_array_elements_text(p_state #> '{profile,playStyles}')
      with ordinality selected(style, position)
    order by position
  )
  where user_id = v_user_id;

  update public.profile_privacy_settings
  set play_styles_visibility = case
    when not (p_state #>> '{profile,showPlayStyles}')::boolean then 'private'
    when v_previous_visibility = 'members' then 'members'
    else 'public'
  end
  where user_id = v_user_id;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v7(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;
grant execute on function public.save_account_state_v7(bigint, jsonb, text, boolean)
to authenticated;

create or replace function public.get_public_profile_v6(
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
  profile_styles text[];
  styles_visibility text;
  viewer_is_owner boolean;
  viewer_is_member boolean;
begin
  result := public.get_public_profile_v5(p_username);
  if result is null then return null; end if;

  select profile.user_id, profile.play_styles, privacy.play_styles_visibility
  into profile_user_id, profile_styles, styles_visibility
  from public.profiles profile
  join public.profile_privacy_settings privacy on privacy.user_id = profile.user_id
  where profile.username = p_username
    and profile.account_status = 'active';

  viewer_is_owner := auth.uid() = profile_user_id;
  viewer_is_member := auth.uid() is not null and public.is_active_user();
  result := result - 'playStyle';
  if viewer_is_owner
    or styles_visibility = 'public'
    or (styles_visibility = 'members' and viewer_is_member) then
    result := result || jsonb_build_object('playStyles', to_jsonb(profile_styles));
  end if;
  return result;
end;
$$;

revoke all on function public.get_public_profile_v6(extensions.citext)
from public, anon, authenticated, service_role;
grant execute on function public.get_public_profile_v6(extensions.citext)
to anon, authenticated;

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

  projection := public.get_public_profile_v6(profile_username);
  if projection is null then return null; end if;
  return jsonb_build_object('userId', p_user_id, 'profile', projection);
end;
$$;

comment on column public.profiles.play_styles is
  'Ordered, user-selected play styles; at most three.';
comment on column public.profile_privacy_settings.play_styles_visibility is
  'Independent audience control for the ordered play-style list.';
comment on function public.save_account_state_v7(bigint, jsonb, text, boolean) is
  'Current account writer with ordered top play styles and independent visibility.';
comment on function public.get_public_profile_v6(extensions.citext) is
  'Current public profile projection with separately consented top play styles.';

commit;
