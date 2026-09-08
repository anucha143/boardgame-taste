import { createAdminClient } from "../src/lib/supabase/admin.server";
import { BggProductionAdapter } from "../src/modules/catalog/bgg-production-adapter.server";
import { SupabaseCatalogCache } from "../src/modules/catalog/supabase-cache.server";
import { CatalogService } from "../src/modules/catalog/service";
import { processCatalogHydrationQueue } from "../src/modules/catalog/hydration-queue.server";
import {
  CATALOG_RUN_BUDGET_MS,
  runBudgetedHydration,
} from "./catalog-hydration-budget";

const admin = createAdminClient();
if (!admin || !process.env.BGG_APPLICATION_TOKEN)
  throw new Error("Catalog runner configuration is missing");
const service = new CatalogService(
  new BggProductionAdapter({
    applicationToken: process.env.BGG_APPLICATION_TOKEN,
    timeoutMs: 5000,
    maxAttempts: 2,
  }),
  new SupabaseCatalogCache(admin),
);
const totals = {
  claimed: 0,
  succeeded: 0,
  retryable: 0,
  failed: 0,
  statusUpdateFailures: 0,
};
// This is a standalone process: stop even a stalled response body or batch.
// Unsettled jobs keep their leases and are reclaimed by the existing SQL lease
// expiry; never mark unfinished work succeeded or unlock another worker's job.
const deadline = setTimeout(() => {
  console.log(
    JSON.stringify({ catalogHydration: totals, deadlineReached: true }),
  );
  process.exit(0);
}, CATALOG_RUN_BUDGET_MS);
// Bounded, paced background ingestion; SQL skips already fetched details.
// No AI calls, account processing or unbounded retries.
const stopReason = await runBudgetedHydration({
  totals,
  processBatch: () =>
    processCatalogHydrationQueue({
      admin,
      service,
      workerId: "covers-" + crypto.randomUUID(),
      detailOnly: true,
    }),
});
console.log(JSON.stringify({ catalogHydration: totals, stopReason }));
clearTimeout(deadline);
if (totals.statusUpdateFailures) process.exitCode = 1;
