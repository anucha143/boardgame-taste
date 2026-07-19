begin;

-- Account snapshots replace library rows atomically. Let the current writer
-- restore each validated per-game change time after replacement; ordinary
-- updates that do not explicitly change the timestamp still receive server now.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'user_games'
    and new.updated_at is distinct from old.updated_at then
    return new;
  end if;
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.save_account_state_v5(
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
begin
  if exists (
    select 1
    from jsonb_array_elements(p_state -> 'library') entry
    where not entry ? 'updatedAt'
      or (entry ->> 'updatedAt')::timestamptz
        < (entry ->> 'addedAt')::timestamptz
      or (entry ->> 'updatedAt')::timestamptz
        > timezone('utc', now()) + interval '5 minutes'
  ) then
    raise exception using errcode = '22023', message = 'invalid library change timestamp';
  end if;

  v_next_revision := public.save_account_state_v4(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.user_games user_game
  set updated_at = (entry ->> 'updatedAt')::timestamptz
  from jsonb_array_elements(p_state -> 'library') entry
  join public.games game
    on game.bgg_id = (entry ->> 'gameId')::integer
  where user_game.user_id = v_user_id
    and user_game.game_id = game.id;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v4(bigint, jsonb, text, boolean) from authenticated;
revoke all on function public.save_account_state_v5(bigint, jsonb, text, boolean) from public;
grant execute on function public.save_account_state_v5(bigint, jsonb, text, boolean) to authenticated;

comment on function public.save_account_state_v5(bigint, jsonb, text, boolean) is
  'Current atomic account writer. Preserves validated per-game created and last-changed timestamps.';

commit;
