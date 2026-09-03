begin;
create extension if not exists pgtap with schema extensions;
select extensions.no_plan();
insert into auth.users (id,email,aud,role,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('92222222-2222-4222-8222-222222222222','indexed@example.test','authenticated','authenticated','{"provider":"email"}',
  '{"display_name":"Indexed test","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',now(),now(),now());
update public.profiles set account_status='active' where user_id='92222222-2222-4222-8222-222222222222';
update public.bgg_catalog_snapshots set status='retired' where status='active';
insert into public.bgg_catalog_snapshots (id,importer_version,source_fetched_at,imported_at,activated_at,status,
  source_bytes,csv_bytes,source_sha256,row_count,valid_row_count,invalid_row_count,distinct_id_count,duplicate_row_count,
  ranked_row_count,unranked_row_count,rated_row_count)
values ('92222222-2222-4222-8222-222222222223','indexed-test',now(),now(),now(),'active',100,100,repeat('2',64),1,1,0,1,0,0,1,0);
insert into public.bgg_catalog_items (snapshot_id,bgg_id,primary_name,normalized_name,source_fetched_at)
values ('92222222-2222-4222-8222-222222222223',991234501,'Sparse game','sparse game',now());
select extensions.ok(not has_function_privilege('anon','public.prepare_library_game(integer)','EXECUTE'),'anonymous cannot materialize library identities');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"92222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}',true);
select extensions.is(public.prepare_library_game(991234501),true,'an indexed title can be saved without details');
select extensions.is(public.prepare_library_game(991234501),true,'repeat preparation is idempotent');
select extensions.is(public.prepare_library_game(991234599),false,'arbitrary IDs cannot create fake games');
insert into public.user_games (user_id,game_id) select auth.uid(),id from public.games where bgg_id=991234501;
insert into public.user_game_statuses (user_id,game_id,status) select auth.uid(),id,'favorite' from public.games where bgg_id=991234501;
select extensions.is((select count(*) from public.user_game_statuses where status='owned'),0::bigint,'a favorite has no implicit owned status');
reset role;
select extensions.is((select primary_name from public.games where bgg_id=991234501),'Sparse game','identity uses server-trusted title');
select extensions.is((select source_fetched_at from public.games where bgg_id=991234501),'epoch'::timestamptz,'placeholder does not claim fresh metadata');
select extensions.ok(exists(select 1 from public.bgg_sync_jobs where external_key='991234501' and priority=90),'details queued at library priority');
select extensions.is((select detail_available from public.discover_bgg_catalog('92222222-2222-4222-8222-222222222223') where bgg_id=991234501),false,'discovery does not mistake a reference for hydrated details');
select extensions.is((select detail_count from public.discover_bgg_catalog('92222222-2222-4222-8222-222222222223') limit 1),0::bigint,'metadata count excludes references');
update public.api_rate_limits set request_count=60 where bucket='library-prepare';
set local role authenticated;
select extensions.throws_ok($$select public.prepare_library_game(991234599)$$,'P0001','library preparation rate limit reached','direct RPC materialization has a per-account rate bound');
select extensions.is(public.prepare_library_game(991234501),true,'existing library games remain usable when new preparation is rate limited');
reset role;
select * from extensions.finish();
rollback;
