begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(25);

select extensions.has_table(
  'public', 'profile_social_artifacts',
  'social artifact metadata exists'
);
select extensions.has_table(
  'public', 'profile_social_artifact_jobs',
  'social artifact job queue exists'
);
select extensions.is(
  (select public from storage.buckets where id = 'profile-social-cards'),
  false,
  'social card storage is private'
);
select extensions.is(
  (select file_size_limit from storage.buckets where id = 'profile-social-cards'),
  5242880::bigint,
  'social card storage enforces the five MiB limit'
);

insert into auth.users (
  id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, email_confirmed_at
)
values (
  '77777777-7777-4777-8777-777777777777',
  'social-artifact@example.test',
  'authenticated', 'authenticated', '{"provider":"email"}',
  '{"display_name":"Social Owner","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',
  now(), now(), now()
);

update public.profiles
set username = 'social_owner',
    display_name = 'Social Owner',
    profile_visibility = 'public',
    account_status = 'active'
where user_id = '77777777-7777-4777-8777-777777777777';

delete from public.profile_social_artifact_jobs
where user_id = '77777777-7777-4777-8777-777777777777';

set local role anon;
select extensions.throws_ok(
  $$select * from public.profile_social_artifacts$$,
  '42501', null,
  'anonymous visitors cannot read private artifact metadata'
);
select extensions.throws_ok(
  $$select public.queue_profile_social_artifact(
      '77777777-7777-4777-8777-777777777777', 'anon_request'
    )$$,
  '42501', null,
  'anonymous visitors cannot enqueue artifact work'
);
select extensions.throws_ok(
  $$select public.ensure_profile_social_artifact_job(
      '77777777-7777-4777-8777-777777777777', 'delivery_miss'
    )$$,
  '42501', null,
  'anonymous visitors cannot ensure artifact work'
);
select extensions.throws_ok(
  $$select public.get_profile_social_projection(
      '77777777-7777-4777-8777-777777777777'
    )$$,
  '42501', null,
  'anonymous visitors cannot call the background projection RPC'
);

reset role;
set local role authenticated;
select extensions.throws_ok(
  $$select * from public.profile_social_artifact_jobs$$,
  '42501', null,
  'members cannot inspect the background queue'
);

reset role;
set local role service_role;
select extensions.is(
  public.queue_profile_social_artifact(
    '77777777-7777-4777-8777-777777777777', 'test_request'
  ),
  1::bigint,
  'service role can create the initial generation'
);
select extensions.is(
  public.ensure_profile_social_artifact_job(
    '77777777-7777-4777-8777-777777777777', 'delivery_miss'
  ),
  1::bigint,
  'delivery repair reuses an existing pending generation'
);

reset role;
insert into public.profile_social_artifacts (
  user_id, username, projection_hash, object_path
)
values (
  '77777777-7777-4777-8777-777777777777',
  'social_owner', repeat('a', 64),
  '77777777-7777-4777-8777-777777777777/' || repeat('a', 64) || '.png'
);

update public.profiles
set bio = 'Projection changed'
where user_id = '77777777-7777-4777-8777-777777777777';

select extensions.is(
  (select generation from public.profile_social_artifact_jobs
   where user_id = '77777777-7777-4777-8777-777777777777'),
  2::bigint,
  'projection changes advance the generation'
);
select extensions.ok(
  (select invalidated_at is not null from public.profile_social_artifacts
   where user_id = '77777777-7777-4777-8777-777777777777'),
  'projection changes invalidate the old artifact immediately'
);

set local role service_role;
select extensions.is(
  public.ensure_profile_social_artifact_job(
    '77777777-7777-4777-8777-777777777777', 'delivery_miss'
  ),
  2::bigint,
  'repeated delivery repair does not advance a pending generation'
);

select extensions.is(
  (select locked_by from public.claim_profile_social_artifact_job(
    '77777777-7777-4777-8777-777777777777', 'artifact-worker'
  )),
  'artifact-worker',
  'the requested user job is leased to one worker'
);
select extensions.is(
  public.ensure_profile_social_artifact_job(
    '77777777-7777-4777-8777-777777777777', 'delivery_miss'
  ),
  2::bigint,
  'delivery polling does not advance a running generation'
);
select extensions.is(
  (select locked_by from public.profile_social_artifact_jobs
   where user_id = '77777777-7777-4777-8777-777777777777'),
  'artifact-worker',
  'delivery polling preserves the running worker lease'
);
select extensions.is(
  public.publish_profile_social_artifact(
    '77777777-7777-4777-8777-777777777777', 1, 'social_owner',
    repeat('b', 64),
    '77777777-7777-4777-8777-777777777777/' || repeat('b', 64) || '.png',
    'artifact-worker'
  ),
  false,
  'a stale generation cannot publish'
);
select extensions.is(
  public.publish_profile_social_artifact(
    '77777777-7777-4777-8777-777777777777', 2, 'social_owner',
    repeat('b', 64),
    '77777777-7777-4777-8777-777777777777/' || repeat('b', 64) || '.png',
    'artifact-worker'
  ),
  true,
  'the matching leased generation can publish'
);

reset role;
select extensions.is(
  (select projection_hash from public.profile_social_artifacts
   where user_id = '77777777-7777-4777-8777-777777777777'),
  repeat('b', 64),
  'publishing atomically replaces artifact metadata'
);
select extensions.is(
  (select count(*) from public.profile_social_artifact_jobs
   where user_id = '77777777-7777-4777-8777-777777777777'),
  0::bigint,
  'publishing removes the completed job'
);

set local role service_role;
select extensions.ok(
  public.get_profile_social_projection(
    '77777777-7777-4777-8777-777777777777'
  ) is not null,
  'background generation receives only the current public projection'
);

reset role;
update public.profiles
set profile_visibility = 'private'
where user_id = '77777777-7777-4777-8777-777777777777';

set local role service_role;
select extensions.ok(
  public.get_profile_social_projection(
    '77777777-7777-4777-8777-777777777777'
  ) is null,
  'private profiles have no background projection'
);

reset role;
delete from auth.users
where id = '77777777-7777-4777-8777-777777777777';

select extensions.is(
  (select count(*) from public.profiles
   where user_id = '77777777-7777-4777-8777-777777777777'),
  0::bigint,
  'account deletion is not blocked by the projection trigger'
);
select extensions.is(
  (select count(*) from public.profile_social_artifact_jobs
   where user_id = '77777777-7777-4777-8777-777777777777'),
  0::bigint,
  'account deletion cascades queued artifact metadata'
);

select * from extensions.finish();
rollback;
