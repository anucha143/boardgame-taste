begin;

alter table public.profiles
drop constraint if exists profiles_experience_level_check;
alter table public.profiles
alter column experience_level set default 'unspecified';
alter table public.profiles
add constraint profiles_experience_level_check
check (experience_level in ('unspecified', 'beginner', 'intermediate', 'experienced'));
alter table public.profiles
add column play_style text not null default 'unspecified'
check (play_style in ('unspecified', 'casual', 'competitive', 'cooperative', 'mixed'));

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
  v_time_zone text;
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

  select time_zone into v_time_zone
  from public.profiles
  where user_id = v_user_id;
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

create or replace function public.get_public_profile_v2(p_username extensions.citext)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  profile_user_id uuid;
  profile_contact_links jsonb;
  profile_play_style text;
  contact_visibility text;
  interests_visibility text;
  recent_plays_visibility text;
  viewer_is_member boolean;
  viewer_is_owner boolean;
begin
  result := public.get_public_profile(p_username);
  if result is null then
    return null;
  end if;

  select
    p.user_id,
    p.contact_links,
    p.play_style,
    privacy.contact_visibility,
    privacy.interests_visibility,
    privacy.recent_plays_visibility
  into
    profile_user_id,
    profile_contact_links,
    profile_play_style,
    contact_visibility,
    interests_visibility,
    recent_plays_visibility
  from public.profiles p
  join public.profile_privacy_settings privacy on privacy.user_id = p.user_id
  where p.username = p_username and p.account_status = 'active';

  viewer_is_owner := auth.uid() = profile_user_id;
  viewer_is_member := auth.uid() is not null and public.is_active_user();

  result := result || jsonb_build_object(
    'contactLinks',
    case
      when viewer_is_owner
        or contact_visibility = 'public'
        or (contact_visibility = 'members' and viewer_is_member)
      then coalesce(profile_contact_links -> 'links', '[]'::jsonb)
      else '[]'::jsonb
    end
  );

  if viewer_is_owner
    or interests_visibility = 'public'
    or (interests_visibility = 'members' and viewer_is_member) then
    result := result || jsonb_build_object('playStyle', profile_play_style);
  end if;

  if viewer_is_owner
    or recent_plays_visibility = 'public'
    or (recent_plays_visibility = 'members' and viewer_is_member) then
    result := result || jsonb_build_object(
      'publicStats',
      (
        select jsonb_build_object(
          'totalSessions', count(*),
          'uniqueGames', count(distinct session.game_id),
          'totalDurationMinutes', coalesce(sum(session.duration_minutes), 0),
          'durationRecordedSessions', count(session.duration_minutes)
        )
        from public.play_sessions session
        where session.user_id = profile_user_id
          and (
            viewer_is_owner
            or session.visibility = 'public'
            or (session.visibility = 'members' and viewer_is_member)
          )
      )
    );
  end if;

  return result;
end;
$$;

comment on function public.save_account_state_v2(bigint, jsonb, text, boolean) is
  'Atomic account writer with contact safety, local-date validation, broad private locations, and global recent-play visibility.';
comment on function public.get_public_profile_v2(extensions.citext) is
  'Strict public allowlist for profile data, opt-in contact links, play style, and privacy-filtered aggregate stats.';

commit;
