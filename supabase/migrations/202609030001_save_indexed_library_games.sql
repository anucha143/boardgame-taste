begin;

-- A favorite/owned selection needs an identity, not complete BGG metadata.
-- Epoch freshness marks a title-only reference: hydration must still run and
-- discovery must not count it as a hydrated detail record.
create or replace function public.prepare_library_game(p_bgg_id integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_active_user() then
    raise exception using errcode = '42501', message = 'active account required';
  end if;
  if exists (select 1 from public.games where bgg_id = p_bgg_id) then
    return true;
  end if;
  if not public.consume_api_rate_limit(
    'library-prepare', encode(extensions.digest(auth.uid()::text, 'sha256'), 'hex'),
    date_trunc('minute', now()), date_trunc('minute', now()) + interval '2 minutes', 60
  ) then
    raise exception using errcode = 'P0001', message = 'library preparation rate limit reached';
  end if;
  insert into public.games (
    bgg_id, game_type, primary_name, source_fetched_at, fresh_until, stale_until
  )
  select item.bgg_id, 'boardgame', item.primary_name, 'epoch', 'epoch', 'epoch'
  from public.bgg_catalog_items item
  join public.bgg_catalog_snapshots snapshot on snapshot.id = item.snapshot_id
  where snapshot.status = 'active' and item.bgg_id = p_bgg_id
  on conflict (bgg_id) do nothing;
  if not exists (select 1 from public.games where bgg_id = p_bgg_id) then
    return false;
  end if;
  perform public.enqueue_bgg_detail_hydration(array[p_bgg_id]::bigint[], 90::smallint, 'library');
  return true;
end;
$$;
revoke all on function public.prepare_library_game(integer) from public, anon, authenticated, service_role;
grant execute on function public.prepare_library_game(integer) to authenticated;

create or replace function public.discover_bgg_catalog(
  p_snapshot_id uuid,
  p_query text default '',
  p_sort text default 'relevance',
  p_limit integer default 24,
  p_after_bgg_id integer default null,
  p_after_score integer default null,
  p_after_rank integer default null,
  p_after_rating numeric default null,
  p_after_name text default null,
  p_after_year integer default null,
  p_after_complexity numeric default null,
  p_players integer default null,
  p_max_minutes integer default null,
  p_complexity_min numeric default null,
  p_complexity_max numeric default null,
  p_game_type text default null,
  p_category text default null,
  p_mechanic text default null,
  p_include_metadata boolean default true
)
returns table (
  bgg_id integer,
  primary_name text,
  year_published integer,
  game_rank integer,
  average_rating numeric,
  game_type text,
  thumbnail_url text,
  image_url text,
  min_players integer,
  max_players integer,
  min_playtime_minutes integer,
  max_playtime_minutes integer,
  bgg_rating numeric,
  complexity_weight numeric,
  categories jsonb,
  mechanics jsonb,
  detail_available boolean,
  detail_source_fetched_at timestamptz,
  result_count bigint,
  detail_count bigint,
  detail_newest_at timestamptz,
  sort_score integer,
  rank_key integer,
  rating_key numeric,
  name_key text,
  year_key integer,
  complexity_key numeric
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  normalized_query text := lower(trim(regexp_replace(coalesce(p_query, ''), '[[:space:]]+', ' ', 'g')));
  result_count_value bigint;
  detail_count_value bigint;
  detail_newest_at_value timestamptz;
begin
  if p_snapshot_id is null then
    raise exception using errcode = '22023', message = 'catalog snapshot is required';
  end if;

  if not exists (
    select 1
    from public.bgg_catalog_snapshots s
    where s.id = p_snapshot_id
      and s.status in ('active', 'retired')
  ) then
    raise exception using errcode = '22023', message = 'catalog snapshot is not usable';
  end if;

  if p_sort is null or p_sort not in ('relevance', 'rank', 'rating', 'name', 'year', 'complexity') then
    raise exception using errcode = '22023', message = 'unsupported catalog sort';
  end if;

  if char_length(normalized_query) > 100 then
    raise exception using errcode = '22023', message = 'catalog query is too long';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 49 then
    raise exception using errcode = '22023', message = 'catalog page size is out of bounds';
  end if;

  if p_players is not null and (p_players < 1 or p_players > 20) then
    raise exception using errcode = '22023', message = 'player filter is out of bounds';
  end if;

  if p_max_minutes is not null and (p_max_minutes < 1 or p_max_minutes > 1440) then
    raise exception using errcode = '22023', message = 'duration filter is out of bounds';
  end if;

  if p_complexity_min is not null and p_complexity_max is not null
    and p_complexity_min > p_complexity_max then
    raise exception using errcode = '22023', message = 'complexity filter is invalid';
  end if;

  if (p_complexity_min is null) <> (p_complexity_max is null) then
    raise exception using errcode = '22023', message = 'complexity filter is incomplete';
  end if;

  if p_game_type is not null and p_game_type not in ('boardgame', 'boardgameexpansion') then
    raise exception using errcode = '22023', message = 'game type filter is invalid';
  end if;

  if p_after_bgg_id is not null and (
    p_after_score is null
    or p_after_rank is null
    or p_after_rating is null
    or p_after_name is null
    or p_after_year is null
    or p_after_complexity is null
  ) then
    raise exception using errcode = '22023', message = 'catalog cursor is incomplete';
  end if;

  -- The first page owns authoritative counts/freshness. Cursor pages carry
  -- signed metadata from that first page and skip these full-result scans.
  if p_after_bgg_id is null and coalesce(p_include_metadata, true) then
    if normalized_query = ''
      and p_players is null
      and p_max_minutes is null
      and p_complexity_min is null
      and p_complexity_max is null
      and p_game_type is null
      and p_category is null
      and p_mechanic is null then
      select coalesce(s.valid_row_count, 0)::bigint
      into result_count_value
      from public.bgg_catalog_snapshots s
      where s.id = p_snapshot_id;

      select
        count(*)::bigint,
        max(g.source_fetched_at)
      into detail_count_value, detail_newest_at_value
      from public.games g
      join public.bgg_catalog_items i
        on i.snapshot_id = p_snapshot_id
        and i.bgg_id = g.bgg_id
      where g.source_fetched_at > 'epoch'::timestamptz;
    else
      with matched_metadata as (
        select
          (g.bgg_id is not null and g.source_fetched_at > 'epoch'::timestamptz) as detail_available,
          nullif(g.source_fetched_at, 'epoch'::timestamptz) as detail_source_fetched_at
        from public.bgg_catalog_items i
        left join public.games g on g.bgg_id = i.bgg_id
        where i.snapshot_id = p_snapshot_id
          and (
            normalized_query = ''
            or i.normalized_name = normalized_query
            or i.normalized_name like normalized_query || '%'
            or i.normalized_name % normalized_query
          )
          and (
            p_players is null
            or (g.min_players is not null and g.max_players is not null
              and g.min_players <= p_players and g.max_players >= p_players)
          )
          and (
            p_max_minutes is null
            or (g.max_playtime_minutes is not null and g.max_playtime_minutes <= p_max_minutes)
          )
          and (
            p_complexity_min is null
            or (g.complexity_weight is not null
              and g.complexity_weight >= p_complexity_min
              and g.complexity_weight <= p_complexity_max)
          )
          and (p_game_type is null or g.game_type = p_game_type)
          and (
            p_category is null
            or exists (
              select 1
              from public.game_taxonomies gt
              join public.taxonomies t on t.id = gt.taxonomy_id
              where gt.game_id = g.id
                and t.taxonomy_type = 'category'
                and lower(t.name) = lower(trim(p_category))
            )
          )
          and (
            p_mechanic is null
            or exists (
              select 1
              from public.game_taxonomies gt
              join public.taxonomies t on t.id = gt.taxonomy_id
              where gt.game_id = g.id
                and t.taxonomy_type = 'mechanic'
                and lower(t.name) = lower(trim(p_mechanic))
            )
          )
      )
      select
        count(*)::bigint,
        count(*) filter (where matched_metadata.detail_available)::bigint,
        max(matched_metadata.detail_source_fetched_at)
      into result_count_value, detail_count_value, detail_newest_at_value
      from matched_metadata;
    end if;
  end if;

  return query
  with matched as (
    select
      i.bgg_id,
      i.primary_name,
      g.year_published,
      i.game_rank,
      i.average_rating,
      coalesce(g.game_type, 'boardgame')::text as game_type,
      g.thumbnail_url,
      g.image_url,
      g.min_players,
      g.max_players,
      g.min_playtime_minutes,
      g.max_playtime_minutes,
      g.bgg_rating,
      g.complexity_weight,
      g.id as game_id,
      (g.bgg_id is not null and g.source_fetched_at > 'epoch'::timestamptz) as detail_available,
      nullif(g.source_fetched_at, 'epoch'::timestamptz) as detail_source_fetched_at,
      case
        when normalized_query = '' then 0
        when i.normalized_name = normalized_query then 3
        when i.normalized_name like normalized_query || '%' then 2
        else 1
      end::integer as sort_score,
      coalesce(i.game_rank, 2147483647)::integer as rank_key,
      coalesce(i.average_rating, -1)::numeric as rating_key,
      i.normalized_name as name_key,
      coalesce(g.year_published, 0)::integer as year_key,
      coalesce(g.complexity_weight, 999)::numeric as complexity_key
    from public.bgg_catalog_items i
    left join public.games g on g.bgg_id = i.bgg_id
    where i.snapshot_id = p_snapshot_id
      and (
        normalized_query = ''
        or i.normalized_name = normalized_query
        or i.normalized_name like normalized_query || '%'
        or i.normalized_name % normalized_query
      )
      and (
        p_players is null
        or (g.min_players is not null and g.max_players is not null
          and g.min_players <= p_players and g.max_players >= p_players)
      )
      and (
        p_max_minutes is null
        or (g.max_playtime_minutes is not null and g.max_playtime_minutes <= p_max_minutes)
      )
      and (
        p_complexity_min is null
        or (g.complexity_weight is not null
          and g.complexity_weight >= p_complexity_min
          and g.complexity_weight <= p_complexity_max)
      )
      and (p_game_type is null or g.game_type = p_game_type)
      and (
        p_category is null
        or exists (
          select 1
          from public.game_taxonomies gt
          join public.taxonomies t on t.id = gt.taxonomy_id
          where gt.game_id = g.id
            and t.taxonomy_type = 'category'
            and lower(t.name) = lower(trim(p_category))
        )
      )
      and (
        p_mechanic is null
        or exists (
          select 1
          from public.game_taxonomies gt
          join public.taxonomies t on t.id = gt.taxonomy_id
          where gt.game_id = g.id
            and t.taxonomy_type = 'mechanic'
            and lower(t.name) = lower(trim(p_mechanic))
        )
      )
  ), paged as materialized (
    select matched.*
    from matched
    where p_after_bgg_id is null
      or case p_sort
        when 'relevance' then
          matched.sort_score < p_after_score
          or (matched.sort_score = p_after_score and (
            matched.rank_key > p_after_rank
            or (matched.rank_key = p_after_rank and (
              matched.rating_key < p_after_rating
              or (matched.rating_key = p_after_rating and (
                matched.name_key > p_after_name
                or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
              ))
            ))
          ))
        when 'rank' then
          matched.rank_key > p_after_rank
          or (matched.rank_key = p_after_rank and (
            matched.rating_key < p_after_rating
            or (matched.rating_key = p_after_rating and (
              matched.name_key > p_after_name
              or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
            ))
          ))
        when 'rating' then
          matched.rating_key < p_after_rating
          or (matched.rating_key = p_after_rating and (
            matched.rank_key > p_after_rank
            or (matched.rank_key = p_after_rank and (
              matched.name_key > p_after_name
              or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
            ))
          ))
        when 'name' then
          matched.name_key > p_after_name
          or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
        when 'year' then
          matched.year_key < p_after_year
          or (matched.year_key = p_after_year and (
            matched.rank_key > p_after_rank
            or (matched.rank_key = p_after_rank and (
              matched.rating_key < p_after_rating
              or (matched.rating_key = p_after_rating and (
                matched.name_key > p_after_name
                or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
              ))
            ))
          ))
        when 'complexity' then
          matched.complexity_key > p_after_complexity
          or (matched.complexity_key = p_after_complexity and (
            matched.rank_key > p_after_rank
            or (matched.rank_key = p_after_rank and (
              matched.rating_key < p_after_rating
              or (matched.rating_key = p_after_rating and (
                matched.name_key > p_after_name
                or (matched.name_key = p_after_name and matched.bgg_id > p_after_bgg_id)
              ))
            ))
          ))
      end
    order by
      case when p_sort = 'relevance' then matched.sort_score end desc nulls last,
      case when p_sort = 'relevance' then matched.rank_key end asc nulls last,
      case when p_sort = 'relevance' then matched.rating_key end desc nulls last,
      case when p_sort = 'rank' then matched.rank_key end asc nulls last,
      case when p_sort = 'rank' then matched.rating_key end desc nulls last,
      case when p_sort = 'rating' then matched.rating_key end desc nulls last,
      case when p_sort = 'rating' then matched.rank_key end asc nulls last,
      case when p_sort = 'name' then matched.name_key end asc nulls last,
      case when p_sort = 'year' then matched.year_key end desc nulls last,
      case when p_sort = 'year' then matched.rank_key end asc nulls last,
      case when p_sort = 'year' then matched.rating_key end desc nulls last,
      case when p_sort = 'complexity' then matched.complexity_key end asc nulls last,
      case when p_sort = 'complexity' then matched.rank_key end asc nulls last,
      case when p_sort = 'complexity' then matched.rating_key end desc nulls last,
      matched.name_key asc,
      matched.bgg_id asc
    limit p_limit
  )
  select
    paged.bgg_id::integer,
    paged.primary_name::text,
    paged.year_published::integer,
    paged.game_rank::integer,
    paged.average_rating::numeric,
    paged.game_type::text,
    paged.thumbnail_url::text,
    paged.image_url::text,
    paged.min_players::integer,
    paged.max_players::integer,
    paged.min_playtime_minutes::integer,
    paged.max_playtime_minutes::integer,
    paged.bgg_rating::numeric,
    paged.complexity_weight::numeric,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('bggId', t.bgg_id, 'name', t.name)
        order by t.name
      )
      from public.game_taxonomies gt
      join public.taxonomies t on t.id = gt.taxonomy_id
      where gt.game_id = paged.game_id
        and t.taxonomy_type = 'category'
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(
        jsonb_build_object('bggId', t.bgg_id, 'name', t.name)
        order by t.name
      )
      from public.game_taxonomies gt
      join public.taxonomies t on t.id = gt.taxonomy_id
      where gt.game_id = paged.game_id
        and t.taxonomy_type = 'mechanic'
    ), '[]'::jsonb),
    paged.detail_available::boolean,
    paged.detail_source_fetched_at::timestamptz,
    result_count_value::bigint,
    detail_count_value::bigint,
    detail_newest_at_value::timestamptz,
    paged.sort_score::integer,
    paged.rank_key::integer,
    paged.rating_key::numeric,
    paged.name_key::text,
    paged.year_key::integer,
    paged.complexity_key::numeric
  from paged
  order by
    case when p_sort = 'relevance' then paged.sort_score end desc nulls last,
    case when p_sort = 'relevance' then paged.rank_key end asc nulls last,
    case when p_sort = 'relevance' then paged.rating_key end desc nulls last,
    case when p_sort = 'rank' then paged.rank_key end asc nulls last,
    case when p_sort = 'rank' then paged.rating_key end desc nulls last,
    case when p_sort = 'rating' then paged.rating_key end desc nulls last,
    case when p_sort = 'rating' then paged.rank_key end asc nulls last,
    case when p_sort = 'name' then paged.name_key end asc nulls last,
    case when p_sort = 'year' then paged.year_key end desc nulls last,
    case when p_sort = 'year' then paged.rank_key end asc nulls last,
    case when p_sort = 'year' then paged.rating_key end desc nulls last,
    case when p_sort = 'complexity' then paged.complexity_key end asc nulls last,
    case when p_sort = 'complexity' then paged.rank_key end asc nulls last,
    case when p_sort = 'complexity' then paged.rating_key end desc nulls last,
    paged.name_key asc,
    paged.bgg_id asc
  limit p_limit;
end;
$$;

revoke all on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
) from public;
grant execute on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
) to service_role;

comment on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
) is
  'Server-only bounded cursor query over an immutable BGG catalog snapshot with optional hydrated-detail filters; cursor pages skip full-result metadata recounts.';

commit;
