-- Persist one validated account snapshot in a single database transaction.
-- Catalog rows are prepared by the server before this RPC; every user-owned
-- table, the optimistic revision, and onboarding completion move atomically.

begin;

create or replace function public.save_account_state(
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
  v_current_revision bigint;
  v_next_revision bigint;
  v_expected_count integer;
  v_actual_count integer;
begin
  if v_user_id is null or not public.is_active_user() then
    raise exception using errcode = '42501', message = 'active account required';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception using errcode = '22023', message = 'invalid account revision';
  end if;
  if jsonb_typeof(p_state) <> 'object'
    or jsonb_typeof(p_state -> 'profile') <> 'object'
    or jsonb_typeof(p_state -> 'library') <> 'array'
    or jsonb_typeof(p_state -> 'plays') <> 'array'
    or jsonb_typeof(p_state -> 'hiddenRecommendations') <> 'array' then
    raise exception using errcode = '22023', message = 'invalid account snapshot';
  end if;
  if p_locale is not null and p_locale not in ('th', 'en') then
    raise exception using errcode = '22023', message = 'invalid locale';
  end if;

  select revision
  into v_current_revision
  from public.account_state_versions
  where user_id = v_user_id
  for update;

  if v_current_revision is null then
    raise exception using errcode = 'P0002', message = 'account revision not found';
  end if;
  if v_current_revision <> p_expected_revision then
    return null;
  end if;

  update public.profiles
  set username = p_state #>> '{profile,username}',
      display_name = p_state #>> '{profile,displayName}',
      bio = coalesce(p_state #>> '{profile,bio}', ''),
      broad_area = nullif(p_state #>> '{profile,area}', ''),
      time_zone = p_state #>> '{profile,timeZone}',
      experience_level = p_state #>> '{profile,experience}',
      open_to_invites = (p_state #>> '{profile,openToInvites}')::boolean,
      profile_visibility = p_state #>> '{profile,visibility}',
      locale = coalesce(p_locale, locale),
      onboarding_step = case when p_complete_onboarding then 4 else onboarding_step end,
      onboarding_completed_at = case
        when p_complete_onboarding then coalesce(onboarding_completed_at, timezone('utc', now()))
        else onboarding_completed_at
      end
  where user_id = v_user_id;

  update public.profile_privacy_settings
  set area_visibility = case
        when (p_state #>> '{profile,showArea}')::boolean then 'public'
        else 'private'
      end,
      recent_plays_visibility = case
        when (p_state #>> '{profile,showRecentPlays}')::boolean then 'public'
        else 'private'
      end
  where user_id = v_user_id;

  update public.user_preferences
  set min_players = (p_state #>> '{profile,preferredPlayers,0}')::smallint,
      max_players = (p_state #>> '{profile,preferredPlayers,1}')::smallint,
      min_duration_minutes = (p_state #>> '{profile,preferredDuration,0}')::smallint,
      max_duration_minutes = (p_state #>> '{profile,preferredDuration,1}')::smallint,
      min_complexity = (p_state #>> '{profile,preferredComplexity,0}')::numeric,
      max_complexity = (p_state #>> '{profile,preferredComplexity,1}')::numeric
  where user_id = v_user_id;

  delete from public.user_taxonomy_preferences where user_id = v_user_id;
  select count(*)
  into v_expected_count
  from (
    select distinct taxonomy_type, name
    from (
      select 'mechanic'::text as taxonomy_type, value as name
      from jsonb_array_elements_text(
        coalesce(p_state #> '{profile,favoriteMechanics}', '[]'::jsonb)
      )
      union all
      select 'category'::text as taxonomy_type, value as name
      from jsonb_array_elements_text(
        coalesce(p_state #> '{profile,favoriteCategories}', '[]'::jsonb)
      )
    ) requested
  ) unique_requested;
  insert into public.user_taxonomy_preferences (user_id, taxonomy_id, preference)
  select distinct v_user_id, taxonomy.id, 'like'
  from (
    select 'mechanic'::text as taxonomy_type, value as name
    from jsonb_array_elements_text(
      coalesce(p_state #> '{profile,favoriteMechanics}', '[]'::jsonb)
    )
    union all
    select 'category'::text as taxonomy_type, value as name
    from jsonb_array_elements_text(
      coalesce(p_state #> '{profile,favoriteCategories}', '[]'::jsonb)
    )
  ) selected
  join public.taxonomies taxonomy
    on taxonomy.taxonomy_type = selected.taxonomy_type
   and taxonomy.name = selected.name;
  get diagnostics v_actual_count = row_count;
  if v_actual_count <> v_expected_count then
    raise exception using
      errcode = 'P0002',
      message = 'selected taxonomy is unavailable';
  end if;

  delete from public.user_games where user_id = v_user_id;
  insert into public.user_games (
    user_id, game_id, personal_rating, private_note, pinned, created_at
  )
  select
    v_user_id,
    game.id,
    nullif(entry ->> 'personalRating', '')::numeric,
    nullif(entry ->> 'note', ''),
    coalesce((entry ->> 'pinned')::boolean, false),
    (entry ->> 'addedAt')::timestamptz
  from jsonb_array_elements(p_state -> 'library') entry
  join public.games game on game.bgg_id = (entry ->> 'gameId')::integer;
  get diagnostics v_actual_count = row_count;
  v_expected_count := jsonb_array_length(p_state -> 'library');
  if v_actual_count <> v_expected_count then
    raise exception using errcode = 'P0002', message = 'catalog game missing from library snapshot';
  end if;

  insert into public.user_game_statuses (user_id, game_id, status)
  select
    v_user_id,
    game.id,
    case status.value
      when 'favorite' then 'favorite'
      when 'wantToPlay' then 'interested'
      when 'played' then 'played'
      when 'owned' then 'owned'
      when 'wantToBuy' then 'want_to_buy'
      when 'learning' then 'learning'
      when 'disliked' then 'disliked'
    end
  from jsonb_array_elements(p_state -> 'library') entry
  join public.games game on game.bgg_id = (entry ->> 'gameId')::integer
  cross join lateral jsonb_array_elements_text(entry -> 'statuses') status;

  delete from public.play_sessions where user_id = v_user_id;
  insert into public.play_sessions (
    id, user_id, game_id, played_on, duration_minutes, player_count,
    result_summary, private_note, visibility, idempotency_key
  )
  select
    (play ->> 'id')::uuid,
    v_user_id,
    game.id,
    (play ->> 'playedOn')::date,
    nullif(play ->> 'durationMinutes', '')::integer,
    nullif(play ->> 'playerCount', '')::smallint,
    nullif(play ->> 'result', ''),
    nullif(play ->> 'note', ''),
    'private',
    (play ->> 'id')::uuid
  from jsonb_array_elements(p_state -> 'plays') play
  join public.games game on game.bgg_id = (play ->> 'gameId')::integer;
  get diagnostics v_actual_count = row_count;
  v_expected_count := jsonb_array_length(p_state -> 'plays');
  if v_actual_count <> v_expected_count then
    raise exception using errcode = 'P0002', message = 'catalog game missing from play snapshot';
  end if;

  insert into public.play_participants (
    id, play_session_id, profile_id, guest_name, result, is_winner
  )
  select
    (participant ->> 'id')::uuid,
    (play ->> 'id')::uuid,
    member.user_id,
    case when member.user_id is null then participant ->> 'name' else null end,
    nullif(participant ->> 'result', ''),
    nullif(participant ->> 'isWinner', '')::boolean
  from jsonb_array_elements(p_state -> 'plays') play
  cross join lateral jsonb_array_elements(
    coalesce(play -> 'participants', '[]'::jsonb)
  ) participant
  left join public.profiles member
    on member.username = nullif(participant ->> 'memberUsername', '')
   and member.account_status = 'active';

  delete from public.user_hidden_recommendations where user_id = v_user_id;
  insert into public.user_hidden_recommendations (user_id, game_id)
  select v_user_id, game.id
  from jsonb_array_elements_text(p_state -> 'hiddenRecommendations') hidden
  join public.games game on game.bgg_id = hidden.value::integer;
  get diagnostics v_actual_count = row_count;
  v_expected_count := jsonb_array_length(p_state -> 'hiddenRecommendations');
  if v_actual_count <> v_expected_count then
    raise exception using errcode = 'P0002', message = 'catalog game missing from hidden recommendations';
  end if;

  v_next_revision := v_current_revision + 1;
  update public.account_state_versions
  set revision = v_next_revision,
      updated_at = timezone('utc', now())
  where user_id = v_user_id;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state(bigint, jsonb, text, boolean) from public;
grant execute on function public.save_account_state(bigint, jsonb, text, boolean) to authenticated;

comment on function public.save_account_state(bigint, jsonb, text, boolean) is
  'Atomically replaces one active user account snapshot and advances its optimistic revision.';

commit;
