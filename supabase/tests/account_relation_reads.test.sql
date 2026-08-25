begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(8);

insert into auth.users (
  id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at
)
values (
  '99999999-9999-4999-8999-999999999999',
  'account-relations@example.test',
  'authenticated', 'authenticated', '{"provider":"email"}',
  '{"display_name":"Account Relations","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',
  now(), now(), now()
);

insert into public.games (
  id, bgg_id, primary_name, source_fetched_at, fresh_until, stale_until
)
values (
  '99999999-0000-4999-8999-999999999999', 999999999,
  'Account Relation Game', now(), now() + interval '1 day', now() + interval '2 days'
);

insert into public.taxonomies (id, bgg_id, taxonomy_type, name)
values (
  '99999999-1111-4999-8999-999999999999', 999999999,
  'mechanic', 'Account Relation Mechanic'
);

insert into public.user_games (user_id, game_id)
values (
  '99999999-9999-4999-8999-999999999999',
  '99999999-0000-4999-8999-999999999999'
);

insert into public.user_taxonomy_preferences (user_id, taxonomy_id)
values (
  '99999999-9999-4999-8999-999999999999',
  '99999999-1111-4999-8999-999999999999'
);

set local role anon;
select extensions.throws_ok(
  $$select bgg_id from public.games$$,
  '42501', null,
  'anonymous clients cannot read account game lookups'
);
select extensions.throws_ok(
  $$select name from public.taxonomies$$,
  '42501', null,
  'anonymous clients cannot read account taxonomy lookups'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal1"}',
  true
);
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999999', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.is(
  (select bgg_id from public.games where id = '99999999-0000-4999-8999-999999999999'),
  999999999,
  'an active member can resolve a game foreign key'
);
select extensions.is(
  (select name from public.taxonomies where id = '99999999-1111-4999-8999-999999999999'),
  'Account Relation Mechanic',
  'an active member can resolve a taxonomy foreign key'
);
select extensions.throws_ok(
  $$select primary_name from public.games$$,
  '42501', null,
  'the member lookup grant does not expose other game columns'
);
select extensions.throws_ok(
  $$select bgg_id from public.taxonomies$$,
  '42501', null,
  'the member lookup grant does not expose other taxonomy columns'
);

reset role;
update public.profiles
set account_status = 'suspended'
where user_id = '99999999-9999-4999-8999-999999999999';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal1"}',
  true
);
select set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999999', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.is_empty(
  $$select bgg_id from public.games$$,
  'a suspended member cannot resolve games'
);
select extensions.is_empty(
  $$select name from public.taxonomies$$,
  'a suspended member cannot resolve taxonomies'
);

reset role;
select * from extensions.finish();
rollback;
