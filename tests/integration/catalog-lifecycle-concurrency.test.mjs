import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";

const LOCK_NAMESPACE = 20260804;
const LOCK_KEY = 1;
const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

function databaseUrl() {
  return (
    process.env.SUPABASE_DB_URL ??
    process.env.DATABASE_URL ??
    DEFAULT_DATABASE_URL
  );
}

function assertLocalDatabase(connectionString) {
  const host = new URL(connectionString).hostname;
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    throw new Error(
      `catalog lifecycle concurrency tests only allow a local database, got ${host}`,
    );
  }
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function sourceSha() {
  return randomUUID().replaceAll("-", "").repeat(2);
}

function snapshotId() {
  return randomUUID();
}

async function insertSnapshot(client, id, items) {
  await client.query(
    `
      insert into public.bgg_catalog_snapshots (
        id, importer_version, source_fetched_at, imported_at, status,
        source_bytes, csv_bytes, source_sha256, row_count, valid_row_count,
        invalid_row_count, distinct_id_count, duplicate_row_count,
        ranked_row_count, unranked_row_count, rated_row_count
      ) values (
        $1, 'concurrency-test', now(), now(), 'staging',
        100, 100, $2, $3, $3, 0, $3, 0, $3, 0, $3
      )
    `,
    [id, sourceSha(), items.length],
  );

  for (const item of items) {
    await client.query(
      `
        insert into public.bgg_catalog_items (
          snapshot_id, bgg_id, primary_name, normalized_name, game_rank,
          average_rating, source_fetched_at
        ) values ($1, $2, $3, $4, $5, $6, now())
      `,
      [
        id,
        item.bggId,
        item.name,
        item.normalizedName,
        item.rank,
        item.rating,
      ],
    );
  }
}

async function activate(client, id, maxShrinkPercent = 0) {
  return client.query(
    "select public.activate_bgg_catalog_snapshot($1::uuid, $2::numeric)",
    [id, maxShrinkPercent],
  );
}

async function restore(client, id) {
  return client.query(
    "select public.restore_bgg_catalog_snapshot($1::uuid)",
    [id],
  );
}

async function waitForAdvisoryWait(observer, processId) {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    const result = await observer.query(
      `
        select exists (
          select 1
          from pg_catalog.pg_locks
          where pid = $1
            and locktype = 'advisory'
            and not granted
        ) as waiting
      `,
      [processId],
    );

    if (result.rows[0]?.waiting) {
      return;
    }

    await sleep(25);
  }

  throw new Error(`database session ${processId} did not wait on the lifecycle lock`);
}

async function runSerializedRace({
  holder,
  waiter,
  observer,
  holderAction,
  waiterAction,
}) {
  await holder.query("begin");
  await holder.query(
    "select pg_catalog.pg_advisory_xact_lock($1::int, $2::int)",
    [LOCK_NAMESPACE, LOCK_KEY],
  );

  // Attach both handlers immediately. The expected shrink-guard rejection can
  // arrive between the holder commit and the later await; leaving the raw
  // promise temporarily unhandled makes Node's test runner fail by timing.
  const waiterOutcomePromise = waiterAction(waiter).then(
    (value) => ({ status: "fulfilled", value }),
    (reason) => ({ status: "rejected", reason }),
  );
  let holderCommitted = false;

  try {
    await waitForAdvisoryWait(observer, waiter.processID);
    await holderAction(holder);
    await holder.query("commit");
    holderCommitted = true;
    const outcome = await waiterOutcomePromise;
    if (outcome.status === "rejected") {
      throw outcome.reason;
    }
    return outcome.value;
  } finally {
    if (!holderCommitted) {
      await holder.query("rollback").catch(() => undefined);
    }
    await waiterOutcomePromise;
  }
}

async function snapshotMap(client, ids) {
  const result = await client.query(
    `
      select
        id::text,
        status,
        previous_snapshot_id::text,
        added_row_count,
        updated_row_count,
        retired_row_count
      from public.bgg_catalog_snapshots
      where id = any($1::uuid[])
    `,
    [ids],
  );

  return new Map(result.rows.map((row) => [row.id, row]));
}

async function assertActiveCount(client, expected) {
  const result = await client.query(
    "select count(*)::int as count from public.bgg_catalog_snapshots where status = 'active'",
  );
  assert.equal(Number(result.rows[0].count), expected);
}

async function cleanupSnapshots(client, ids) {
  if (ids.length === 0) {
    return;
  }

  await client.query(
    "delete from public.bgg_catalog_items where snapshot_id = any($1::uuid[])",
    [ids],
  );
  await client.query(
    "update public.bgg_catalog_snapshots set previous_snapshot_id = null where id = any($1::uuid[])",
    [ids],
  );
  await client.query(
    "delete from public.bgg_catalog_snapshots where id = any($1::uuid[])",
    [ids],
  );
}

function itemsForBase() {
  return [
    { bggId: 101, name: "Alpha", normalizedName: "alpha", rank: 1, rating: 8.5 },
    { bggId: 102, name: "Beta", normalizedName: "beta", rank: 2, rating: 8.0 },
    { bggId: 103, name: "Gamma", normalizedName: "gamma", rank: 3, rating: 7.5 },
    { bggId: 104, name: "Delta", normalizedName: "delta", rank: 4, rating: 7.0 },
  ];
}

function itemsForCandidateA() {
  return [
    {
      bggId: 101,
      name: "Alpha Updated",
      normalizedName: "alpha updated",
      rank: 1,
      rating: 8.6,
    },
    { bggId: 102, name: "Beta", normalizedName: "beta", rank: 2, rating: 8.0 },
    { bggId: 103, name: "Gamma", normalizedName: "gamma", rank: 3, rating: 7.5 },
    { bggId: 105, name: "Epsilon", normalizedName: "epsilon", rank: 4, rating: 7.2 },
  ];
}

function itemsForCandidateB() {
  return [
    {
      bggId: 101,
      name: "Alpha Candidate B",
      normalizedName: "alpha candidate b",
      rank: 1,
      rating: 8.7,
    },
    { bggId: 102, name: "Beta", normalizedName: "beta", rank: 2, rating: 8.0 },
    { bggId: 105, name: "Epsilon", normalizedName: "epsilon", rank: 3, rating: 7.2 },
    { bggId: 106, name: "Zeta", normalizedName: "zeta", rank: 4, rating: 7.1 },
  ];
}

function itemsForShrunkenCandidate() {
  return [
    { bggId: 101, name: "Alpha", normalizedName: "alpha", rank: 1, rating: 8.5 },
    { bggId: 102, name: "Beta", normalizedName: "beta", rank: 2, rating: 8.0 },
  ];
}

test("catalog lifecycle activation and restore serialize across sessions", async () => {
  const connectionString = databaseUrl();
  assertLocalDatabase(connectionString);

  const setup = new Client({
    connectionString,
    application_name: "boardgametaste-catalog-concurrency-setup",
  });
  const holder = new Client({
    connectionString,
    application_name: "boardgametaste-catalog-concurrency-holder",
  });
  const waiter = new Client({
    connectionString,
    application_name: "boardgametaste-catalog-concurrency-waiter",
  });
  const observer = new Client({
    connectionString,
    application_name: "boardgametaste-catalog-concurrency-observer",
  });
  const clients = [setup, holder, waiter, observer];
  const ownedIds = new Set();

  try {
    await Promise.all(clients.map((client) => client.connect()));
    await setup.query("select 1 from public.bgg_catalog_snapshots limit 1");
    await assertActiveCount(setup, 0);

    // Two complete candidates are prepared from the same initial active
    // snapshot. The second must record candidate A, not the stale base, as its
    // predecessor after it waits for A's lifecycle transaction.
    {
      const baseId = snapshotId();
      const candidateAId = snapshotId();
      const candidateBId = snapshotId();
      const ids = [baseId, candidateAId, candidateBId];
      ids.forEach((id) => ownedIds.add(id));

      await insertSnapshot(setup, baseId, itemsForBase());
      await insertSnapshot(setup, candidateAId, itemsForCandidateA());
      await insertSnapshot(setup, candidateBId, itemsForCandidateB());
      await activate(setup, baseId);

      await runSerializedRace({
        holder,
        waiter,
        observer,
        holderAction: (client) => activate(client, candidateAId),
        waiterAction: (client) => activate(client, candidateBId),
      });

      const snapshots = await snapshotMap(setup, ids);
      assert.equal(snapshots.get(baseId).status, "retired");
      assert.equal(snapshots.get(candidateAId).status, "retired");
      assert.equal(snapshots.get(candidateBId).status, "active");
      assert.equal(snapshots.get(candidateAId).previous_snapshot_id, baseId);
      assert.equal(snapshots.get(candidateBId).previous_snapshot_id, candidateAId);
      assert.equal(Number(snapshots.get(candidateBId).added_row_count), 1);
      assert.equal(Number(snapshots.get(candidateBId).updated_row_count), 2);
      assert.equal(Number(snapshots.get(candidateBId).retired_row_count), 1);
      await assertActiveCount(setup, 1);

      await cleanupSnapshots(setup, ids);
      ids.forEach((id) => ownedIds.delete(id));
      await assertActiveCount(setup, 0);
    }

    // A waiting shrink candidate must see A's committed four-row snapshot and
    // fail the guard. It must remain staging evidence while A remains active.
    {
      const baseId = snapshotId();
      const candidateAId = snapshotId();
      const shrunkenId = snapshotId();
      const ids = [baseId, candidateAId, shrunkenId];
      ids.forEach((id) => ownedIds.add(id));

      await insertSnapshot(setup, baseId, itemsForBase());
      await insertSnapshot(setup, candidateAId, itemsForCandidateA());
      await insertSnapshot(setup, shrunkenId, itemsForShrunkenCandidate());
      await activate(setup, baseId);

      await assert.rejects(
        () =>
          runSerializedRace({
            holder,
            waiter,
            observer,
            holderAction: (client) => activate(client, candidateAId),
            waiterAction: (client) => activate(client, shrunkenId, 0),
          }),
        (error) =>
          error?.code === "22023" &&
          error?.message.includes("shrank beyond the safety threshold"),
      );

      const snapshots = await snapshotMap(setup, ids);
      assert.equal(snapshots.get(baseId).status, "retired");
      assert.equal(snapshots.get(candidateAId).status, "active");
      assert.equal(snapshots.get(shrunkenId).status, "staging");
      assert.equal(snapshots.get(candidateAId).previous_snapshot_id, baseId);
      assert.equal(snapshots.get(shrunkenId).previous_snapshot_id, null);
      await assertActiveCount(setup, 1);

      await cleanupSnapshots(setup, ids);
      ids.forEach((id) => ownedIds.delete(id));
      await assertActiveCount(setup, 0);
    }

    // Restore waits behind activation, then observes A as the real current
    // active row and restores the retired base without a zero/two-active gap.
    {
      const baseId = snapshotId();
      const candidateAId = snapshotId();
      const ids = [baseId, candidateAId];
      ids.forEach((id) => ownedIds.add(id));

      await insertSnapshot(setup, baseId, itemsForBase());
      await insertSnapshot(setup, candidateAId, itemsForCandidateA());
      await activate(setup, baseId);

      await runSerializedRace({
        holder,
        waiter,
        observer,
        holderAction: (client) => activate(client, candidateAId),
        waiterAction: (client) => restore(client, baseId),
      });

      const snapshots = await snapshotMap(setup, ids);
      assert.equal(snapshots.get(baseId).status, "active");
      assert.equal(snapshots.get(candidateAId).status, "retired");
      assert.equal(snapshots.get(baseId).previous_snapshot_id, null);
      assert.equal(snapshots.get(candidateAId).previous_snapshot_id, baseId);
      await assertActiveCount(setup, 1);

      await cleanupSnapshots(setup, ids);
      ids.forEach((id) => ownedIds.delete(id));
      await assertActiveCount(setup, 0);
    }
  } finally {
    await cleanupSnapshots(setup, [...ownedIds]).catch(() => undefined);
    await Promise.all(clients.map((client) => client.end().catch(() => undefined)));
  }
});
