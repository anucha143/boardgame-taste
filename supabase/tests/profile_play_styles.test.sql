begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(12);

insert into auth.users (
  id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at
)
values (
  '99999999-9999-4999-8999-999999999999',
  'play-styles@example.test',
  'authenticated', 'authenticated', '{"provider":"email"}',
  '{"display_name":"Style Player","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',
  now(), now(), now()
);

update public.profiles
set username = 'style_player',
    display_name = 'Style Player',
    profile_visibility = 'public'
where user_id = '99999999-9999-4999-8999-999999999999';

create function pg_temp.style_snapshot(styles jsonb, show_styles boolean)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'displayName', 'Style Player',
      'username', 'style_player',
      'bio', 'Open to strategy and social games.',
      'area', '',
      'timeZone', 'Asia/Bangkok',
      'experience', 'intermediate',
      'playStyle', 'mixed',
      'playStyles', styles,
      'openToInvites', false,
      'visibility', 'public',
      'showArea', false,
      'showInterests', false,
      'showPlayStyles', show_styles,
      'showLibrary', false,
      'showRecentPlays', false,
      'showContactLinks', false,
      'contactLinks', '[]'::jsonb,
      'preferredPlayers', jsonb_build_array(2, 4),
      'preferredDuration', jsonb_build_array(30, 90),
      'preferredComplexity', jsonb_build_array(1.5, 3.5),
      'favoriteMechanics', '[]'::jsonb,
      'favoriteCategories', '[]'::jsonb
    ),
    'library', '[]'::jsonb,
    'plays', '[]'::jsonb,
    'hiddenRecommendations', '[]'::jsonb
  )
$$;

set local role anon;
select extensions.throws_ok(
  $$select public.save_account_state_v7(0, '{}'::jsonb, 'en', false)$$,
  '42501', null,
  'anonymous clients cannot call the account writer'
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

select extensions.throws_ok(
  $$select public.save_account_state_v7(0, '{}'::jsonb, 'en', false)$$,
  '22023', 'invalid play styles',
  'the writer fails closed when the new fields are missing'
);

select extensions.is(
  public.save_account_state_v7(
    0,
    pg_temp.style_snapshot('["social","strategic","cooperative"]'::jsonb, true),
    'en',
    false
  ),
  1::bigint,
  'the current writer saves an ordered top-three selection'
);
select extensions.is(
  (select play_styles from public.profiles where user_id = auth.uid()),
  array['social','strategic','cooperative']::text[],
  'the ordered selection is stored without reordering'
);
select extensions.is(
  (select play_styles_visibility from public.profile_privacy_settings where user_id = auth.uid()),
  'public',
  'opting in makes top play styles public'
);
select extensions.is(
  public.get_public_profile_v6('style_player'::extensions.citext) -> 'playStyles',
  '["social","strategic","cooperative"]'::jsonb,
  'the owner-aware projection includes the ordered styles'
);
select extensions.throws_ok(
  $$select public.save_account_state_v7(
    1,
    pg_temp.style_snapshot('["casual","competitive","cooperative","party"]'::jsonb, true),
    'en', false
  )$$,
  '22023', 'invalid play styles',
  'more than three styles are rejected'
);
select extensions.is(
  (select revision from public.account_state_versions where user_id = auth.uid()),
  1::bigint,
  'an invalid selection does not advance the account revision'
);
select extensions.throws_ok(
  $$select public.save_account_state_v7(
    1,
    pg_temp.style_snapshot('["social","social"]'::jsonb, true),
    'en', false
  )$$,
  '22023', 'invalid play styles',
  'duplicate styles are rejected'
);
select extensions.is(
  public.save_account_state_v7(
    1,
    pg_temp.style_snapshot('["solo","thematic"]'::jsonb, false),
    'en', false
  ),
  2::bigint,
  'the owner can hide play styles without deleting them'
);
select extensions.is(
  (select play_styles_visibility from public.profile_privacy_settings where user_id = auth.uid()),
  'private',
  'opting out narrows top play styles to private'
);

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', 'anon', true);
select extensions.ok(
  not (public.get_public_profile_v6('style_player'::extensions.citext) ? 'playStyles'),
  'an anonymous visitor cannot see hidden play styles'
);

reset role;
select * from extensions.finish();
rollback;
