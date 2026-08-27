begin;

alter table public.user_taxonomy_preferences
  add column if not exists rank_position smallint;

alter table public.user_taxonomy_preferences
  drop constraint if exists user_taxonomy_preferences_rank_position_check;
alter table public.user_taxonomy_preferences
  add constraint user_taxonomy_preferences_rank_position_check
  check (rank_position is null or rank_position between 1 and 30);

create index if not exists user_taxonomy_preferences_rank_idx
  on public.user_taxonomy_preferences (user_id, rank_position)
  where preference = 'like';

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
  v_next_revision bigint;
begin
  v_next_revision := public.save_account_state_v5(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.user_taxonomy_preferences preference
  set rank_position = selected.rank_position
  from (
    select 'mechanic'::text as taxonomy_type, value as name,
      ordinality::smallint as rank_position
    from jsonb_array_elements_text(
      coalesce(p_state #> '{profile,favoriteMechanics}', '[]'::jsonb)
    ) with ordinality
    union all
    select 'category'::text as taxonomy_type, value as name,
      ordinality::smallint as rank_position
    from jsonb_array_elements_text(
      coalesce(p_state #> '{profile,favoriteCategories}', '[]'::jsonb)
    ) with ordinality
  ) selected
  join public.taxonomies taxonomy
    on taxonomy.taxonomy_type = selected.taxonomy_type
   and taxonomy.name = selected.name
  where preference.user_id = v_user_id
    and preference.taxonomy_id = taxonomy.id
    and preference.preference = 'like';

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v6(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;
grant execute on function public.save_account_state_v6(bigint, jsonb, text, boolean)
to authenticated;

create or replace function public.get_public_profile_v5(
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
  ranked_mechanics jsonb;
  ranked_categories jsonb;
begin
  result := public.get_public_profile_v4(p_username);
  if result is null then
    return null;
  end if;

  if jsonb_typeof(result -> 'preferences') <> 'object' then
    return result;
  end if;

  select profile.user_id
  into profile_user_id
  from public.profiles profile
  where profile.username = p_username
    and profile.account_status = 'active';

  select coalesce(jsonb_agg(taxonomy.name order by preference.rank_position nulls last, lower(taxonomy.name)), '[]'::jsonb)
  into ranked_mechanics
  from public.user_taxonomy_preferences preference
  join public.taxonomies taxonomy on taxonomy.id = preference.taxonomy_id
  where preference.user_id = profile_user_id
    and preference.preference = 'like'
    and taxonomy.taxonomy_type = 'mechanic';

  select coalesce(jsonb_agg(taxonomy.name order by preference.rank_position nulls last, lower(taxonomy.name)), '[]'::jsonb)
  into ranked_categories
  from public.user_taxonomy_preferences preference
  join public.taxonomies taxonomy on taxonomy.id = preference.taxonomy_id
  where preference.user_id = profile_user_id
    and preference.preference = 'like'
    and taxonomy.taxonomy_type = 'category';

  result := jsonb_set(result, '{preferences,favoriteMechanics}', ranked_mechanics, true);
  result := jsonb_set(result, '{preferences,favoriteCategories}', ranked_categories, true);
  return result;
end;
$$;

revoke all on function public.get_public_profile_v5(extensions.citext)
from public, anon, authenticated, service_role;
grant execute on function public.get_public_profile_v5(extensions.citext)
to anon, authenticated;

comment on function public.save_account_state_v6(bigint, jsonb, text, boolean) is
  'Current atomic account writer with stable taxonomy preference ranking.';
comment on function public.get_public_profile_v5(extensions.citext) is
  'Current public profile projection with ordered taste badges and separately consented owned collection.';

commit;
