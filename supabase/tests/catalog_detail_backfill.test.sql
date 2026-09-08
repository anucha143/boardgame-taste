begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(11);

update public.bgg_catalog_snapshots set status = 'retired' where status = 'active';
delete from public.bgg_sync_jobs;
insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, activated_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
) values ('69000000-0000-4000-8000-000000000001', 'backfill-test',
  now(), now(), now(), 'active', 100, 100, repeat('9',64), 6,6,0,6,0,5,1,0);
insert into public.bgg_catalog_items(snapshot_id,bgg_id,primary_name,normalized_name,game_rank,source_fetched_at)
select '69000000-0000-4000-8000-000000000001', 920000000+n, 'Backfill '||n, 'backfill '||n,
  case when n=6 then null else n end, now() from generate_series(1,6) n;
insert into public.games(bgg_id,game_type,primary_name,source_fetched_at,fresh_until,stale_until) values
  (920000003,'boardgame','Known details', now()-interval '5 days', now()-interval '4 days', now()-interval '3 days'),
  (920000004,'boardgame','Cover only', 'epoch', 'epoch', 'epoch');
insert into public.bgg_sync_jobs(job_type,external_key,status) values ('game_detail','920000002','failed');

select extensions.ok(not has_function_privilege('anon','public.enqueue_bgg_catalog_backfill(integer)','EXECUTE'), 'anonymous users cannot seed the backfill');
select extensions.ok(not has_function_privilege('authenticated','public.enqueue_bgg_catalog_backfill(integer)','EXECUTE'), 'members cannot seed the backfill');
select extensions.throws_ok($$select public.enqueue_bgg_catalog_backfill(13)$$, '22023', 'backfill limit must be 1 to 12', 'backfill is bounded');
select extensions.is((select count(*)::integer from public.claim_bgg_detail_hydration_jobs('demand-test',12)),0,'interactive claims do not start backfill');

set local role service_role;
select public.enqueue_bgg_detail_hydration(array[920000005]::bigint[],100::smallint,'detail_open');
create temp table first_claim as select * from public.claim_bgg_detail_hydration_jobs('covers-test',1);
select extensions.is((select external_key from first_claim),'920000005','user demand takes priority over background work');
select extensions.is((select count(*)::integer from public.bgg_sync_jobs where request_source='maintenance'),3,'scheduled claim seeds missing and placeholder rows, including unranked games');
select extensions.is((select count(*)::integer from public.bgg_sync_jobs where external_key='920000003'),0,'stale but known details do not starve missing detail backfill');
select extensions.is((select count(*)::integer from public.bgg_sync_jobs where external_key='920000002'),1,'failed jobs are not recreated, preserving retry limits');
select extensions.is(public.enqueue_bgg_catalog_backfill(12),0,'active jobs are not queued twice');
select extensions.is((select count(*)::integer from public.bgg_sync_jobs where request_source='maintenance' and priority=10),3,'background jobs use maintenance priority');
select extensions.is((select count(*)::integer from public.claim_bgg_detail_hydration_jobs('covers-test-next',12)),3,'scheduled runner claims newly seeded jobs');

reset role;
select * from extensions.finish();
rollback;
