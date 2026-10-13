begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(31);

set local role service_role;

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, activated_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '50000000-0000-4000-8000-000000000005', 'discovery-test', now(), now(), now(), 'retired',
  100, 100, repeat('5', 64), 8, 8, 0, 8, 0, 7, 1, 7
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values
  (
    '50000000-0000-4000-8000-000000000005', 900001001, 'Azul', 'azul', 1,
    8.5, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001002, 'Azul Mini',
    'azul mini', 2, 8.0, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001003, 'Cascadia',
    'cascadia', 3, 7.9, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001004, 'Alhambra',
    'alhambra', 4, 7.8, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001005,
    'Alhambra Expansion', 'alhambra expansion', 4, 7.8, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001006, 'Catan',
    'catan', 5, 7.5, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001007, 'Catan',
    'catan', 6, null, now()
  ),
  (
    '50000000-0000-4000-8000-000000000005', 900001008, 'No Rank',
    'no rank', null, 6.0, now()
  );

insert into public.games (
  id, bgg_id, game_type, primary_name, year_published,
  min_players, max_players, min_playtime_minutes, max_playtime_minutes,
  bgg_rating, complexity_weight, source_fetched_at, fresh_until, stale_until
)
values (
  '50000000-0000-4000-8000-000000000006', 900001001, 'boardgame', 'Azul',
  2017, 2, 4, 30, 45, 7.70, 1.76, now(),
  now() + interval '1 day', now() + interval '2 days'
), (
  '50000000-0000-4000-8000-000000000009', 900001005, 'boardgameexpansion',
  'Alhambra Expansion', 2005, 2, 4, 30, 60, 7.80, 2.10, now(),
  now() + interval '1 day', now() + interval '2 days'
);

insert into public.taxonomies (id, bgg_id, taxonomy_type, name)
values
  (
    '50000000-0000-4000-8000-000000000007', 900001001,
    'category', 'Abstract Strategy'
  ),
  (
    '50000000-0000-4000-8000-000000000008', 900001002,
    'mechanic', 'Tile Placement'
  );

insert into public.game_taxonomies (game_id, taxonomy_id)
values
  (
    '50000000-0000-4000-8000-000000000006',
    '50000000-0000-4000-8000-000000000007'
  ),
  (
    '50000000-0000-4000-8000-000000000006',
    '50000000-0000-4000-8000-000000000008'
  );

select extensions.is(
  (
    select string_agg(primary_name, '|' order by sort_score desc, rank_key asc)
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', 'azul', 'relevance', 48
    )
  ),
  'Azul|Azul Mini',
  'exact matches rank before prefix matches'
);
select extensions.is(
  (
    select result_count
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', 'azul', 'relevance', 48
    )
    limit 1
  ),
  2::bigint,
  'the search result count is computed before the page limit'
);
select extensions.is(
  (
    select detail_count
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', 'azul', 'relevance', 48
    )
    limit 1
  ),
  1::bigint,
  'hydration coverage is counted separately from title coverage'
);
select extensions.is(
  (
    select detail_available
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', 'azul', 'relevance', 48
    )
    order by sort_score desc, rank_key asc
    limit 1
  ),
  true,
  'hydrated detail is joined when available'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'relevance', 48
    )
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001007|900001008',
  'relevance ordering is complete and deterministic'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 48
    )
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001007|900001008',
  'rank ordering places duplicate ranks and null ranks deterministically'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rating', 48
    )
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001008|900001007',
  'rating ordering places duplicate and null ratings deterministically'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'name', 48
    )
  ),
  '900001004|900001005|900001001|900001002|900001003|900001006|900001007|900001008',
  'name ordering uses normalized names and BGG ID tie-breaking'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'year', 48
    )
  ),
  '900001001|900001005|900001002|900001003|900001004|900001006|900001007|900001008',
  'year ordering places hydrated years before the null sentinel'
);
select extensions.is(
  (
    select string_agg(bgg_id::text, '|')
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'complexity', 48
    )
  ),
  '900001001|900001005|900001002|900001003|900001004|900001006|900001007|900001008',
  'complexity ordering places hydrated weights before the null sentinel'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'relevance', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'relevance', 3,
        900001003, 0, 3, 7.9, 'cascadia', 0, 999
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'relevance', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001007|900001008',
  'relevance cursor pages exhaust null sentinels without gaps at limit three'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rank', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rank', 3,
        900001003, 0, 3, 7.9, 'cascadia', 0, 999
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rank', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001007|900001008',
  'rank cursor pages exhaust null sentinels without gaps at limit three'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rating', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rating', 3,
        900001003, 0, 3, 7.9, 'cascadia', 0, 999
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'rating', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001001|900001002|900001003|900001004|900001005|900001006|900001008|900001007',
  'rating cursor pages exhaust null sentinels without gaps at limit three'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'name', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'name', 3,
        900001001, 0, 1, 8.5, 'azul', 2017, 1.76
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'name', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001004|900001005|900001001|900001002|900001003|900001006|900001007|900001008',
  'name cursor pages exhaust duplicate names without gaps at limit three'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'year', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'year', 3,
        900001002, 0, 2, 8.0, 'azul mini', 0, 999
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'year', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001001|900001005|900001002|900001003|900001004|900001006|900001007|900001008',
  'year cursor pages exhaust null sentinels without gaps at limit three'
);
select extensions.is(
  (
    with first_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'complexity', 3
      )
    ), second_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'complexity', 3,
        900001002, 0, 2, 8.0, 'azul mini', 0, 999
      )
    ), third_page as (
      select row_number() over () as item_position, bgg_id
      from public.discover_bgg_catalog(
        '50000000-0000-4000-8000-000000000005', '', 'complexity', 3,
        900001006, 0, 5, 7.5, 'catan', 0, 999
      )
    )
    select string_agg(bgg_id::text, '|' order by page_number, item_position)
    from (
      select 1 as page_number, * from first_page
      union all
      select 2 as page_number, * from second_page
      union all
      select 3 as page_number, * from third_page
    ) pages
  ),
  '900001001|900001005|900001002|900001003|900001004|900001006|900001007|900001008',
  'complexity cursor pages exhaust null sentinels without gaps at limit three'
);
select extensions.is(
  (
    select count(*)
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 48
    )
  ),
  8::bigint,
  'unhydrated snapshot titles remain discoverable'
);
select extensions.is(
  (
    select game_type
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'name', 48
    )
    where bgg_id = 900001005
  ),
  'boardgameexpansion',
  'hydrated expansion types remain distinct from board games'
);
select extensions.ok(
  (
    select average_rating is null
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rating', 48
    )
    where bgg_id = 900001007
  ),
  'nullable catalog ratings are preserved for sentinel ordering'
);
select extensions.is(
  (
    select result_count
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 2
    )
    limit 1
  ),
  8::bigint,
  'the unfiltered first page reuses authoritative snapshot row count'
);
select extensions.is(
  (
    select primary_name
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 2,
      900001002, 0, 2, 8.0, 'azul mini', 0, 999
    )
    limit 1
  ),
  'Cascadia',
  'the rank cursor resumes after the last row of the prior page'
);
select extensions.ok(
  (
    select result_count is null
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 2,
      900001002, 0, 2, 8.0, 'azul mini', 0, 999
    )
    limit 1
  ),
  'cursor pages omit full-result metadata after the first page'
);
select extensions.is(
  (
    select count(*)
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 48,
      null, null, null, null, null, null, null, 3
    )
  ),
  2::bigint,
  'player filters use hydrated metadata without removing the index'
);
select extensions.is(
  (
    select primary_name
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'relevance', 48,
      null, null, null, null, null, null, null, null, null, null, null,
      null, 'abstract strategy'
    )
    limit 1
  ),
  'Azul',
  'category filters match hydrated taxonomy names'
);
select extensions.is(
  (
    select primary_name
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'relevance', 48,
      null, null, null, null, null, null, null, null, null, null, null,
      null, null, 'tile placement'
    )
    limit 1
  ),
  'Azul',
  'mechanic filters match hydrated taxonomy names'
);
select extensions.throws_ok(
  $$select * from public.discover_bgg_catalog(
    '50000000-0000-4000-8000-000000000005', '', 'rank', 50
  )$$,
  '22023', null,
  'the database function rejects an oversized page'
);
select extensions.is(
  (
    select detail_available
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', 'casc', 'relevance', 48
    )
    limit 1
  ),
  false,
  'a title without hydrated detail is still returned by search'
);

set local role anon;
select extensions.throws_ok(
  $$select * from public.discover_bgg_catalog(
    '50000000-0000-4000-8000-000000000005', '', 'rank', 2
  )$$,
  '42501', null,
  'anonymous clients cannot invoke the server-only discovery function'
);
reset role;


select extensions.is(
  (select count(*) from public.discover_bgg_catalog('50000000-0000-4000-8000-000000000005', p_sort => 'rating-ranked') where game_rank is null),
  0::bigint, 'ranked rating excludes unranked games');
select extensions.is(
  (select result_count from public.discover_bgg_catalog('50000000-0000-4000-8000-000000000005', p_sort => 'rating-ranked', p_limit => 1)),
  7::bigint, 'ranked rating count reflects filtering before pagination');
select extensions.is(
  (select count(*) from public.discover_bgg_catalog('50000000-0000-4000-8000-000000000005', p_sort => 'rating-ranked',
    p_after_bgg_id => 900001001, p_after_rating => 8.5, p_after_rank => 1, p_after_name => 'azul')),
  6::bigint, 'ranked rating cursor visits remaining ranked entries');

select * from extensions.finish();
rollback;
