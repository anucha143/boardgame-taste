export const CATALOG_RUN_BUDGET_MS = 300_000;
export const CATALOG_MAX_BATCHES = 60;
const BATCH_RESERVE_MS = 20_000;
const BATCH_PAUSE_MS = 2_000;

type BatchResult = {
  claimed: number;
  succeeded: number;
  retryable: number;
  failed: number;
  statusUpdateFailures: number;
};

export async function runBudgetedHydration({
  processBatch,
  totals,
  now = Date.now,
  sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
}: {
  processBatch: () => Promise<BatchResult>;
  totals: BatchResult;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}) {
  const started = now();
  for (let batch = 0; batch < CATALOG_MAX_BATCHES; batch++) {
    if (now() - started >= CATALOG_RUN_BUDGET_MS - BATCH_RESERVE_MS)
      return "time-budget";
    const result = await processBatch();
    for (const key of Object.keys(totals) as Array<keyof BatchResult>)
      totals[key] += result[key];
    if (result.statusUpdateFailures) return "settlement-error";
    if (result.retryable) return "backoff";
    if (!result.claimed) return "queue-empty";
    if (batch + 1 < CATALOG_MAX_BATCHES) await sleep(BATCH_PAUSE_MS);
  }
  return "batch-budget";
}
