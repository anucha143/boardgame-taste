begin;

-- Keep a person's owned collection distinct from featured, favorite, and
-- played games. The existing library visibility control remains the single
-- consent boundary for both the profile preview and this collection.
create or replace function public.get_public_profile_v4(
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
  library_visibility text;
  viewer_is_member boolean;
  owned_games jsonb := '[]'::jsonb;
begin
  if auth.uid() is not null and not public.has_sufficient_aal() then
    return null;
  end if;

  result := public.get_public_profile_v3(p_username);
  if result is null then
    return null;
  end if;

  select profile.user_id, privacy.library_visibility
  into profile_user_id, library_visibility
  from public.profiles profile
  join public.profile_privacy_settings privacy
    on privacy.user_id = profile.user_id
  where profile.username = p_username
    and profile.account_status = 'active';

  viewer_is_member := auth.uid() is not null and public.is_active_user();

  if library_visibility = 'public'
    or (library_visibility = 'members' and viewer_is_member) then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'bggId', game.bgg_id,
          'name', game.primary_name,
          'yearPublished', game.year_published,
          'thumbnailUrl', game.thumbnail_url
        )
        order by lower(game.primary_name), game.bgg_id
      ),
      '[]'::jsonb
    )
    into owned_games
    from public.user_games user_game
    join public.user_game_statuses status
      on status.user_id = user_game.user_id
     and status.game_id = user_game.game_id
     and status.status = 'owned'
    join public.games game on game.id = user_game.game_id
    where user_game.user_id = profile_user_id;
  end if;

  return result || jsonb_build_object(
    'ownedGames', owned_games,
    'ownedCollectionVisible',
      library_visibility = 'public'
      or (library_visibility = 'members' and viewer_is_member)
  );
end;
$$;

revoke all on function public.get_public_profile_v4(extensions.citext)
from public, anon, authenticated, service_role;
grant execute on function public.get_public_profile_v4(extensions.citext)
to anon, authenticated;

comment on function public.get_public_profile_v4(extensions.citext) is
  'Strict public profile projection with a separately consented owned-game collection.';

commit;
