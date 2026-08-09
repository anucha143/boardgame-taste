begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(18);

update public.bgg_catalog_snapshots
set status = 'retired'
where status = 'active';

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, activated_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '60000000-0000-4000-8000-000000000001', 'hydration-queue-test',
  now(), now(), now(), 'active', 100, 100, repeat('6', 64), 4, 4, 0, 4, 0, 4, 0, 4
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values
  ('60000000-0000-4000-8000-000000000001', 910000001, 'Queue One', 'queue one', 1, 8.1, now()),
  ('60000000-0000-4000-8000-000000000001', 910000002, 'Queue Two', 'queue two', 2, 8.0, now()),
  ('60000000-0000-4000-8000-000000000001', 910000003, 'Fresh Game', 'fresh game', 3, 7.9, now()),
  ('60000000-0000-4000-8000-000000000001', 910000004, 'Stale Game', 'stale game', 4, 7.8, now());

insert into public.games (
  bgg_id, game_type, primary_name, source_fetched_at, fresh_until, stale_until
)
values
  (910000003, 'boardgame', 'Fresh Game', now(), now() + interval '1 day', now() + interval '2 days'),
  (910000004, 'boardgame', 'Stale Game', now() - interval '2 days', now() - interval '1 day', now() + interval '1 day');

select extensions.has_column(
  'public', 'bgg_sync_jobs', 'priority',
  'sync jobs record demand priority'
);
select extensions.has_column(
  'public', 'bgg_sync_jobs', 'request_source',
  'sync jobs record a non-user demand source'
);
select extensions.has_column(
  'public', 'bgg_sync_jobs', 'last_requested_at',
  'sync jobs record the latest demand time'
);

set local role service_role;

select extensions.is(
  public.enqueue_bgg_detail_hydration(
    array[910000001, 910000002, 910000003]::bigint[], 40::smallint,
    'discover_first_page'
  ),
  2,
  'enqueue skips fresh details while accepting missing active-catalog games'
);
select extensions.is(
  (select count(*)::integer from public.bgg_sync_jobs where external_key in ('910000001', '910000002')),
  2,
  'missing games create one job each'
);
select extensions.is(
  public.enqueue_bgg_detail_hydration(
    array[910000001, 910000001]::bigint[], 100::smallint, 'detail_open'
  ),
  1,
  'duplicate demand upserts the active job once'
);
select extensions.is(
  (select count(*)::integer from public.bgg_sync_jobs where external_key = '910000001'),
  1,
  'active jobs remain deduplicated by BGG ID'
);
select extensions.is(
  (select priority::integer from public.bgg_sync_jobs where external_key = '910000001'),
  100,
  'higher-priority demand reprioritizes an active job'
);
select extensions.is(
  (select request_source from public.bgg_sync_jobs where external_key = '910000001'),
  'detail_open',
  'the highest-priority signal is retained'
);
select extensions.is(
  public.enqueue_bgg_detail_hydration(
    array[910000004]::bigint[], 60::smallint, 'hot'
  ),
  1,
  'stale details are eligible for revalidation'
);
select extensions.is(
  public.enqueue_bgg_detail_hydration(
    array[999999999]::bigint[], 100::smallint, 'detail_open'
  ),
  0,
  'IDs outside the active snapshot cannot create BGG traffic'
);
select extensions.throws_ok(
  $$select public.enqueue_bgg_detail_hydration(array[0]::bigint[], 40::smallint, 'discover_first_page')$$,
  '22023', null,
  'invalid BGG IDs are rejected'
);
select extensions.throws_ok(
  $$select public.enqueue_bgg_detail_hydration(array[910000001]::bigint[], 101::smallint, 'detail_open')$$,
  '22023', null,
  'invalid priorities are rejected'
);

select extensions.is(
  (select external_key from public.claim_bgg_detail_hydration_jobs('queue-test-worker', 1) limit 1),
  '910000001',
  'claiming selects the highest-priority due job first'
);
select extensions.is(
  (select attempts::integer from public.bgg_sync_jobs where external_key = '910000001'),
  1,
  'claiming increments the attempt count'
);

reset role;
set local role anon;
select extensions.throws_ok(
  $$select public.enqueue_bgg_detail_hydration(array[910000001]::bigint[], 40::smallint, 'discover_first_page')$$,
  '42501', null,
  'anonymous clients cannot enqueue hydration work'
);
select extensions.throws_ok(
  $$select * from public.claim_bgg_sync_jobs('anon-worker', 1)$$,
  '42501', null,
  'anonymous clients cannot claim hydration work'
);
select extensions.throws_ok(
  $$select * from public.claim_bgg_detail_hydration_jobs('anon-worker', 1)$$,
  '42501', null,
  'anonymous clients cannot claim demand hydration work'
);

reset role;
select * from extensions.finish();
rollback;
