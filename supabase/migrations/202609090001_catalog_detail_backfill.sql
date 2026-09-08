-- Feed the existing bounded catalog runner from the active title index.
-- No account data is read or modified.
create index if not exists bgg_sync_jobs_detail_key_idx
  on public.bgg_sync_jobs (external_key) where job_type = 'game_detail';

create or replace function public.enqueue_bgg_catalog_backfill(p_limit integer default 12)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidates bigint[];
begin
  if p_limit is null or p_limit not between 1 and 12 then
    raise exception using errcode = '22023', message = 'backfill limit must be 1 to 12';
  end if;
  if not pg_try_advisory_xact_lock(739214602) then return 0; end if;
  if (select count(*) from (
    select 1 from public.bgg_sync_jobs
    where job_type = 'game_detail' and status in ('pending', 'running')
    limit 24
  ) waiting) >= 24 then return 0; end if;

  select array_agg(candidate.bgg_id::bigint) into candidates
  from (
    select i.bgg_id
    from public.bgg_catalog_items i
    join public.bgg_catalog_snapshots s on s.id = i.snapshot_id and s.status = 'active'
    left join public.games g on g.bgg_id = i.bgg_id
    where (g.id is null or g.source_fetched_at <= 'epoch'::timestamptz)
      and not exists (
        select 1 from public.bgg_sync_jobs j
        where j.job_type = 'game_detail' and j.external_key = i.bgg_id::text
          and j.status in ('pending', 'running', 'retryable', 'failed')
      )
    order by i.game_rank asc nulls last, i.bgg_id
    limit p_limit
  ) candidate;
  if candidates is null then return 0; end if;
  return public.enqueue_bgg_detail_hydration(candidates, 10::smallint, 'maintenance');
end;
$$;
revoke all on function public.enqueue_bgg_catalog_backfill(integer) from public, anon, authenticated;
grant execute on function public.enqueue_bgg_catalog_backfill(integer) to service_role;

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

  -- Only the existing scheduled runner fills the background queue. Interactive
  -- requests retain the original demand-only behaviour and latency.
  if p_worker_id like 'covers-%' or p_worker_id like 'catalog-backfill-%' then
    perform public.enqueue_bgg_catalog_backfill(12);
  end if;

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


revoke all on function public.claim_bgg_detail_hydration_jobs(text, integer) from public, anon, authenticated;
grant execute on function public.claim_bgg_detail_hydration_jobs(text, integer) to service_role;
