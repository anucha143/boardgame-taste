begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(12);

set local role service_role;

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '50000000-0000-4000-8000-000000000005', 'discovery-test', now(), 'staging',
  100, 100, repeat('5', 64), 4, 4, 0, 4, 0, 4, 0, 4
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
    select count(*)
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 48
    )
  ),
  4::bigint,
  'unhydrated snapshot titles remain discoverable'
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
select extensions.is(
  (
    select count(*)
    from public.discover_bgg_catalog(
      '50000000-0000-4000-8000-000000000005', '', 'rank', 48,
      null, null, null, null, null, null, null, 3
    )
  ),
  1::bigint,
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

select * from extensions.finish();
rollback;
