begin;

-- Anonymous callers have no auth.uid(). A nullable equality check in the
-- original projection made `not viewer_is_owner` evaluate to null, so private
-- profiles could pass the guard. Enforce visibility before any older
-- projection helper runs and use IS DISTINCT FROM for a total boolean result.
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

  return jsonb_set(result, '{games}', ordered_games, true);
end;
$$;

-- Retired versions remain internal migration helpers and cannot bypass the
-- fail-closed v3 boundary through PostgREST.
revoke all on function public.get_public_profile(extensions.citext)
from public, anon, authenticated, service_role;
revoke all on function public.get_public_profile_v2(extensions.citext)
from public, anon, authenticated, service_role;

comment on function public.get_public_profile_v3(extensions.citext) is
  'Fail-closed public profile projection: anonymous callers cannot read private profiles; enrolled MFA owners require AAL2.';

commit;
