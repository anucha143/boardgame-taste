begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(16);

update public.bgg_catalog_snapshots
set status = 'retired'
where status = 'active';

-- Keep aggregate queue assertions deterministic even when the local database
-- contains a previously imported full-catalog hydration queue.
delete from public.bgg_sync_jobs;

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, activated_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '70000000-0000-4000-8000-000000000001', 'rollout-metrics-test',
  now() - interval '2 hours', now(), now(), 'active',
  100, 100, repeat('7', 64), 4, 4, 0, 4, 0, 4, 0, 4
);

insert into public.bgg_sync_jobs (
  job_type, external_key, status, attempts, request_source,
  last_requested_at, locked_at, locked_by
)
values
  ('game_detail', '920000001', 'pending', 0, 'maintenance', now() - interval '1 hour', null, null),
  ('game_detail', '920000002', 'running', 2, 'detail_open', now() - interval '30 minutes', now(), 'metrics-worker'),
  ('game_detail', '920000003', 'retryable', 3, 'hot', now() - interval '10 minutes', null, null),
  ('game_detail', '920000004', 'failed', 5, 'library', now() - interval '5 minutes', null, null),
  ('hot', 'boardgame', 'pending', 0, null, now() - interval '2 minutes', null, null);

select extensions.has_function(
  'public', 'claim_bgg_legacy_sync_jobs', array['text', 'integer'],
  'legacy-only queue claim function exists'
);

select extensions.has_function(
  'public', 'get_bgg_catalog_rollout_metrics', array[]::text[],
  'rollout aggregate metrics function exists'
);

set local role service_role;

select extensions.is(
  (select job_type from public.claim_bgg_legacy_sync_jobs('legacy-metrics-worker', 10) limit 1),
  'hot',
  'legacy claim keeps search/hot jobs running while excluding game detail'
);

select extensions.is(
  (select snapshot_status from public.get_bgg_catalog_rollout_metrics()),
  'active',
  'metrics report an active snapshot'
);
select extensions.is(
  (select active_snapshot_id from public.get_bgg_catalog_rollout_metrics()),
  '70000000-0000-4000-8000-000000000001'::uuid,
  'metrics expose only the active snapshot identity'
);
select extensions.is(
  (select snapshot_rows from public.get_bgg_catalog_rollout_metrics()),
  4::bigint,
  'metrics expose the validated snapshot row count'
);
select extensions.ok(
  (select snapshot_age_seconds between 7190 and 7210 from public.get_bgg_catalog_rollout_metrics()),
  'snapshot freshness is represented as bounded seconds'
);
select extensions.is(
  (select queue_depth from public.get_bgg_catalog_rollout_metrics()),
  3::bigint,
  'queue depth counts only active detail work'
);
select extensions.is(
  (select queue_pending from public.get_bgg_catalog_rollout_metrics()),
  1::bigint,
  'pending detail work is counted'
);
select extensions.is(
  (select queue_running from public.get_bgg_catalog_rollout_metrics()),
  1::bigint,
  'running detail work is counted'
);
select extensions.is(
  (select queue_retryable from public.get_bgg_catalog_rollout_metrics()),
  1::bigint,
  'retryable detail work is counted'
);
select extensions.is(
  (select queue_failed from public.get_bgg_catalog_rollout_metrics()),
  1::bigint,
  'dead-letter detail work is counted'
);
select extensions.ok(
  (select queue_oldest_age_seconds between 3590 and 3610 from public.get_bgg_catalog_rollout_metrics()),
  'oldest active queue demand age is reported without job contents'
);
select extensions.is(
  (select queue_max_attempts from public.get_bgg_catalog_rollout_metrics()),
  3,
  'maximum active attempt count is exposed'
);

reset role;
set local role anon;
select extensions.throws_ok(
  $$select * from public.claim_bgg_legacy_sync_jobs('anon-worker', 1)$$,
  '42501', null,
  'anonymous clients cannot claim legacy sync work'
);
select extensions.throws_ok(
  $$select * from public.get_bgg_catalog_rollout_metrics()$$,
  '42501', null,
  'anonymous clients cannot read rollout metrics'
);

reset role;
select * from extensions.finish();
rollback;
