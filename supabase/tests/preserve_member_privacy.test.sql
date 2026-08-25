begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(9);

insert into auth.users (
  id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at
)
values (
  '88888888-8888-4888-8888-888888888888',
  'member-privacy@example.test',
  'authenticated', 'authenticated', '{"provider":"email"}',
  '{"display_name":"Member Privacy","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',
  now(), now(), now()
);

update public.profiles
set username = 'member_privacy', display_name = 'Member Privacy'
where user_id = '88888888-8888-4888-8888-888888888888';

insert into public.games (
  id, bgg_id, primary_name, source_fetched_at, fresh_until, stale_until
)
values (
  '88888888-0000-4888-8888-888888888888', 888888888, 'Privacy Game',
  now(), now() + interval '1 day', now() + interval '2 days'
);

update public.profile_privacy_settings
set area_visibility = 'members',
    contact_visibility = 'members',
    interests_visibility = 'members',
    recent_plays_visibility = 'members',
    library_visibility = 'members'
where user_id = '88888888-8888-4888-8888-888888888888';

create function pg_temp.privacy_snapshot(show_fields boolean)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'displayName', 'Member Privacy',
      'username', 'member_privacy',
      'bio', 'Safe update',
      'area', 'Bangkok',
      'timeZone', 'Asia/Bangkok',
      'experience', 'intermediate',
      'playStyle', 'cooperative',
      'openToInvites', false,
      'visibility', 'public',
      'showArea', show_fields,
      'showInterests', show_fields,
      'showLibrary', show_fields,
      'showRecentPlays', show_fields,
      'showContactLinks', show_fields,
      'contactLinks', '[]'::jsonb,
      'preferredPlayers', jsonb_build_array(2, 4),
      'preferredDuration', jsonb_build_array(30, 90),
      'preferredComplexity', jsonb_build_array(1.5, 3.5),
      'favoriteMechanics', '[]'::jsonb,
      'favoriteCategories', '[]'::jsonb
    ),
    'library', '[]'::jsonb,
    'plays', jsonb_build_array(jsonb_build_object(
      'id', '88888888-1111-4888-8888-888888888888',
      'gameId', 888888888,
      'playedOn', '2026-08-24',
      'participants', '[]'::jsonb
    )),
    'hiddenRecommendations', '[]'::jsonb
  )
$$;

set local role anon;
select extensions.throws_ok(
  $$select * from public.account_state_versions$$,
  '42501', null,
  'anonymous clients cannot read account revisions'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(0, '{}'::jsonb, 'en', false)$$,
  '42501', null,
  'anonymous clients cannot call the current account writer'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"88888888-8888-4888-8888-888888888888","role":"authenticated","aal":"aal1"}',
  true
);
select set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888888', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.is(
  (select revision from public.account_state_versions),
  0::bigint,
  'an active owner with sufficient AAL can read only the current revision'
);

select extensions.throws_ok(
  $$select public.save_account_state_v5(0, pg_temp.privacy_snapshot(true), 'en', false)$$,
  '42501', null,
  'authenticated clients cannot call the superseded writer'
);
select extensions.is(
  public.save_account_state_v6(0, pg_temp.privacy_snapshot(true), 'en', false),
  1::bigint,
  'the current writer accepts an unchanged members-visible snapshot'
);
select extensions.ok(
  (select area_visibility = 'members'
      and contact_visibility = 'members'
      and interests_visibility = 'members'
      and recent_plays_visibility = 'members'
      and library_visibility = 'members'
   from public.profile_privacy_settings where user_id = auth.uid()),
  'unrelated account writes cannot widen members-only fields to public'
);
select extensions.is(
  (select visibility from public.play_sessions
   where user_id = auth.uid() and id = '88888888-1111-4888-8888-888888888888'),
  'members',
  'play visibility remains members-only'
);
select extensions.is(
  public.save_account_state_v6(1, pg_temp.privacy_snapshot(false), 'en', false),
  2::bigint,
  'the owner can still narrow all fields to private'
);
select extensions.ok(
  (select area_visibility = 'private'
      and contact_visibility = 'private'
      and interests_visibility = 'private'
      and recent_plays_visibility = 'private'
      and library_visibility = 'private'
   from public.profile_privacy_settings where user_id = auth.uid()),
  'explicit opt-out narrows every field to private'
);

reset role;
select * from extensions.finish();
rollback;
