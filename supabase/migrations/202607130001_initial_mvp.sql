-- MeepleMate MVP schema
-- Source of truth: docs/DATA_MODEL.md and docs/ARCHITECTURE.md
-- All user-owned data is private by default and protected by RLS.

begin;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username extensions.citext not null unique,
  display_name text not null,
  bio text not null default '',
  avatar_path text,
  locale text not null default 'th' check (locale in ('th', 'en')),
  time_zone text not null default 'Asia/Bangkok',
  experience_level text not null default 'beginner'
    check (experience_level in ('beginner', 'intermediate', 'experienced')),
  broad_area text,
  contact_links jsonb not null default '{}'::jsonb
    check (jsonb_typeof(contact_links) = 'object'),
  open_to_invites boolean not null default false,
  profile_visibility text not null default 'private'
    check (profile_visibility in ('private', 'unlisted', 'public')),
  account_status text not null default 'active'
    check (account_status in ('active', 'deleting', 'suspended')),
  onboarding_step smallint not null default 0 check (onboarding_step between 0 and 4),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_username_format check (username::text ~ '^[a-z0-9][a-z0-9_-]{2,29}$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 80),
  constraint profiles_bio_length check (char_length(bio) <= 300),
  constraint profiles_area_length check (broad_area is null or char_length(broad_area) <= 80)
);

create table public.reserved_usernames (
  username extensions.citext primary key,
  reason text not null default 'reserved',
  created_at timestamptz not null default timezone('utc', now())
);

insert into public.reserved_usernames (username, reason)
values
  ('admin', 'system role'),
  ('administrator', 'system role'),
  ('moderator', 'system role'),
  ('support', 'support identity'),
  ('security', 'support identity'),
  ('privacy', 'support identity'),
  ('meeplemate', 'product identity')
on conflict do nothing;

create table public.profile_privacy_settings (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  area_visibility text not null default 'private'
    check (area_visibility in ('private', 'members', 'public')),
  contact_visibility text not null default 'private'
    check (contact_visibility in ('private', 'members', 'public')),
  interests_visibility text not null default 'public'
    check (interests_visibility in ('private', 'members', 'public')),
  recent_plays_visibility text not null default 'private'
    check (recent_plays_visibility in ('private', 'members', 'public')),
  library_visibility text not null default 'public'
    check (library_visibility in ('private', 'members', 'public')),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.user_preferences (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  min_players smallint not null default 2 check (min_players between 1 and 99),
  max_players smallint not null default 4 check (max_players between 1 and 99),
  min_duration_minutes smallint not null default 30 check (min_duration_minutes between 1 and 1440),
  max_duration_minutes smallint not null default 60 check (max_duration_minutes between 1 and 1440),
  min_complexity numeric(3, 2) not null default 1.50 check (min_complexity between 0 and 5),
  max_complexity numeric(3, 2) not null default 3.00 check (max_complexity between 0 and 5),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint preferences_player_range check (min_players <= max_players),
  constraint preferences_duration_range check (min_duration_minutes <= max_duration_minutes),
  constraint preferences_complexity_range check (min_complexity <= max_complexity)
);

create table public.account_state_versions (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.games (
  id uuid primary key default extensions.gen_random_uuid(),
  bgg_id integer not null unique check (bgg_id > 0),
  game_type text not null default 'boardgame'
    check (game_type in ('boardgame', 'boardgameexpansion')),
  primary_name text not null,
  year_published smallint,
  description text,
  thumbnail_url text,
  image_url text,
  min_players smallint,
  max_players smallint,
  min_playtime_minutes smallint,
  max_playtime_minutes smallint,
  min_age smallint,
  bgg_rating numeric(4, 2),
  bayes_rating numeric(4, 2),
  complexity_weight numeric(3, 2),
  source_fetched_at timestamptz not null,
  fresh_until timestamptz not null,
  stale_until timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint games_name_length check (char_length(primary_name) between 1 and 500),
  constraint games_player_range check (
    min_players is null or max_players is null or min_players <= max_players
  ),
  constraint games_playtime_range check (
    min_playtime_minutes is null or max_playtime_minutes is null or min_playtime_minutes <= max_playtime_minutes
  ),
  constraint games_freshness_range check (source_fetched_at <= fresh_until and fresh_until <= stale_until)
);

create table public.game_names (
  id bigint generated by default as identity primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  name_type text not null default 'alternate' check (name_type in ('primary', 'alternate')),
  language_code text,
  unique (game_id, name, name_type)
);

create table public.taxonomies (
  id uuid primary key default extensions.gen_random_uuid(),
  bgg_id integer not null check (bgg_id > 0),
  taxonomy_type text not null check (taxonomy_type in ('category', 'mechanic')),
  name text not null,
  unique (taxonomy_type, bgg_id)
);

create table public.game_taxonomies (
  game_id uuid not null references public.games(id) on delete cascade,
  taxonomy_id uuid not null references public.taxonomies(id) on delete restrict,
  primary key (game_id, taxonomy_id)
);

create table public.user_taxonomy_preferences (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  taxonomy_id uuid not null references public.taxonomies(id) on delete restrict,
  preference text not null default 'like' check (preference in ('like', 'avoid')),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, taxonomy_id)
);

create table public.bgg_search_cache (
  query_key text primary key,
  normalized_query text not null,
  response_payload jsonb not null check (jsonb_typeof(response_payload) = 'object'),
  source_fetched_at timestamptz not null,
  fresh_until timestamptz not null,
  stale_until timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint search_cache_key_length check (char_length(query_key) between 1 and 240),
  constraint search_cache_freshness_range check (source_fetched_at <= fresh_until and fresh_until <= stale_until)
);

create table public.bgg_hot_cache (
  game_type text primary key check (game_type in ('boardgame', 'boardgameexpansion')),
  response_payload jsonb not null check (jsonb_typeof(response_payload) = 'object'),
  source_fetched_at timestamptz not null,
  fresh_until timestamptz not null,
  stale_until timestamptz not null,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint hot_cache_freshness_range check (source_fetched_at <= fresh_until and fresh_until <= stale_until)
);

create table public.bgg_sync_jobs (
  id uuid primary key default extensions.gen_random_uuid(),
  job_type text not null check (job_type in ('game_detail', 'search', 'hot')),
  external_key text not null,
  game_id uuid references public.games(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'succeeded', 'retryable', 'failed')),
  attempts smallint not null default 0 check (attempts between 0 and 10),
  max_attempts smallint not null default 5 check (max_attempts between 1 and 10),
  next_run_at timestamptz not null default timezone('utc', now()),
  locked_at timestamptz,
  locked_by text,
  last_error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.user_games (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  game_id uuid not null references public.games(id) on delete restrict,
  personal_rating numeric(3, 1) check (personal_rating between 1 and 10),
  private_note text check (private_note is null or char_length(private_note) <= 2000),
  pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, game_id)
);

create table public.user_game_statuses (
  user_id uuid not null,
  game_id uuid not null,
  status text not null
    check (status in ('played', 'favorite', 'interested', 'owned', 'want_to_buy', 'learning', 'disliked')),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, game_id, status),
  foreign key (user_id, game_id)
    references public.user_games(user_id, game_id) on delete cascade
);

create table public.play_sessions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  game_id uuid not null references public.games(id) on delete restrict,
  played_on date not null,
  started_at timestamptz,
  duration_minutes integer check (duration_minutes between 1 and 1440),
  player_count smallint check (player_count between 1 and 99),
  result_summary text check (result_summary is null or char_length(result_summary) <= 500),
  broad_location text check (broad_location is null or char_length(broad_location) <= 120),
  private_note text check (private_note is null or char_length(private_note) <= 2000),
  visibility text not null default 'private'
    check (visibility in ('private', 'members', 'public')),
  idempotency_key uuid not null default extensions.gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, idempotency_key)
);

create table public.play_participants (
  id uuid primary key default extensions.gen_random_uuid(),
  play_session_id uuid not null references public.play_sessions(id) on delete cascade,
  profile_id uuid references public.profiles(user_id) on delete set null,
  guest_name text,
  result text check (result is null or char_length(result) <= 300),
  is_winner boolean,
  seat_order smallint,
  created_at timestamptz not null default timezone('utc', now()),
  constraint participant_identity check (
    (profile_id is not null and guest_name is null)
    or (profile_id is null and guest_name is not null and char_length(guest_name) between 1 and 80)
  )
);

create table public.recommendation_runs (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  algorithm_version text not null,
  context jsonb not null default '{}'::jsonb check (jsonb_typeof(context) = 'object'),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.recommendation_items (
  id uuid primary key default extensions.gen_random_uuid(),
  run_id uuid not null references public.recommendation_runs(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete restrict,
  rank smallint not null check (rank > 0),
  score numeric(8, 4) not null,
  score_components jsonb not null check (jsonb_typeof(score_components) = 'object'),
  reason_codes text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  unique (run_id, rank),
  unique (run_id, game_id)
);

create table public.recommendation_feedback (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  recommendation_item_id uuid not null references public.recommendation_items(id) on delete cascade,
  feedback text not null check (feedback in ('not_interested', 'save_for_later', 'undo_not_interested')),
  reason_code text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.user_hidden_recommendations (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, game_id)
);

create table public.user_roles (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  role text not null check (role in ('moderator', 'admin')),
  granted_at timestamptz not null default timezone('utc', now()),
  granted_by uuid references public.profiles(user_id) on delete set null,
  primary key (user_id, role)
);

create table public.profile_blocks (
  blocker_user_id uuid not null references public.profiles(user_id) on delete cascade,
  blocked_user_id uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (blocker_user_id, blocked_user_id),
  constraint cannot_block_self check (blocker_user_id <> blocked_user_id)
);

create table public.profile_reports (
  id uuid primary key default extensions.gen_random_uuid(),
  public_reference text not null unique
    check (public_reference ~ '^MM-[0-9]{8}-[A-Z0-9]{5}$'),
  reporter_user_id uuid references public.profiles(user_id) on delete set null,
  reported_user_id uuid references public.profiles(user_id) on delete set null,
  reason text not null
    check (reason in ('harassment', 'explicit', 'impersonation', 'personal_info', 'spam', 'copyright', 'other')),
  details text check (details is null or char_length(details) <= 2000),
  content_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(content_snapshot) = 'object'),
  status text not null default 'open' check (status in ('open', 'resolved', 'escalated')),
  resolution text,
  created_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(user_id) on delete set null
);

create table public.audit_events (
  id bigint generated by default as identity primary key,
  actor_user_id uuid references public.profiles(user_id) on delete set null,
  subject_user_id uuid references public.profiles(user_id) on delete set null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  request_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  constraint audit_event_type_length check (char_length(event_type) between 3 and 100)
);

create table public.data_export_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'processing', 'ready', 'expired', 'failed')),
  requested_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  expires_at timestamptz
);

create table public.account_deletion_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'processing', 'completed', 'cancelled')),
  requested_at timestamptz not null default timezone('utc', now()),
  purge_after timestamptz not null default timezone('utc', now()) + interval '30 days',
  completed_at timestamptz
);

create table public.product_events (
  id bigint generated by default as identity primary key,
  user_id uuid references public.profiles(user_id) on delete cascade,
  anonymous_id uuid,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb check (jsonb_typeof(properties) = 'object'),
  occurred_at timestamptz not null default timezone('utc', now()),
  constraint event_identity check (user_id is not null or anonymous_id is not null),
  constraint event_name_allowlist check (
    event_name in (
      'onboarding_completed', 'search_completed', 'game_detail_viewed',
      'library_status_changed', 'play_logged', 'recommendation_impression',
      'recommendation_feedback', 'profile_shared'
    )
  )
);

create table public.api_rate_limits (
  bucket text not null check (char_length(bucket) between 3 and 80),
  key_hash text not null check (char_length(key_hash) = 64),
  window_start timestamptz not null,
  request_count integer not null default 1 check (request_count > 0),
  expires_at timestamptz not null,
  primary key (bucket, key_hash, window_start)
);

-- Updated-at triggers.
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger privacy_set_updated_at before update on public.profile_privacy_settings
for each row execute function public.set_updated_at();
create trigger preferences_set_updated_at before update on public.user_preferences
for each row execute function public.set_updated_at();
create trigger games_set_updated_at before update on public.games
for each row execute function public.set_updated_at();
create trigger search_cache_set_updated_at before update on public.bgg_search_cache
for each row execute function public.set_updated_at();
create trigger hot_cache_set_updated_at before update on public.bgg_hot_cache
for each row execute function public.set_updated_at();
create trigger jobs_set_updated_at before update on public.bgg_sync_jobs
for each row execute function public.set_updated_at();
create trigger user_games_set_updated_at before update on public.user_games
for each row execute function public.set_updated_at();
create trigger plays_set_updated_at before update on public.play_sessions
for each row execute function public.set_updated_at();

-- Provision only private, minimal rows when Auth creates an identity.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_username text;
begin
  generated_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 12);

  insert into public.profiles (user_id, username, display_name)
  values (
    new.id,
    generated_username,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''), 'Player')
  );

  insert into public.profile_privacy_settings (user_id) values (new.id);
  insert into public.user_preferences (user_id) values (new.id);
  insert into public.account_state_versions (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Avoid reserved names at the database boundary, including concurrent writes.
create or replace function public.reject_reserved_username()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.reserved_usernames r where r.username = new.username
  ) then
    raise exception using errcode = '23514', message = 'username is reserved';
  end if;
  return new;
end;
$$;

create trigger profiles_reject_reserved_username
before insert or update of username on public.profiles
for each row execute function public.reject_reserved_username();

-- Moderator checks are centralized and never expose the roles table directly.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid() and account_status = 'active'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles roles
    join public.profiles profile on profile.user_id = roles.user_id
    where roles.user_id = auth.uid()
      and roles.role in ('moderator', 'admin')
      and profile.account_status = 'active'
  );
$$;

-- Public projection is a field allowlist. It never returns email, contact links,
-- notes, ratings, results, participant names, moderation state, or raw rows.
create or replace function public.get_public_profile(p_username extensions.citext)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.profiles%rowtype;
  privacy public.profile_privacy_settings%rowtype;
  viewer_is_owner boolean;
  viewer_is_member boolean;
  result jsonb;
begin
  select * into p
  from public.profiles
  where username = p_username and account_status = 'active';

  if p.user_id is null then
    return null;
  end if;

  viewer_is_owner := auth.uid() = p.user_id;
  viewer_is_member := auth.uid() is not null and public.is_active_user();

  if p.profile_visibility = 'private' and not viewer_is_owner then
    return null;
  end if;

  if auth.uid() is not null and exists (
    select 1 from public.profile_blocks b
    where (b.blocker_user_id = auth.uid() and b.blocked_user_id = p.user_id)
       or (b.blocker_user_id = p.user_id and b.blocked_user_id = auth.uid())
  ) then
    return null;
  end if;

  select * into privacy
  from public.profile_privacy_settings
  where user_id = p.user_id;

  result := jsonb_build_object(
    'username', p.username::text,
    'displayName', p.display_name,
    'bio', p.bio,
    'avatarPath', p.avatar_path,
    'visibility', p.profile_visibility,
    'openToInvites', p.open_to_invites,
    'area', case
      when viewer_is_owner
        or privacy.area_visibility = 'public'
        or (privacy.area_visibility = 'members' and viewer_is_member)
      then p.broad_area else null end,
    'preferences', (
      select jsonb_build_object(
        'minPlayers', up.min_players,
        'maxPlayers', up.max_players,
        'minDurationMinutes', up.min_duration_minutes,
        'maxDurationMinutes', up.max_duration_minutes,
        'minComplexity', up.min_complexity,
        'maxComplexity', up.max_complexity,
        'favoriteMechanics', coalesce((
          select jsonb_agg(t.name order by t.name)
          from public.user_taxonomy_preferences preference
          join public.taxonomies t on t.id = preference.taxonomy_id
          where preference.user_id = p.user_id
            and preference.preference = 'like'
            and t.taxonomy_type = 'mechanic'
        ), '[]'::jsonb),
        'favoriteCategories', coalesce((
          select jsonb_agg(t.name order by t.name)
          from public.user_taxonomy_preferences preference
          join public.taxonomies t on t.id = preference.taxonomy_id
          where preference.user_id = p.user_id
            and preference.preference = 'like'
            and t.taxonomy_type = 'category'
        ), '[]'::jsonb)
      )
      from public.user_preferences up
      where up.user_id = p.user_id
        and (viewer_is_owner or privacy.interests_visibility = 'public'
          or (privacy.interests_visibility = 'members' and viewer_is_member))
    ),
    'games', case
      when viewer_is_owner or privacy.library_visibility = 'public'
        or (privacy.library_visibility = 'members' and viewer_is_member)
      then coalesce((
        select jsonb_agg(item order by (item ->> 'pinned')::boolean desc, item ->> 'name')
        from (
          select jsonb_build_object(
            'bggId', g.bgg_id,
            'name', g.primary_name,
            'yearPublished', g.year_published,
            'thumbnailUrl', g.thumbnail_url,
            'pinned', ug.pinned,
            'statuses', coalesce((
              select jsonb_agg(ugs.status order by ugs.status)
              from public.user_game_statuses ugs
              where ugs.user_id = ug.user_id and ugs.game_id = ug.game_id
                and ugs.status in ('favorite', 'interested', 'owned', 'played')
            ), '[]'::jsonb)
          ) as item
          from public.user_games ug
          join public.games g on g.id = ug.game_id
          where ug.user_id = p.user_id
            and (
              ug.pinned or exists (
                select 1 from public.user_game_statuses s
                where s.user_id = ug.user_id and s.game_id = ug.game_id
                  and s.status in ('favorite', 'interested')
              )
            )
          order by ug.pinned desc, g.primary_name
          limit 12
        ) public_games
      ), '[]'::jsonb)
      else '[]'::jsonb end,
    'recentPlays', case
      when viewer_is_owner or privacy.recent_plays_visibility = 'public'
        or (privacy.recent_plays_visibility = 'members' and viewer_is_member)
      then coalesce((
        select jsonb_agg(item order by item ->> 'playedOn' desc)
        from (
          select jsonb_build_object(
            'id', ps.id,
            'bggId', g.bgg_id,
            'gameName', g.primary_name,
            'playedOn', ps.played_on
          ) as item
          from public.play_sessions ps
          join public.games g on g.id = ps.game_id
          where ps.user_id = p.user_id
            and (
              viewer_is_owner
              or ps.visibility = 'public'
              or (ps.visibility = 'members' and viewer_is_member)
            )
          order by ps.played_on desc, ps.created_at desc
          limit 6
        ) public_plays
      ), '[]'::jsonb)
      else '[]'::jsonb end
  );

  return jsonb_strip_nulls(result);
end;
$$;

create or replace function public.resolve_profile_report(
  p_report_id uuid,
  p_status text,
  p_resolution text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_report public.profile_reports%rowtype;
begin
  if not public.is_moderator() then
    raise exception using errcode = '42501', message = 'moderator role required';
  end if;
  if p_status not in ('resolved', 'escalated') then
    raise exception using errcode = '22023', message = 'invalid report status';
  end if;
  if p_resolution is not null and char_length(p_resolution) > 2000 then
    raise exception using errcode = '22001', message = 'resolution is too long';
  end if;

  update public.profile_reports
  set status = p_status,
      resolution = nullif(trim(p_resolution), ''),
      resolved_at = case when p_status = 'resolved' then timezone('utc', now()) else null end,
      resolved_by = auth.uid()
  where id = p_report_id and status = 'open'
  returning * into updated_report;

  if updated_report.id is null then
    raise exception using errcode = 'P0002', message = 'open report not found';
  end if;

  if p_status = 'escalated' and updated_report.reported_user_id is not null then
    update public.profiles
    set profile_visibility = 'private'
    where user_id = updated_report.reported_user_id;
  end if;

  insert into public.audit_events (
    actor_user_id, subject_user_id, event_type, metadata
  ) values (
    auth.uid(),
    updated_report.reported_user_id,
    'moderation.report.' || p_status,
    jsonb_build_object('reportId', updated_report.id)
  );

  return jsonb_build_object(
    'id', updated_report.id,
    'status', updated_report.status,
    'resolvedAt', updated_report.resolved_at
  );
end;
$$;

create or replace function public.consume_api_rate_limit(
  p_bucket text,
  p_key_hash text,
  p_window_start timestamptz,
  p_expires_at timestamptz,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_count integer;
begin
  if char_length(p_bucket) not between 3 and 80
    or p_key_hash !~ '^[a-f0-9]{64}$'
    or p_limit not between 1 and 1000
    or p_expires_at <= p_window_start then
    raise exception using errcode = '22023', message = 'invalid rate limit input';
  end if;

  insert into public.api_rate_limits (
    bucket, key_hash, window_start, request_count, expires_at
  ) values (
    p_bucket, p_key_hash, p_window_start, 1, p_expires_at
  )
  on conflict (bucket, key_hash, window_start)
  do update set
    request_count = public.api_rate_limits.request_count + 1,
    expires_at = greatest(public.api_rate_limits.expires_at, excluded.expires_at)
  returning request_count into next_count;

  return next_count <= p_limit;
end;
$$;

create or replace function public.claim_account_state_revision(
  p_user_id uuid,
  p_expected_revision bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_revision bigint;
begin
  update public.account_state_versions
  set revision = revision + 1,
      updated_at = timezone('utc', now())
  where user_id = p_user_id and revision = p_expected_revision
  returning revision into next_revision;
  return next_revision;
end;
$$;

create or replace function public.claim_bgg_sync_jobs(
  p_worker_id text,
  p_limit integer default 10
)
returns setof public.bgg_sync_jobs
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_worker_id is null or char_length(p_worker_id) not between 3 and 100 then
    raise exception 'invalid worker id';
  end if;

  update public.bgg_sync_jobs
  set status = case when attempts < max_attempts then 'retryable' else 'failed' end,
      locked_at = null,
      locked_by = null,
      next_run_at = timezone('utc', now()),
      last_error_code = 'worker_lease_expired'
  where status = 'running'
    and locked_at < timezone('utc', now()) - interval '15 minutes';

  return query
  with claimable as (
    select id
    from public.bgg_sync_jobs
    where status in ('pending', 'retryable')
      and next_run_at <= timezone('utc', now())
      and attempts < max_attempts
    order by next_run_at, created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 10), 50))
  )
  update public.bgg_sync_jobs jobs
  set status = 'running',
      attempts = jobs.attempts + 1,
      locked_at = timezone('utc', now()),
      locked_by = p_worker_id,
      updated_at = timezone('utc', now())
  from claimable
  where jobs.id = claimable.id
  returning jobs.*;
end;
$$;

create or replace view public.user_game_stats
with (security_invoker = true)
as
select
  ps.user_id,
  ps.game_id,
  count(*)::bigint as play_count,
  sum(ps.duration_minutes)::bigint as total_duration_minutes,
  max(ps.played_on) as last_played_on
from public.play_sessions ps
group by ps.user_id, ps.game_id;

-- Indexes match owner filters, recent timelines, catalog lookups, and worker claims.
create index profiles_visibility_idx on public.profiles (profile_visibility, username)
  where account_status = 'active';
create index games_name_idx on public.games (lower(primary_name));
create index game_names_name_idx on public.game_names (lower(name));
create index game_taxonomies_taxonomy_idx on public.game_taxonomies (taxonomy_id, game_id);
create index user_taxonomy_preferences_user_idx on public.user_taxonomy_preferences (user_id, preference);
create index bgg_search_cache_expiry_idx on public.bgg_search_cache (fresh_until, stale_until);
create index bgg_sync_jobs_claim_idx on public.bgg_sync_jobs (next_run_at, created_at)
  where status in ('pending', 'retryable');
create unique index bgg_sync_jobs_one_active_idx
  on public.bgg_sync_jobs (job_type, external_key)
  where status in ('pending', 'running', 'retryable');
create index user_games_recent_idx on public.user_games (user_id, created_at desc);
create index user_games_pinned_idx on public.user_games (user_id, pinned desc)
  where pinned = true;
create index user_game_statuses_status_idx on public.user_game_statuses (user_id, status, created_at desc);
create index play_sessions_recent_idx on public.play_sessions (user_id, played_on desc, created_at desc);
create index play_sessions_game_idx on public.play_sessions (user_id, game_id, played_on desc);
create index play_participants_session_idx on public.play_participants (play_session_id);
create index recommendation_runs_user_idx on public.recommendation_runs (user_id, created_at desc);
create index recommendation_feedback_user_idx on public.recommendation_feedback (user_id, created_at desc);
create index hidden_recommendations_user_idx on public.user_hidden_recommendations (user_id, created_at desc);
create index profile_reports_queue_idx on public.profile_reports (status, created_at);
create index profile_reports_reporter_idx on public.profile_reports (reporter_user_id, created_at desc);
create index profile_reports_subject_idx on public.profile_reports (reported_user_id, created_at desc);
create index audit_events_subject_idx on public.audit_events (subject_user_id, created_at desc);
create index product_events_name_time_idx on public.product_events (event_name, occurred_at desc);
create index product_events_user_idx on public.product_events (user_id, occurred_at desc);
create index api_rate_limits_expiry_idx on public.api_rate_limits (expires_at);
create unique index account_deletion_one_active_idx
  on public.account_deletion_requests (user_id)
  where status in ('requested', 'processing');

-- Row Level Security.
alter table public.profiles enable row level security;
alter table public.reserved_usernames enable row level security;
alter table public.profile_privacy_settings enable row level security;
alter table public.user_preferences enable row level security;
alter table public.account_state_versions enable row level security;
alter table public.games enable row level security;
alter table public.game_names enable row level security;
alter table public.taxonomies enable row level security;
alter table public.game_taxonomies enable row level security;
alter table public.user_taxonomy_preferences enable row level security;
alter table public.bgg_search_cache enable row level security;
alter table public.bgg_hot_cache enable row level security;
alter table public.bgg_sync_jobs enable row level security;
alter table public.user_games enable row level security;
alter table public.user_game_statuses enable row level security;
alter table public.play_sessions enable row level security;
alter table public.play_participants enable row level security;
alter table public.recommendation_runs enable row level security;
alter table public.recommendation_items enable row level security;
alter table public.recommendation_feedback enable row level security;
alter table public.user_hidden_recommendations enable row level security;
alter table public.user_roles enable row level security;
alter table public.profile_blocks enable row level security;
alter table public.profile_reports enable row level security;
alter table public.audit_events enable row level security;
alter table public.data_export_requests enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.product_events enable row level security;
alter table public.api_rate_limits enable row level security;

create policy profiles_owner_select on public.profiles
for select to authenticated using (
  (select auth.uid()) = user_id and (select public.is_active_user())
);
create policy profiles_owner_update on public.profiles
for update to authenticated using (
  (select auth.uid()) = user_id and (select public.is_active_user())
)
with check ((select auth.uid()) = user_id and (select public.is_active_user()));

create policy privacy_owner_all on public.profile_privacy_settings
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy preferences_owner_all on public.user_preferences
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy taxonomy_preferences_owner_all on public.user_taxonomy_preferences
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));

create policy user_games_owner_all on public.user_games
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy user_game_statuses_owner_all on public.user_game_statuses
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy play_sessions_owner_all on public.play_sessions
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy play_participants_owner_all on public.play_participants
for all to authenticated
using (exists (
  select 1 from public.play_sessions ps
  where ps.id = play_session_id and ps.user_id = (select auth.uid())
) and (select public.is_active_user()))
with check (exists (
  select 1 from public.play_sessions ps
  where ps.id = play_session_id and ps.user_id = (select auth.uid())
) and (select public.is_active_user()));

create policy recommendation_runs_owner_select on public.recommendation_runs
for select to authenticated using (
  (select auth.uid()) = user_id and (select public.is_active_user())
);
create policy recommendation_items_owner_select on public.recommendation_items
for select to authenticated using (exists (
  select 1 from public.recommendation_runs rr
  where rr.id = run_id and rr.user_id = (select auth.uid())
) and (select public.is_active_user()));
create policy recommendation_feedback_owner_all on public.recommendation_feedback
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check (
  (select auth.uid()) = user_id
  and (select public.is_active_user())
  and exists (
    select 1
    from public.recommendation_items ri
    join public.recommendation_runs rr on rr.id = ri.run_id
    where ri.id = recommendation_item_id and rr.user_id = (select auth.uid())
  )
);
create policy hidden_recommendations_owner_all on public.user_hidden_recommendations
for all to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()))
with check ((select auth.uid()) = user_id and (select public.is_active_user()));

create policy blocks_owner_all on public.profile_blocks
for all to authenticated using ((select auth.uid()) = blocker_user_id and (select public.is_active_user()))
with check ((select auth.uid()) = blocker_user_id and (select public.is_active_user()));
create policy reports_moderator_select on public.profile_reports
for select to authenticated using ((select public.is_moderator()));
create policy reports_moderator_update on public.profile_reports
for update to authenticated using ((select public.is_moderator()))
with check ((select public.is_moderator()));
create policy audit_moderator_select on public.audit_events
for select to authenticated using ((select public.is_moderator()));

create policy export_owner_select_insert on public.data_export_requests
for select to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy export_owner_insert on public.data_export_requests
for insert to authenticated with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy deletion_owner_select_insert on public.account_deletion_requests
for select to authenticated using ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy deletion_owner_insert on public.account_deletion_requests
for insert to authenticated with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy product_events_owner_insert on public.product_events
for insert to authenticated with check ((select auth.uid()) = user_id and (select public.is_active_user()));

-- Explicit privileges: the client gets only owner tables and safe RPCs.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (
  username, display_name, bio, avatar_path, locale, time_zone,
  experience_level, broad_area, contact_links, open_to_invites,
  profile_visibility
) on public.profiles to authenticated;
grant select, insert, update, delete on public.profile_privacy_settings to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.user_taxonomy_preferences to authenticated;
grant select, insert, update, delete on public.user_games to authenticated;
grant select, insert, update, delete on public.user_game_statuses to authenticated;
grant select, insert, update, delete on public.play_sessions to authenticated;
grant select, insert, update, delete on public.play_participants to authenticated;
grant select on public.recommendation_runs, public.recommendation_items to authenticated;
grant select, insert, update, delete on public.recommendation_feedback to authenticated;
grant select, insert, delete on public.user_hidden_recommendations to authenticated;
grant select, insert, delete on public.profile_blocks to authenticated;
grant select on public.profile_reports, public.audit_events to authenticated;
grant select on public.data_export_requests, public.account_deletion_requests to authenticated;
grant insert (user_id) on public.data_export_requests, public.account_deletion_requests to authenticated;
grant insert (user_id, anonymous_id, event_name, properties) on public.product_events to authenticated;
grant usage, select on sequence public.product_events_id_seq to authenticated;
grant select on public.user_game_stats to authenticated;

-- PostgREST's service role bypasses RLS but still needs SQL privileges. Keep
-- these grants explicit because new Supabase projects no longer auto-expose
-- newly-created public tables.
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on function public.get_public_profile(extensions.citext) from public;
grant execute on function public.get_public_profile(extensions.citext) to anon, authenticated;
revoke all on function public.is_moderator() from public;
grant execute on function public.is_moderator() to authenticated;
revoke all on function public.is_active_user() from public;
grant execute on function public.is_active_user() to authenticated;
revoke all on function public.resolve_profile_report(uuid, text, text) from public;
grant execute on function public.resolve_profile_report(uuid, text, text) to authenticated;
revoke all on function public.consume_api_rate_limit(text, text, timestamptz, timestamptz, integer) from public;
grant execute on function public.consume_api_rate_limit(text, text, timestamptz, timestamptz, integer) to service_role;
revoke all on function public.claim_account_state_revision(uuid, bigint) from public;
grant execute on function public.claim_account_state_revision(uuid, bigint) to service_role;
revoke all on function public.claim_bgg_sync_jobs(text, integer) from public;
grant execute on function public.claim_bgg_sync_jobs(text, integer) to service_role;
revoke all on function public.handle_new_user() from public;
revoke all on function public.reject_reserved_username() from public;
revoke all on function public.set_updated_at() from public;

comment on function public.get_public_profile(extensions.citext) is
  'Safe public allowlist. Never returns email, contact links, private notes, ratings, results, or participant identities.';
comment on table public.games is
  'BGG-derived source data only. User-created state lives in user_games and play_sessions.';
comment on column public.user_games.private_note is
  'Private owner-only note. Must never appear in public projections, logs, or analytics.';
comment on column public.play_sessions.private_note is
  'Private owner-only note. Must never appear in public projections, logs, or analytics.';

commit;
