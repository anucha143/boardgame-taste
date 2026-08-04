begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(21);

set local role service_role;

-- Keep the fixture deterministic in both a clean database and a database that
-- already contains the real local rehearsal snapshot. This change is inside
-- the test transaction; the rollback at the end restores the prior active row
-- exactly, so the test never needs to delete or permanently retire real data.
update public.bgg_catalog_snapshots
set status = 'retired'
where status = 'active';

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '10000000-0000-4000-8000-000000000001', 'test', now(), now(), 'staging',
  100, 100, repeat('1', 64), 2, 2, 0, 2, 0, 2, 0, 2
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values
  (
    '10000000-0000-4000-8000-000000000001', 101, 'Alpha', 'alpha', 1,
    8.5, now()
  ),
  (
    '10000000-0000-4000-8000-000000000001', 102, 'Beta', 'beta', 2,
    8.0, now()
  );

select extensions.lives_ok(
  $$select public.activate_bgg_catalog_snapshot(
    '10000000-0000-4000-8000-000000000001', 10
  )$$,
  'the first complete snapshot activates'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '10000000-0000-4000-8000-000000000001'),
  'active',
  'the first snapshot becomes active'
);
select extensions.is(
  (select added_row_count from public.bgg_catalog_snapshots
   where id = '10000000-0000-4000-8000-000000000001'),
  2::bigint,
  'the first snapshot records two additions'
);

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '20000000-0000-4000-8000-000000000002', 'test', now(), now(), 'staging',
  100, 100, repeat('2', 64), 2, 2, 0, 2, 0, 2, 0, 2
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values
  (
    '20000000-0000-4000-8000-000000000002', 101, 'Alpha Updated',
    'alpha updated', 1, 8.6, now()
  ),
  (
    '20000000-0000-4000-8000-000000000002', 103, 'Gamma', 'gamma', 2,
    7.9, now()
  );

select extensions.lives_ok(
  $$select public.activate_bgg_catalog_snapshot(
    '20000000-0000-4000-8000-000000000002', 10
  )$$,
  'a complete changed snapshot activates'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  'active',
  'the changed snapshot becomes active'
);
select extensions.is(
  (select added_row_count from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  1::bigint,
  'activation metrics record one addition'
);
select extensions.is(
  (select updated_row_count from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  1::bigint,
  'activation metrics record one update'
);
select extensions.is(
  (select retired_row_count from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  1::bigint,
  'activation metrics record one retirement'
);
select extensions.is(
  (select previous_snapshot_id from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  '10000000-0000-4000-8000-000000000001'::uuid,
  'activation records the prior snapshot'
);

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '30000000-0000-4000-8000-000000000003', 'test', now(), now(), 'staging',
  100, 100, repeat('3', 64), 1, 1, 0, 1, 0, 1, 0, 1
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values (
  '30000000-0000-4000-8000-000000000003', 103, 'Gamma', 'gamma', 2,
  7.9, now()
);

select extensions.throws_ok(
  $$select public.activate_bgg_catalog_snapshot(
    '30000000-0000-4000-8000-000000000003', 10
  )$$,
  '22023', null,
  'an unexpectedly shrunken snapshot is rejected'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  'active',
  'a rejected shrink leaves the prior snapshot active'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '30000000-0000-4000-8000-000000000003'),
  'staging',
  'a rejected shrink remains available for inspection'
);

select extensions.lives_ok(
  $$select public.restore_bgg_catalog_snapshot(
    '10000000-0000-4000-8000-000000000001'
  )$$,
  'an operator can restore a complete retired snapshot'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '10000000-0000-4000-8000-000000000001'),
  'active',
  'rollback restores the selected snapshot'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '20000000-0000-4000-8000-000000000002'),
  'retired',
  'rollback retires the current snapshot'
);
select extensions.is(
  (select count(*) from public.bgg_catalog_items
   where snapshot_id = '10000000-0000-4000-8000-000000000001'),
  2::bigint,
  'rollback keeps the prior snapshot items intact'
);
select extensions.ok(
  not exists (
    select 1 from public.bgg_catalog_snapshots
    where id = '20000000-0000-4000-8000-000000000002'
      and status = 'active'
  ),
  'rollback does not leave the replaced snapshot active'
);

insert into public.bgg_catalog_snapshots (
  id, importer_version, source_fetched_at, imported_at, status,
  source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
  invalid_row_count, distinct_id_count, duplicate_row_count,
  ranked_row_count, unranked_row_count, rated_row_count
)
values (
  '40000000-0000-4000-8000-000000000004', 'test', now(), now(), 'staging',
  100, 100, repeat('1', 64), 2, 2, 0, 2, 0, 2, 0, 2
);

insert into public.bgg_catalog_items (
  snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
  average_rating, source_fetched_at
)
values
  (
    '40000000-0000-4000-8000-000000000004', 101, 'Alpha', 'alpha', 1,
    8.5, now()
  ),
  (
    '40000000-0000-4000-8000-000000000004', 102, 'Beta', 'beta', 2,
    8.0, now()
  );

select extensions.lives_ok(
  $$select public.activate_bgg_catalog_snapshot(
    '40000000-0000-4000-8000-000000000004', 10
  )$$,
  're-importing an active source is a successful no-op'
);
select extensions.is(
  (select status from public.bgg_catalog_snapshots
   where id = '40000000-0000-4000-8000-000000000004'),
  'retired',
  'the duplicate staging evidence is retained as retired'
);
select extensions.is(
  (select count(*) from public.bgg_catalog_snapshots where status = 'active'),
  1::bigint,
  'idempotent activation keeps exactly one active snapshot'
);

set local role anon;
select extensions.throws_ok(
  $$select * from public.bgg_catalog_items$$,
  '42501', null,
  'anonymous clients cannot read raw catalog rows'
);
reset role;

select * from extensions.finish();
rollback;
