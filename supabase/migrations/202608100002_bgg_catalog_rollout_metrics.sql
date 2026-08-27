-- Expose only aggregate, non-user catalog health to protected server-side
-- monitoring. Raw queries, BGG payloads, tokens, and user identity never enter
-- this contract.

create or replace function public.claim_bgg_legacy_sync_jobs(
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
  where job_type <> 'game_detail'
    and status = 'running'
    and locked_at < timezone('utc', now()) - interval '15 minutes';

  return query
  with claimable as (
    select id
    from public.bgg_sync_jobs
    where job_type <> 'game_detail'
      and status in ('pending', 'retryable')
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

comment on function public.claim_bgg_legacy_sync_jobs(text, integer)
  is 'Claims only legacy search/hot refresh work so disabling demand hydration does not starve compatibility jobs.';

revoke all on function public.claim_bgg_legacy_sync_jobs(text, integer)
  from public;
grant execute on function public.claim_bgg_legacy_sync_jobs(text, integer)
  to service_role;

create or replace function public.get_bgg_catalog_rollout_metrics()
returns table (
  snapshot_status text,
  active_snapshot_id uuid,
  snapshot_source_fetched_at timestamptz,
  snapshot_age_seconds bigint,
  snapshot_rows bigint,
  queue_depth bigint,
  queue_oldest_age_seconds bigint,
  queue_pending bigint,
  queue_running bigint,
  queue_retryable bigint,
  queue_failed bigint,
  queue_max_attempts integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with active_snapshot as (
    select id, source_fetched_at, valid_row_count
    from public.bgg_catalog_snapshots
    where status = 'active'
    limit 1
  ),
  detail_queue as (
    select
      count(*) filter (
        where status in ('pending', 'running', 'retryable')
      )::bigint as depth,
      min(last_requested_at) filter (
        where status in ('pending', 'running', 'retryable')
      ) as oldest_requested_at,
      count(*) filter (where status = 'pending')::bigint as pending,
      count(*) filter (where status = 'running')::bigint as running,
      count(*) filter (where status = 'retryable')::bigint as retryable,
      count(*) filter (where status = 'failed')::bigint as failed,
      coalesce(
        max(attempts) filter (
          where status in ('pending', 'running', 'retryable')
        ),
        0
      )::integer as max_attempts
    from public.bgg_sync_jobs
    where job_type = 'game_detail'
  )
  select
    case when snapshot.id is null then 'missing' else 'active' end,
    snapshot.id,
    snapshot.source_fetched_at,
    case
      when snapshot.source_fetched_at is null then null
      else greatest(
        0,
        floor(extract(epoch from timezone('utc', now()) - snapshot.source_fetched_at))
      )::bigint
    end,
    snapshot.valid_row_count,
    queue.depth,
    case
      when queue.oldest_requested_at is null then null
      else greatest(
        0,
        floor(extract(epoch from timezone('utc', now()) - queue.oldest_requested_at))
      )::bigint
    end,
    queue.pending,
    queue.running,
    queue.retryable,
    queue.failed,
    queue.max_attempts
  from detail_queue queue
  left join active_snapshot snapshot on true;
$$;

comment on function public.get_bgg_catalog_rollout_metrics()
  is 'Returns service-role-only aggregate snapshot freshness and detail queue health for Plan 5 rollout monitoring.';

revoke all on function public.get_bgg_catalog_rollout_metrics() from public;
grant execute on function public.get_bgg_catalog_rollout_metrics()
  to service_role;
