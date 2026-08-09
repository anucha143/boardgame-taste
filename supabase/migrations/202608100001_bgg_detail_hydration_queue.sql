-- Add demand-driven prioritization and safe deduplication to the existing
-- durable BGG refresh queue. The queue stores only BGG IDs and operational
-- metadata; it never stores user identifiers, queries, tokens, or raw XML.

alter table public.bgg_sync_jobs
  add column priority smallint not null default 0
    check (priority between 0 and 100),
  add column request_source text
    check (
      request_source is null
      or request_source in (
        'detail_open',
        'library',
        'discover_first_page',
        'hot',
        'maintenance'
      )
    ),
  add column last_requested_at timestamptz not null
    default timezone('utc', now());

drop index public.bgg_sync_jobs_claim_idx;
create index bgg_sync_jobs_claim_idx
  on public.bgg_sync_jobs (priority desc, next_run_at, created_at)
  where status in ('pending', 'retryable');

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
    order by priority desc, next_run_at, created_at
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

create or replace function public.enqueue_bgg_detail_hydration(
  p_bgg_ids bigint[],
  p_priority smallint,
  p_source text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  queued_count integer;
begin
  if p_bgg_ids is null or cardinality(p_bgg_ids) not between 1 and 12 then
    raise exception using errcode = '22023', message = '1 to 12 BGG IDs are required';
  end if;
  if p_priority is null or p_priority not between 0 and 100 then
    raise exception using errcode = '22023', message = 'invalid hydration priority';
  end if;
  if p_source is null or p_source not in (
    'detail_open',
    'library',
    'discover_first_page',
    'hot',
    'maintenance'
  ) then
    raise exception using errcode = '22023', message = 'invalid hydration source';
  end if;

  if exists (
    select 1
    from unnest(p_bgg_ids) as input(value)
    where value is null or value <= 0
  ) then
    raise exception using errcode = '22023', message = 'invalid BGG ID';
  end if;

  with requested as (
    select distinct value as bgg_id
    from unnest(p_bgg_ids) as input(value)
  ),
  eligible as (
    select requested.bgg_id
    from requested
    join public.bgg_catalog_items item
      on item.bgg_id = requested.bgg_id
    join public.bgg_catalog_snapshots snapshot
      on snapshot.id = item.snapshot_id
      and snapshot.status = 'active'
    left join public.games game on game.bgg_id = requested.bgg_id
    where game.id is null
      or game.fresh_until <= timezone('utc', now())
  ),
  queued as (
    insert into public.bgg_sync_jobs (
      job_type,
      external_key,
      priority,
      request_source,
      last_requested_at
    )
    select
      'game_detail',
      eligible.bgg_id::text,
      p_priority,
      p_source,
      timezone('utc', now())
    from eligible
    on conflict (job_type, external_key)
      where status in ('pending', 'running', 'retryable')
    do update
    set priority = greatest(public.bgg_sync_jobs.priority, excluded.priority),
        request_source = case
          when excluded.priority >= public.bgg_sync_jobs.priority
            then excluded.request_source
          else public.bgg_sync_jobs.request_source
        end,
        next_run_at = case
          when public.bgg_sync_jobs.status in ('running', 'retryable')
            then public.bgg_sync_jobs.next_run_at
          else least(public.bgg_sync_jobs.next_run_at, timezone('utc', now()))
        end,
        last_requested_at = timezone('utc', now()),
        updated_at = timezone('utc', now())
    returning 1
  )
  select count(*) into queued_count from queued;

  return queued_count;
end;
$$;

create or replace function public.claim_bgg_detail_hydration_jobs(
  p_worker_id text,
  p_limit integer default 12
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
  where job_type = 'game_detail'
    and status = 'running'
    and locked_at < timezone('utc', now()) - interval '15 minutes';

  return query
  with claimable as (
    select id
    from public.bgg_sync_jobs
    where job_type = 'game_detail'
      and status in ('pending', 'retryable')
      and next_run_at <= timezone('utc', now())
      and attempts < max_attempts
    order by priority desc, next_run_at, created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 12), 12))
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

comment on function public.enqueue_bgg_detail_hydration(bigint[], smallint, text)
  is 'Queues missing or stale active-catalog game details in batches of at most 12; active jobs are deduplicated and may be reprioritized.';

revoke all on function public.claim_bgg_sync_jobs(text, integer) from public;
grant execute on function public.claim_bgg_sync_jobs(text, integer) to service_role;

revoke all on function public.claim_bgg_detail_hydration_jobs(text, integer)
  from public;
grant execute on function public.claim_bgg_detail_hydration_jobs(text, integer)
  to service_role;

revoke all on function public.enqueue_bgg_detail_hydration(bigint[], smallint, text)
  from public;
grant execute on function public.enqueue_bgg_detail_hydration(bigint[], smallint, text)
  to service_role;
