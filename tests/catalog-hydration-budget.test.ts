import { expect, test } from "vitest";
import { runBudgetedHydration } from "../scripts/catalog-hydration-budget";

const empty = () => ({
  claimed: 0,
  succeeded: 0,
  retryable: 0,
  failed: 0,
  statusUpdateFailures: 0,
});

test("caps fast ingestion at 720 details and paces batches", async () => {
  const totals = empty();
  let clock = 0;
  let pauses = 0;
  const reason = await runBudgetedHydration({
    totals,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
      pauses++;
    },
    processBatch: async () => ({ ...empty(), claimed: 12, succeeded: 12 }),
  });
  expect(reason).toBe("batch-budget");
  expect(totals.succeeded).toBe(720);
  expect(pauses).toBe(59);
});

test("leaves time for a batch to settle before the hard deadline", async () => {
  const totals = empty();
  let clock = 0;
  const reason = await runBudgetedHydration({
    totals,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    processBatch: async () => {
      clock += 70_000;
      return { ...empty(), claimed: 12, succeeded: 12 };
    },
  });
  expect(reason).toBe("time-budget");
  expect(totals.claimed).toBe(48);
});

test.each([
  [empty(), "queue-empty"],
  [{ ...empty(), claimed: 12, retryable: 12 }, "backoff"],
  [{ ...empty(), claimed: 12, statusUpdateFailures: 1 }, "settlement-error"],
] as const)("stops immediately for %j", async (result, expected) => {
  let calls = 0;
  const reason = await runBudgetedHydration({
    totals: empty(),
    processBatch: async () => {
      calls++;
      return result;
    },
    sleep: async () => {
      throw new Error("must not continue after stop");
    },
  });
  expect(reason).toBe(expected);
  expect(calls).toBe(1);
});
