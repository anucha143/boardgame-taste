-- Phase 1 draft: source-owned BGG title/rank snapshot.
-- This migration is intentionally forward-only and is not applied by the
-- feasibility spike. Hydrated public.games and user-owned tables remain
-- separate from this lightweight identity index.

create table public.bgg_catalog_snapshots (
  id uuid primary key default extensions.gen_random_uuid(),
  source_url text not null
    default 'https://boardgamegeek.com/data_dumps/bg_ranks',
  importer_version text not null,
  source_fetched_at timestamptz not null,
  imported_at timestamptz,
  activated_at timestamptz,
  status text not null default 'staging'
    check (status in ('staging', 'active', 'retired', 'failed')),
  source_bytes bigint not null check (source_bytes >= 0),
  csv_bytes bigint not null check (csv_bytes >= 0),
  source_sha256 text not null
    check (source_sha256 ~ '^[0-9a-f]{64}$'),
  row_count bigint not null check (row_count >= 0),
  valid_row_count bigint not null check (valid_row_count >= 0),
  invalid_row_count bigint not null check (invalid_row_count >= 0),
  distinct_id_count bigint not null check (distinct_id_count >= 0),
  duplicate_row_count bigint not null check (duplicate_row_count >= 0),
  ranked_row_count bigint not null check (ranked_row_count >= 0),
  unranked_row_count bigint not null check (unranked_row_count >= 0),
  rated_row_count bigint not null check (rated_row_count >= 0),
  import_duration_ms bigint not null default 0 check (import_duration_ms >= 0),
  added_row_count bigint not null default 0 check (added_row_count >= 0),
  updated_row_count bigint not null default 0 check (updated_row_count >= 0),
  retired_row_count bigint not null default 0 check (retired_row_count >= 0),
  previous_snapshot_id uuid references public.bgg_catalog_snapshots(id),
  failure_code text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint bgg_catalog_snapshot_counts_valid check (
    valid_row_count <= row_count
    and distinct_id_count <= valid_row_count
    and duplicate_row_count <= valid_row_count
    and ranked_row_count + unranked_row_count = valid_row_count
    and rated_row_count <= valid_row_count
    and added_row_count <= valid_row_count
    and updated_row_count <= valid_row_count
  ),
  constraint bgg_catalog_snapshot_lifecycle_valid check (
    (status = 'staging' and activated_at is null)
    or (status = 'active' and imported_at is not null and activated_at is not null)
    or (status = 'retired' and imported_at is not null and activated_at is not null)
    or (status = 'failed' and imported_at is not null and activated_at is null)
  )
);

create table public.bgg_catalog_items (
  snapshot_id uuid not null references public.bgg_catalog_snapshots(id) on delete cascade,
  bgg_id integer not null check (bgg_id > 0),
  primary_name text not null,
  normalized_name text not null,
  game_rank integer check (game_rank is null or game_rank > 0),
  average_rating numeric(7, 5)
    check (average_rating is null or (average_rating >= 0 and average_rating <= 10)),
  source_fetched_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (snapshot_id, bgg_id),
  constraint bgg_catalog_item_name_length check (
    char_length(primary_name) between 1 and 500
  ),
  constraint bgg_catalog_item_normalized_name_length check (
    char_length(normalized_name) between 1 and 500
  )
);

-- Exactly one snapshot may be active. Activation should be performed in one
-- transaction after the staging snapshot passes all import guards.
create unique index bgg_catalog_snapshots_one_active_idx
  on public.bgg_catalog_snapshots ((status))
  where status = 'active';

create unique index bgg_catalog_snapshots_active_sha_idx
  on public.bgg_catalog_snapshots (source_sha256)
  where status = 'active';

create index bgg_catalog_snapshots_created_idx
  on public.bgg_catalog_snapshots (created_at desc);

create index bgg_catalog_items_name_prefix_idx
  on public.bgg_catalog_items (snapshot_id, normalized_name text_pattern_ops, bgg_id);

create index bgg_catalog_items_rank_idx
  on public.bgg_catalog_items (snapshot_id, game_rank, bgg_id);

create index bgg_catalog_items_rating_idx
  on public.bgg_catalog_items (snapshot_id, average_rating desc nulls last, bgg_id);

alter table public.bgg_catalog_snapshots enable row level security;
alter table public.bgg_catalog_items enable row level security;

-- Catalog writes and reads stay behind server-side query/import code. Do not
-- expose raw snapshot tables to browser roles; service_role bypasses RLS and
-- receives explicit privileges below.
revoke all on public.bgg_catalog_snapshots, public.bgg_catalog_items
  from anon, authenticated;
grant all privileges on public.bgg_catalog_snapshots, public.bgg_catalog_items
  to service_role;

comment on table public.bgg_catalog_snapshots is
  'Immutable evidence and lifecycle metadata for BGG-derived lightweight catalog snapshots.';
comment on table public.bgg_catalog_items is
  'BGG-derived title/rank/rating identity rows; hydrated details and user state remain elsewhere.';
comment on column public.bgg_catalog_items.average_rating is
  'BGG bg_ranks average column; preserve five decimal places before display rounding.';

create or replace function public.activate_bgg_catalog_snapshot(
  p_snapshot_id uuid,
  p_max_shrink_percent numeric default 10
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate public.bgg_catalog_snapshots%rowtype;
  previous public.bgg_catalog_snapshots%rowtype;
  previous_valid_rows bigint;
  inserted_rows bigint;
  added_rows bigint := 0;
  updated_rows bigint := 0;
  retired_rows bigint := 0;
begin
  -- Serialize every catalog lifecycle mutation on one stable, transaction-
  -- scoped key. The first int4 is the BoardgameTaste BGG-catalog namespace;
  -- the second identifies lifecycle operations. Keep this pair identical in
  -- activate and restore so different snapshot IDs cannot bypass the lock.
  perform pg_catalog.pg_advisory_xact_lock(20260804, 1);

  if p_max_shrink_percent < 0 or p_max_shrink_percent > 100 then
    raise exception using errcode = '22023', message = 'invalid shrink percentage';
  end if;

  select * into candidate
  from public.bgg_catalog_snapshots
  where id = p_snapshot_id
  for update;

  if candidate.id is null then
    raise exception using errcode = 'P0002', message = 'catalog snapshot not found';
  end if;
  if candidate.status <> 'staging' or candidate.imported_at is null then
    raise exception using errcode = '22023', message = 'catalog snapshot is not ready';
  end if;

  select count(*) into inserted_rows
  from public.bgg_catalog_items
  where snapshot_id = p_snapshot_id;
  if inserted_rows <> candidate.valid_row_count then
    raise exception using errcode = '23514', message = 'catalog item count does not match snapshot';
  end if;

  select * into previous
  from public.bgg_catalog_snapshots
  where status = 'active'
  order by activated_at desc
  limit 1
  for update;
  previous_valid_rows := previous.valid_row_count;

  -- A second import of the same source is a successful no-op. Keeping the
  -- staging evidence as retired makes the attempted run auditable without
  -- creating a second active snapshot.
  if previous.id is not null
    and previous.source_sha256 = candidate.source_sha256 then
    update public.bgg_catalog_snapshots
    set status = 'retired',
        activated_at = timezone('utc', now()),
        previous_snapshot_id = previous.id,
        updated_at = timezone('utc', now())
    where id = p_snapshot_id;
    return;
  end if;

  if previous_valid_rows is not null
    and candidate.valid_row_count < ceil(previous_valid_rows * (1 - p_max_shrink_percent / 100)) then
    raise exception using errcode = '22023', message = 'catalog snapshot shrank beyond the safety threshold';
  end if;

  if previous.id is null then
    added_rows := candidate.valid_row_count;
  else
    select count(*) into added_rows
    from public.bgg_catalog_items current_item
    left join public.bgg_catalog_items previous_item
      on previous_item.snapshot_id = previous.id
     and previous_item.bgg_id = current_item.bgg_id
    where current_item.snapshot_id = p_snapshot_id
      and previous_item.bgg_id is null;

    select count(*) into updated_rows
    from public.bgg_catalog_items current_item
    join public.bgg_catalog_items previous_item
      on previous_item.snapshot_id = previous.id
     and previous_item.bgg_id = current_item.bgg_id
    where current_item.snapshot_id = p_snapshot_id
      and (
        current_item.primary_name is distinct from previous_item.primary_name
        or current_item.normalized_name is distinct from previous_item.normalized_name
        or current_item.game_rank is distinct from previous_item.game_rank
        or current_item.average_rating is distinct from previous_item.average_rating
      );

    select count(*) into retired_rows
    from public.bgg_catalog_items previous_item
    left join public.bgg_catalog_items current_item
      on current_item.snapshot_id = p_snapshot_id
     and current_item.bgg_id = previous_item.bgg_id
    where previous_item.snapshot_id = previous.id
      and current_item.bgg_id is null;
  end if;

  update public.bgg_catalog_snapshots
  set previous_snapshot_id = previous.id,
      added_row_count = added_rows,
      updated_row_count = updated_rows,
      retired_row_count = retired_rows,
      updated_at = timezone('utc', now())
  where id = p_snapshot_id;

  update public.bgg_catalog_snapshots
  set status = 'retired', updated_at = timezone('utc', now())
  where status = 'active';

  update public.bgg_catalog_snapshots
  set status = 'active', activated_at = timezone('utc', now()), updated_at = timezone('utc', now())
  where id = p_snapshot_id;
end;
$$;

revoke all on function public.activate_bgg_catalog_snapshot(uuid, numeric) from public;
grant execute on function public.activate_bgg_catalog_snapshot(uuid, numeric) to service_role;

create or replace function public.restore_bgg_catalog_snapshot(
  p_snapshot_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.bgg_catalog_snapshots%rowtype;
  current_active public.bgg_catalog_snapshots%rowtype;
  item_count bigint;
begin
  -- Use the same transaction-scoped lifecycle lock as activation. A session
  -- lock would be unsafe with pooled connections and a candidate-ID lock would
  -- fail to serialize the cross-snapshot race this function must prevent.
  perform pg_catalog.pg_advisory_xact_lock(20260804, 1);

  select * into target
  from public.bgg_catalog_snapshots
  where id = p_snapshot_id
  for update;

  if target.id is null then
    raise exception using errcode = 'P0002', message = 'catalog snapshot not found';
  end if;
  if target.status = 'active' then
    return;
  end if;
  if target.status <> 'retired' or target.imported_at is null then
    raise exception using errcode = '22023', message = 'catalog snapshot is not restorable';
  end if;

  select * into current_active
  from public.bgg_catalog_snapshots
  where status = 'active'
  order by activated_at desc
  limit 1
  for update;

  select count(*) into item_count
  from public.bgg_catalog_items
  where snapshot_id = p_snapshot_id;
  if item_count <> target.valid_row_count then
    raise exception using errcode = '23514', message = 'catalog item count does not match snapshot';
  end if;

  if current_active.id is not null then
    update public.bgg_catalog_snapshots
    set status = 'retired', updated_at = timezone('utc', now())
    where id = current_active.id;
  end if;

  update public.bgg_catalog_snapshots
  set status = 'active', activated_at = timezone('utc', now()), updated_at = timezone('utc', now())
  where id = p_snapshot_id;
end;
$$;

revoke all on function public.restore_bgg_catalog_snapshot(uuid) from public;
grant execute on function public.restore_bgg_catalog_snapshot(uuid) to service_role;
