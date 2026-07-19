begin;

alter table public.user_games
add column pin_position smallint
check (pin_position between 1 and 6);

create unique index user_games_pin_position_unique_idx
on public.user_games (user_id, pin_position)
where pin_position is not null;

create or replace function public.enforce_profile_pin_consistency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.user_games game
    where game.user_id = new.user_id
      and game.pinned <> (game.pin_position is not null)
  ) then
    raise exception using
      errcode = '23514',
      message = 'pinned games require a unique profile position from one to six';
  end if;
  return null;
end;
$$;

create constraint trigger user_games_pin_consistency
after insert or update of pinned, pin_position on public.user_games
deferrable initially deferred
for each row execute function public.enforce_profile_pin_consistency();

revoke all on function public.enforce_profile_pin_consistency() from public;

create or replace function public.save_account_state_v3(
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
  v_pinned_count integer;
  v_position_count integer;
begin
  select
    count(*) filter (where coalesce((entry ->> 'pinned')::boolean, false)),
    count(distinct (entry ->> 'pinPosition')::smallint)
      filter (where coalesce((entry ->> 'pinned')::boolean, false))
  into v_pinned_count, v_position_count
  from jsonb_array_elements(p_state -> 'library') entry;

  if v_pinned_count > 6
    or v_position_count <> v_pinned_count
    or exists (
      select 1
      from jsonb_array_elements(p_state -> 'library') entry
      where (
          coalesce((entry ->> 'pinned')::boolean, false)
          and (
            entry ->> 'pinPosition' is null
            or (entry ->> 'pinPosition')::integer not between 1 and 6
          )
        )
        or (
          not coalesce((entry ->> 'pinned')::boolean, false)
          and entry ? 'pinPosition'
        )
    ) then
    raise exception using errcode = '22023', message = 'invalid profile pin order';
  end if;

  v_next_revision := public.save_account_state_v2(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.user_games user_game
  set pin_position = (entry ->> 'pinPosition')::smallint
  from jsonb_array_elements(p_state -> 'library') entry
  join public.games game
    on game.bgg_id = (entry ->> 'gameId')::integer
  where user_game.user_id = v_user_id
    and user_game.game_id = game.id
    and coalesce((entry ->> 'pinned')::boolean, false);

  set constraints public.user_games_pin_consistency immediate;
  set constraints public.user_games_pin_consistency deferred;
  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v2(bigint, jsonb, text, boolean) from authenticated;
revoke all on function public.save_account_state_v3(bigint, jsonb, text, boolean) from public;
grant execute on function public.save_account_state_v3(bigint, jsonb, text, boolean) to authenticated;

create or replace function public.get_public_profile_v3(p_username extensions.citext)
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

revoke all on function public.get_public_profile_v3(extensions.citext) from public;
grant execute on function public.get_public_profile_v3(extensions.citext) to anon, authenticated;

comment on function public.save_account_state_v3(bigint, jsonb, text, boolean) is
  'Current atomic account writer. Enforces at most six uniquely ordered profile pins.';
comment on function public.get_public_profile_v3(extensions.citext) is
  'Current strict public profile projection with owner-defined pin order.';

commit;
