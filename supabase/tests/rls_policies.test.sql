begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(120);

-- Stable identities make failures easy to reproduce and inspect.
insert into auth.users (
  id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at
)
values
  (
    '11111111-1111-4111-8111-111111111111', 'owner@example.test',
    'authenticated', 'authenticated', '{"provider":"email"}',
    '{"display_name":"Owner","terms_version":"2026-07-30","privacy_version":"2026-07-30"}', now(), now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222', 'other@example.test',
    'authenticated', 'authenticated', '{"provider":"email"}',
    '{"display_name":"Other","terms_version":"2026-07-30","privacy_version":"2026-07-30"}', now(), now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333', 'moderator@example.test',
    'authenticated', 'authenticated', '{"provider":"email"}',
    '{"display_name":"Moderator","terms_version":"2026-07-30","privacy_version":"2026-07-30"}', now(), now(), now()
  ),
  (
    '44444444-4444-4444-8444-444444444444', 'suspended@example.test',
    'authenticated', 'authenticated', '{"provider":"email"}',
    '{"display_name":"Suspended","terms_version":"2026-07-30","privacy_version":"2026-07-30"}', now(), now(), now()
  );

update public.profiles
set username = case user_id
      when '11111111-1111-4111-8111-111111111111' then 'owner_player'
      when '22222222-2222-4222-8222-222222222222' then 'other_player'
      when '33333333-3333-4333-8333-333333333333' then 'mod_player'
      else 'suspended_player'
    end,
    display_name = case user_id
      when '11111111-1111-4111-8111-111111111111' then 'Owner'
      when '22222222-2222-4222-8222-222222222222' then 'Other'
      when '33333333-3333-4333-8333-333333333333' then 'Moderator'
      else 'Suspended'
    end,
    profile_visibility = case
      when user_id = '22222222-2222-4222-8222-222222222222' then 'public'
      else 'private'
    end,
    broad_area = 'Bangkok',
    contact_links = '{"links":[{"label":"Community","url":"https://example.test/player"}]}',
    account_status = case
      when user_id = '44444444-4444-4444-8444-444444444444' then 'suspended'
      else 'active'
    end;

update public.profile_privacy_settings
set area_visibility = 'members',
    contact_visibility = 'public',
    recent_plays_visibility = 'public',
    library_visibility = 'public'
where user_id = '22222222-2222-4222-8222-222222222222';

update public.profiles
set bio = 'Reported bio'
where user_id = '22222222-2222-4222-8222-222222222222';

insert into public.user_roles (user_id, role)
values ('33333333-3333-4333-8333-333333333333', 'moderator');

select extensions.is(
  (select count(*) from public.account_consents),
  4::bigint,
  'every provisioned identity has one immutable consent record'
);
select extensions.ok(
  not exists (
    select 1 from public.account_consents
    where terms_version <> '2026-07-30'
      or privacy_version <> '2026-07-30'
      or terms_accepted_at is null
      or privacy_acknowledged_at is null
  ),
  'consent records preserve document versions and server timestamps'
);
select extensions.throws_ok(
  $$insert into auth.users (
      id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, email_confirmed_at
    ) values (
      '55555555-5555-4555-8555-555555555555', 'no-consent@example.test',
      'authenticated', 'authenticated', '{"provider":"email"}', '{}',
      now(), now(), now()
    )$$,
  '23514', null,
  'identity provisioning rejects missing legal consent'
);

update public.profile_privacy_settings
set contact_visibility = 'private'
where user_id = '22222222-2222-4222-8222-222222222222';

set local role anon;
select extensions.ok(
  public.get_public_profile_v3('owner_player'::extensions.citext) is null,
  'anonymous callers cannot read a private profile through the compatibility projection'
);
select extensions.ok(
  public.get_public_profile_v5('owner_player'::extensions.citext) is null,
  'anonymous callers cannot read a private profile through the current projection'
);
reset role;

select extensions.ok(
  not (public.get_public_profile_v3('other_player'::extensions.citext)
    ?| array['area', 'openToInvites', 'contactLinks']),
  'retired location and contact fields are absent from the public projection'
);
update public.profile_privacy_settings
set contact_visibility = 'public'
where user_id = '22222222-2222-4222-8222-222222222222';

insert into public.games (
  id, bgg_id, primary_name, year_published, min_players, max_players,
  source_fetched_at, fresh_until, stale_until
)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1001, 'Public Game', 2025, 2, 4,
    now(), now() + interval '1 day', now() + interval '7 days'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 1002, 'Owner Game', 2024, 1, 5,
    now(), now() + interval '1 day', now() + interval '7 days'
  );

-- Namespace fixture names so populated local catalogs cannot create duplicate
-- taxonomy matches during the atomic snapshot assertions.
insert into public.taxonomies (id, bgg_id, taxonomy_type, name)
values
  ('a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', 2001, 'mechanic', 'RLS Tile Placement'),
  ('b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2', 2002, 'category', 'RLS Puzzle');

insert into public.user_games (
  user_id, game_id, personal_rating, private_note, pinned, pin_position
)
values (
  '22222222-2222-4222-8222-222222222222',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  9.5,
  'never expose this library note',
  true,
  1
);

insert into public.user_game_statuses (user_id, game_id, status)
values
  (
    '22222222-2222-4222-8222-222222222222',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'favorite'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'want_to_buy'
  );

insert into public.play_sessions (
  id, user_id, game_id, played_on, result_summary, private_note, visibility
)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '22222222-2222-4222-8222-222222222222',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  current_date,
  'Other won',
  'never expose this play note',
  'public'
);

insert into public.play_participants (
  id, play_session_id, guest_name, result, is_winner
)
values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'Private Guest',
  'Secret result',
  true
);

insert into public.profile_reports (
  id, public_reference, reporter_user_id, reported_user_id,
  reason, details, content_snapshot
)
values
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'MM-20260714-ABCDE',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'spam',
    'Repeated unsolicited messages',
    '{"username":"other_player","displayName":"Other"}'
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
    'MM-20260714-ABC01',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'personal_info',
    'Profile needs to be hidden during review',
    '{"username":"other_player","displayName":"Other"}'
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2',
    'MM-20260714-ABC02',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'harassment',
    'Bio contains the reported content',
    '{"username":"other_player","displayName":"Other","bio":"Reported bio"}'
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3',
    'MM-20260714-ABC03',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'impersonation',
    'Repeated severe violations',
    '{"username":"other_player","displayName":"Other"}'
  );

select extensions.is(
  (select count(*) from public.profiles),
  4::bigint,
  'auth trigger provisions one profile per user'
);
select extensions.is(
  (select count(*) from public.profile_privacy_settings),
  4::bigint,
  'auth trigger provisions privacy defaults'
);
select extensions.is(
  (select count(*) from public.user_preferences),
  4::bigint,
  'auth trigger provisions recommendation preferences'
);
select extensions.is(
  (select count(*) from public.account_state_versions),
  4::bigint,
  'auth trigger provisions an optimistic-concurrency revision'
);
select extensions.is(
  (select public from storage.buckets where id = 'avatars'),
  false,
  'avatar objects live in a private storage bucket'
);
select extensions.ok(
  not exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relname in (
        'profiles', 'profile_privacy_settings', 'user_preferences',
        'user_games', 'user_game_statuses', 'play_sessions',
        'play_participants', 'recommendation_feedback', 'profile_blocks',
        'profile_reports', 'audit_events', 'product_events'
      )
      and not c.relrowsecurity
  ),
  'all sensitive public tables have RLS enabled'
);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', 'anon', true);

select extensions.throws_ok(
  $$select * from public.profiles$$,
  '42501', null,
  'anonymous users cannot read raw profiles'
);
select extensions.ok(
  public.get_public_profile_v3('other_player'::extensions.citext) ->> 'username' = 'other_player',
  'anonymous users can read a public allowlisted profile'
);
select extensions.ok(
  not (public.get_public_profile_v3('other_player'::extensions.citext)
    ?| array['accountStatus', 'email', 'onboardingStep']),
  'public projection omits identity and workflow fields'
);
select extensions.ok(
  not (public.get_public_profile_v3('other_player'::extensions.citext)
    ?| array['area', 'openToInvites', 'contactLinks']),
  'legacy location and contact values stay outside the strict public allowlist'
);
select extensions.is(
  public.get_public_profile_v3('other_player'::extensions.citext)
    #>> '{publicStats,totalSessions}',
  '1',
  'public aggregate stats count only sessions allowed by play privacy'
);
select extensions.ok(
  not ((public.get_public_profile_v3('other_player'::extensions.citext) #> '{games,0}')
    ?| array['personalRating', 'privateNote', 'want_to_buy']),
  'public library projection omits private ratings, notes, and private statuses'
);
select extensions.ok(
  not ((public.get_public_profile_v3('other_player'::extensions.citext) #> '{recentPlays,0}')
    ?| array['participants', 'guestName', 'result', 'resultSummary', 'privateNote']),
  'public play projection omits participant identities, results, and notes'
);
select extensions.ok(
  public.get_public_profile_v3('suspended_player'::extensions.citext) is null,
  'inactive profiles are never public'
);
select extensions.throws_ok(
  $$select public.is_moderator()$$,
  '42501', null,
  'anonymous users cannot call membership-role helpers'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(0, '{}'::jsonb, 'en', false)$$,
  '42501', null,
  'anonymous users cannot call the account snapshot writer'
);
select extensions.throws_ok(
  $$select public.request_account_deletion()$$,
  '42501', null,
  'anonymous users cannot request account deletion'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.ok(public.is_active_user(), 'active owner is recognized');
select extensions.is(
  (select count(*) from public.profiles),
  1::bigint,
  'owner can read only their raw profile'
);
select extensions.is(
  (select count(*) from public.profiles where user_id = '22222222-2222-4222-8222-222222222222'),
  0::bigint,
  'owner cannot read another raw profile'
);
select extensions.is(
  (select count(*) from public.user_preferences),
  1::bigint,
  'owner can read their preferences'
);
select extensions.is(
  (select count(*) from public.user_preferences
   where user_id = '22222222-2222-4222-8222-222222222222'),
  0::bigint,
  'owner cannot read another user preferences'
);
select extensions.lives_ok(
  $$update public.profiles set bio = 'A safe owner edit' where user_id = auth.uid()$$,
  'owner may update allowlisted profile fields'
);
select extensions.is(
  (select bio from public.profiles where user_id = auth.uid()),
  'A safe owner edit',
  'allowlisted profile edit persists'
);
select extensions.lives_ok(
  $$insert into public.user_games (user_id, game_id)
    values (auth.uid(), 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'owner may insert their own library row'
);
select extensions.throws_ok(
  $$insert into public.user_games (user_id, game_id)
    values ('22222222-2222-4222-8222-222222222222',
            'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  '42501', null,
  'owner cannot forge another user library row'
);
select extensions.throws_ok(
  $$update public.profiles set account_status = 'suspended' where user_id = auth.uid()$$,
  '42501', null,
  'client cannot write protected account workflow fields'
);
select extensions.throws_ok(
  $$update public.profiles
    set avatar_path = '22222222-2222-4222-8222-222222222222/avatar.webp'
    where user_id = auth.uid()$$,
  '23514', null,
  'profile cannot reference an avatar outside its owner folder'
);
select extensions.lives_ok(
  $$update public.profiles
      set avatar_path = auth.uid()::text || '/avatar.webp'
      where user_id = auth.uid();
    update public.profiles set avatar_path = null where user_id = auth.uid()$$,
  'owner can attach and remove only their canonical avatar path'
);
select extensions.is(
  (select count(*) from public.profile_reports),
  0::bigint,
  'non-moderator cannot read report records'
);
select extensions.throws_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'dismiss', 'not allowed', null
    )$$,
  '42501', null,
  'non-moderator cannot perform moderation actions'
);
select extensions.throws_ok(
  $$select public.consume_api_rate_limit(
      'test', repeat('a', 64), now(), now() + interval '1 minute', 1
    )$$,
  '42501', null,
  'authenticated clients cannot call the server-only rate limiter'
);
select extensions.throws_ok(
  $$select public.claim_account_state_revision(auth.uid(), 0)$$,
  '42501', null,
  'authenticated clients cannot claim server-side state revisions'
);
select extensions.throws_ok(
  $$select * from public.claim_due_account_deletions('browser-client', 1)$$,
  '42501', null,
  'authenticated clients cannot claim account-deletion jobs'
);

create function pg_temp.owner_snapshot()
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'displayName', 'Atomic Owner',
      'username', 'owner_player',
      'bio', 'Written in one transaction',
      'area', 'Bangkok',
      'timeZone', 'Asia/Bangkok',
      'experience', 'intermediate',
      'playStyle', 'cooperative',
      'openToInvites', true,
      'visibility', 'private',
      'showArea', false,
      'showInterests', false,
      'showLibrary', false,
      'showRecentPlays', false,
      'showContactLinks', true,
      'contactLinks', jsonb_build_array(jsonb_build_object(
        'label', 'Table group',
        'url', 'https://example.test/table-group'
      )),
      'preferredPlayers', jsonb_build_array(2, 4),
      'preferredDuration', jsonb_build_array(30, 90),
      'preferredComplexity', jsonb_build_array(1.5, 3.5),
      'favoriteMechanics', jsonb_build_array('RLS Tile Placement'),
      'favoriteCategories', jsonb_build_array('RLS Puzzle')
    ),
    'library', jsonb_build_array(jsonb_build_object(
      'gameId', 1002,
      'statuses', jsonb_build_array('favorite'),
      'personalRating', 8,
      'note', 'Atomic private note',
      'pinned', true,
      'pinPosition', 1,
      'addedAt', '2026-07-15T00:00:00.000Z',
      'updatedAt', '2026-07-15T01:00:00.000Z'
    )),
    'plays', jsonb_build_array(jsonb_build_object(
      'id', 'abababab-abab-4bab-8bab-abababababab',
      'gameId', 1002,
      'playedOn', '2026-07-15',
      'durationMinutes', 60,
      'playerCount', 2,
      'location', 'Bangkok board-game cafe',
      'result', 'Close game',
      'note', 'Atomic play note',
      'participants', jsonb_build_array(jsonb_build_object(
        'id', 'acacacac-acac-4cac-8cac-acacacacacac',
        'name', 'Guest Player',
        'result', '42 points',
        'isWinner', true
      ))
    )),
    'hiddenRecommendations', jsonb_build_array(1001)
  )
$$;

select extensions.is(
  public.save_account_state_v6(0, pg_temp.owner_snapshot(), 'en', false),
  1::bigint,
  'authenticated owner atomically saves the expected snapshot revision'
);
select extensions.is(
  (select bio from public.profiles where user_id = auth.uid()),
  'Written in one transaction',
  'successful snapshot persists the profile in the same transaction'
);
select extensions.ok(
  (select onboarding_completed_at is null from public.profiles where user_id = auth.uid()),
  'ordinary autosave does not complete onboarding'
);
select extensions.is(
  (select play_style from public.profiles where user_id = auth.uid()),
  'cooperative',
  'snapshot persists the selected play style'
);
select extensions.ok(
  (select contact_links #>> '{links,0,url}' = 'https://example.test/table-group'
      from public.profiles where user_id = auth.uid())
  and (select contact_visibility = 'public'
      from public.profile_privacy_settings where user_id = auth.uid()),
  'snapshot persists contact links and their visibility in the same transaction'
);
select extensions.ok(
  (select interests_visibility = 'private'
      from public.profile_privacy_settings where user_id = auth.uid()),
  'snapshot independently keeps interests private'
);
select extensions.ok(
  (select library_visibility = 'private'
      from public.profile_privacy_settings where user_id = auth.uid()),
  'snapshot independently keeps the public library private'
);
select extensions.is(
  (select pin_position from public.user_games
   where user_id = auth.uid()
     and game_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  1::smallint,
  'snapshot persists the owner-defined profile pin position'
);
select extensions.is(
  (select updated_at from public.user_games
   where user_id = auth.uid()
     and game_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  '2026-07-15T01:00:00.000Z'::timestamptz,
  'snapshot preserves the last-changed time for each library game'
);
select extensions.throws_ok(
  $$insert into public.user_games (user_id, game_id, pinned, pin_position)
    values (
      auth.uid(),
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      true,
      1
    )$$,
  '23505', null,
  'one owner cannot assign the same profile position to two games'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(
      1,
      jsonb_set(
        pg_temp.owner_snapshot(),
        '{library}',
        (
          select jsonb_agg(
            jsonb_set(
              pg_temp.owner_snapshot() #> '{library,0}',
              '{pinPosition}',
              to_jsonb(position)
            )
          )
          from generate_series(1, 7) position
        )
      ),
      'en', false
    )$$,
  '22023', null,
  'the atomic writer rejects more than six profile pins'
);
select extensions.throws_ok(
  $$update public.profiles
    set contact_links = '{"links":[{"label":"Unsafe","url":"javascript:alert(1)"}]}'
    where user_id = auth.uid()$$,
  '23514', null,
  'database rejects unsafe contact-link schemes'
);
select extensions.ok(
  exists (
    select 1
    from public.user_games ug
    join public.user_game_statuses ugs using (user_id, game_id)
    where ug.user_id = auth.uid()
      and ug.game_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
      and ug.private_note = 'Atomic private note'
      and ugs.status = 'favorite'
  ),
  'snapshot persists private library fields and mapped statuses together'
);
select extensions.ok(
  exists (
    select 1
    from public.play_sessions ps
    join public.play_participants pp on pp.play_session_id = ps.id
    where ps.user_id = auth.uid()
      and ps.private_note = 'Atomic play note'
      and ps.broad_location = 'Bangkok board-game cafe'
      and ps.visibility = 'private'
      and pp.guest_name = 'Guest Player'
      and pp.is_winner
  ),
  'snapshot persists plays and participants together'
);
select extensions.is(
  (select count(*) from public.user_hidden_recommendations where user_id = auth.uid()),
  1::bigint,
  'snapshot replaces hidden recommendations'
);
select extensions.is(
  (select count(*) from public.user_taxonomy_preferences where user_id = auth.uid()),
  2::bigint,
  'snapshot persists every selected mechanic and category'
);
select extensions.ok(
  public.save_account_state_v6(0, pg_temp.owner_snapshot(), 'en', false) is null,
  'stale snapshot revision cannot overwrite newer data'
);
select extensions.is(
  public.save_account_state_v6(1, pg_temp.owner_snapshot(), 'en', true),
  2::bigint,
  'explicit completion saves the final snapshot and advances its revision'
);
select extensions.ok(
  (select onboarding_step = 4 and onboarding_completed_at is not null
   from public.profiles where user_id = auth.uid()),
  'onboarding completion changes only on the explicit final save'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(
      2,
      jsonb_set(
        pg_temp.owner_snapshot(),
        '{plays,0,playedOn}',
        '"2999-01-01"'::jsonb
      ),
      'en',
      false
    )$$,
  '22023', null,
  'future play dates are rejected at the database transaction boundary'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(
      2,
      jsonb_set(
        pg_temp.owner_snapshot(),
        '{profile,favoriteMechanics}',
        '["Unknown Mechanic"]'::jsonb
      ),
      'en',
      false
    )$$,
  'P0002', null,
  'an unavailable taxonomy aborts the whole snapshot transaction'
);
select extensions.throws_ok(
  $$select public.save_account_state_v6(
      2,
      jsonb_set(pg_temp.owner_snapshot(), '{library,0,gameId}', '9999'::jsonb),
      'en',
      false
    )$$,
  'P0002', null,
  'missing catalog references abort the whole snapshot transaction'
);
select extensions.is(
  public.save_account_state_v6(2, pg_temp.owner_snapshot(), 'en', false),
  3::bigint,
  'failed snapshot leaves the expected revision available for a retry'
);
select extensions.ok(
  exists (
    select 1 from public.user_games ug
    where ug.user_id = auth.uid()
      and ug.game_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  ),
  'failed snapshot rolls back earlier table replacements'
);
update public.profiles
set time_zone = 'Pacific/Honolulu'
where user_id = auth.uid();
select extensions.is(
  public.save_account_state_v6(
    3,
    jsonb_set(
      jsonb_set(
        pg_temp.owner_snapshot(),
        '{profile,timeZone}',
        to_jsonb('Pacific/Kiritimati'::text)
      ),
      '{plays,0,playedOn}',
      to_jsonb(timezone('Pacific/Kiritimati', now())::date::text)
    ),
    'en',
    false
  ),
  4::bigint,
  'first save validates today against the submitted browser zone, not the stale stored zone'
);
select extensions.ok(
  not (public.get_public_profile_v3('other_player'::extensions.citext) ? 'area'),
  'retired broad area stays hidden from active members too'
);
select extensions.lives_ok(
  $$insert into public.profile_blocks (blocker_user_id, blocked_user_id)
    values (auth.uid(), '22222222-2222-4222-8222-222222222222')$$,
  'owner can block another active profile'
);
select extensions.ok(
  public.get_public_profile_v3('other_player'::extensions.citext) is null,
  'blocked profiles disappear from the safe public projection'
);
select extensions.lives_ok(
  $$delete from public.profile_blocks
    where blocker_user_id = auth.uid()
      and blocked_user_id = '22222222-2222-4222-8222-222222222222'$$,
  'owner can unblock a profile'
);
select extensions.ok(
  public.get_public_profile_v3('other_player'::extensions.citext) is not null,
  'unblocked profile becomes visible again'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.ok(public.is_moderator(), 'active moderator role is recognized');
select extensions.is(
  (select count(*) from public.profile_reports),
  4::bigint,
  'moderator can read the report queue'
);
select extensions.throws_ok(
  $$update public.profile_reports set status = 'resolved'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'$$,
  '42501', null,
  'moderator cannot bypass the constrained resolution RPC'
);
select extensions.lives_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'dismiss',
      'Reviewed and closed',
      null
    )$$,
  'moderator can dismiss an open report through the constrained RPC'
);
select extensions.is(
  (select status from public.profile_reports
   where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  'resolved',
  'moderation RPC resolves the handled report'
);
select extensions.lives_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
      'hide_profile',
      'Temporarily hidden for privacy review',
      null
    )$$,
  'moderator can immediately hide a reported profile'
);
reset role;
select extensions.is(
  (select profile_visibility from public.profiles
   where user_id = '22222222-2222-4222-8222-222222222222'),
  'private',
  'hide action removes the profile from public visibility'
);
set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.lives_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2',
      'remove_content',
      'Removed the reported biography text',
      'bio'
    )$$,
  'moderator can remove one specific public profile field'
);
reset role;
select extensions.is(
  (select bio from public.profiles
   where user_id = '22222222-2222-4222-8222-222222222222'),
  '',
  'specific-content action clears only the selected biography field'
);
set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.lives_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3',
      'suspend_account',
      'Suspended after repeated severe violations',
      null
    )$$,
  'moderator can suspend the reported account'
);
reset role;
select extensions.is(
  (select account_status from public.profiles
   where user_id = '22222222-2222-4222-8222-222222222222'),
  'suspended',
  'suspension makes the reported account inactive'
);
set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.is(
  (select count(*) from public.audit_events
   where event_type like 'moderation.report.%'
     and nullif(metadata ->> 'reason', '') is not null),
  4::bigint,
  'every moderation action records its internal reason in the audit log'
);
select extensions.throws_ok(
  $$select public.moderate_profile_report(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'dismiss', 'again', null
    )$$,
  'P0002', null,
  'an already handled report cannot be moderated twice'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.ok(not public.is_active_user(), 'suspended identity is inactive');
select extensions.is(
  (select count(*) from public.profiles),
  0::bigint,
  'suspended identity cannot read even its owner row'
);
select extensions.throws_ok(
  $$insert into public.product_events (user_id, event_name, properties)
    values (auth.uid(), 'search_completed', '{}')$$,
  '42501', null,
  'suspended identity cannot write product events'
);
select extensions.throws_ok(
  $$select public.request_account_deletion()$$,
  '42501', null,
  'suspended identity cannot request account deletion'
);

reset role;
set local role service_role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', 'service_role', true);

select extensions.is(
  public.claim_account_state_revision(
    '22222222-2222-4222-8222-222222222222', 0
  ),
  1::bigint,
  'service role atomically claims the expected revision'
);
select extensions.ok(
  public.claim_account_state_revision(
    '22222222-2222-4222-8222-222222222222', 0
  ) is null,
  'stale expected revision cannot overwrite newer state'
);
select extensions.ok(
  public.consume_api_rate_limit(
    'test-bucket', repeat('a', 64), date_trunc('minute', now()),
    date_trunc('minute', now()) + interval '1 minute', 1
  ),
  'first request inside a server rate-limit bucket is accepted'
);
select extensions.ok(
  not public.consume_api_rate_limit(
    'test-bucket', repeat('a', 64), date_trunc('minute', now()),
    date_trunc('minute', now()) + interval '1 minute', 1
  ),
  'request beyond the server rate limit is rejected'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'test.deletion_request_id',
  public.request_account_deletion() ->> 'requestId',
  true
);

select extensions.ok(
  current_setting('test.deletion_request_id')::uuid is not null,
  'active owner can request account deletion'
);
select extensions.is(
  public.request_account_deletion() ->> 'requestId',
  current_setting('test.deletion_request_id'),
  'repeating account deletion returns the existing request'
);

reset role;
select extensions.ok(
  (select account_status = 'deleting' and profile_visibility = 'private'
   from public.profiles
   where user_id = '11111111-1111-4111-8111-111111111111')
  and public.get_public_profile_v3('owner_player'::extensions.citext) is null,
  'a deletion request immediately makes the profile private and inactive'
);
select extensions.is(
  (select count(*) from public.account_deletion_requests
   where user_id = '11111111-1111-4111-8111-111111111111'
     and status = 'requested'),
  1::bigint,
  'retries create exactly one active deletion request'
);
select extensions.is(
  (select count(*) from public.audit_events
   where subject_user_id = '11111111-1111-4111-8111-111111111111'
     and event_type = 'account.deletion.requested'),
  1::bigint,
  'retries create exactly one deletion audit event'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.is(
  public.get_own_account_status() ->> 'accountStatus',
  'deleting',
  'a deleting owner can read the minimal recovery status'
);
select extensions.is(
  public.get_own_account_status() #>> '{deletion,status}',
  'requested',
  'the recovery status exposes only the active deletion workflow state'
);
select extensions.is(
  public.get_own_account_status() #>> '{deletion,canRestore}',
  'true',
  'the database clock marks an unexpired unclaimed deletion as recoverable'
);
select extensions.is(
  public.cancel_account_deletion() ->> 'restored',
  'true',
  'the owner can cancel deletion during the unclaimed recovery window'
);

reset role;
select extensions.ok(
  (select account_status = 'active' and profile_visibility = 'private'
   from public.profiles
   where user_id = '11111111-1111-4111-8111-111111111111')
  and (select status = 'cancelled' and completed_at is not null
       from public.account_deletion_requests
       where id = current_setting('test.deletion_request_id')::uuid),
  'recovery reactivates the account but keeps its profile private'
);
select extensions.is(
  (select count(*) from public.audit_events
   where subject_user_id = '11111111-1111-4111-8111-111111111111'
     and event_type = 'account.deletion.cancelled'),
  1::bigint,
  'account recovery records one cancellation audit event'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.is(
  public.cancel_account_deletion() ->> 'restored',
  'false',
  'repeating recovery on an active account is idempotent'
);
select set_config(
  'test.cancelled_deletion_request_id',
  current_setting('test.deletion_request_id'),
  true
);
select set_config(
  'test.deletion_request_id',
  public.request_account_deletion() ->> 'requestId',
  true
);
select extensions.isnt(
  current_setting('test.deletion_request_id'),
  current_setting('test.cancelled_deletion_request_id'),
  'a later deletion request receives a new workflow id'
);

reset role;

update public.account_deletion_requests
set purge_after = timezone('utc', now()) - interval '1 minute'
where id = current_setting('test.deletion_request_id')::uuid;

set local role authenticated;
select extensions.is(
  public.get_own_account_status() #>> '{deletion,canRestore}',
  'false',
  'the database clock closes an expired recovery before maintenance claims it'
);
select extensions.throws_ok(
  $$select public.cancel_account_deletion()$$,
  '55000', null,
  'an expired unclaimed deletion cannot be cancelled'
);

reset role;
set local role service_role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', 'service_role', true);
select extensions.is(
  (select id::text from public.claim_due_account_deletions('test-worker', 20)),
  current_setting('test.deletion_request_id'),
  'service worker claims a due account deletion'
);
select extensions.is(
  (select count(*) from public.claim_due_account_deletions('second-worker', 20)),
  0::bigint,
  'a fresh deletion claim cannot be claimed twice'
);

reset role;
update public.account_deletion_requests
set locked_at = timezone('utc', now()) - interval '16 minutes'
where id = current_setting('test.deletion_request_id')::uuid;

set local role service_role;
select extensions.is(
  (select id::text from public.claim_due_account_deletions('recovery-worker', 20)),
  current_setting('test.deletion_request_id'),
  'an abandoned deletion claim becomes recoverable'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.throws_ok(
  $$select public.cancel_account_deletion()$$,
  '55000', null,
  'a purge claimed by maintenance can no longer be cancelled'
);

reset role;
select extensions.throws_ok(
  $$update public.profiles set username = 'admin'
    where user_id = '11111111-1111-4111-8111-111111111111'$$,
  '23514', null,
  'reserved usernames are rejected at the database boundary'
);

-- Optional MFA is an authorization boundary, not only a Next.js redirect.
update public.profiles
set profile_visibility = 'private',
    account_status = 'active'
where user_id = '22222222-2222-4222-8222-222222222222';

insert into auth.mfa_factors (
  id, user_id, friendly_name, factor_type, status,
  created_at, updated_at, secret
)
values
  (
    'aaaaaaaa-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'pgTAP owner factor', 'totp', 'verified', now(), now(),
    'JBSWY3DPEHPK3PXP'
  ),
  (
    'aaaaaaaa-3333-4333-8333-333333333333',
    '33333333-3333-4333-8333-333333333333',
    'pgTAP moderator factor', 'totp', 'verified', now(), now(),
    'JBSWY3DPEHPK3PXQ'
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}',
  true
);
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select extensions.ok(
  not public.has_sufficient_aal(),
  'AAL1 is insufficient after the owner verifies an MFA factor'
);
select extensions.is(
  (select count(*) from public.profiles
   where user_id = auth.uid()),
  0::bigint,
  'restrictive RLS denies direct AAL1 owner reads'
);
select extensions.ok(
  public.get_public_profile_v3('other_player'::extensions.citext) is null,
  'owner-private projection is denied to the direct AAL1 RPC caller'
);
select extensions.throws_ok(
  $$select public.request_account_deletion()$$,
  '42501', null,
  'security-definer account deletion rejects an enrolled AAL1 session'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}',
  true
);
select extensions.ok(
  public.has_sufficient_aal(),
  'AAL2 satisfies the opted-in owner database boundary'
);
select extensions.is(
  (select count(*) from public.profiles
   where user_id = auth.uid()),
  1::bigint,
  'restrictive RLS permits the AAL2 owner read'
);
select extensions.ok(
  public.get_public_profile_v3('other_player'::extensions.citext) is not null,
  'AAL2 owner can read the private owner projection'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal1"}',
  true
);
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select extensions.ok(
  not public.is_moderator(),
  'moderator privileges are denied at AAL1 after MFA enrollment'
);
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal2"}',
  true
);
select extensions.ok(
  public.is_moderator(),
  'moderator privileges return after the session reaches AAL2'
);

select * from extensions.finish();
rollback;
