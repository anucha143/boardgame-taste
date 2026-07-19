import { expect, test } from "@playwright/test";

test("member dashboard stays within the mobile LCP budget", async (
  { page },
  testInfo,
) => {
  test.skip(
    process.env.RUN_PERFORMANCE_E2E !== "1" || testInfo.project.name !== "mobile",
    "Run once against an optimized production build with RUN_PERFORMANCE_E2E=1.",
  );

  await page.addInitScript(() => {
    const metricsWindow = window as typeof window & {
      __meepleMateLcp?: number;
      __meepleMateLcpObserver?: PerformanceObserver;
    };
    metricsWindow.__meepleMateLcp = 0;
    metricsWindow.__meepleMateLcpObserver = new PerformanceObserver((list) => {
      const latest = list.getEntries().at(-1);
      if (latest) metricsWindow.__meepleMateLcp = latest.startTime;
    });
    metricsWindow.__meepleMateLcpObserver.observe({
      type: "largest-contentful-paint",
      buffered: true,
    });
  });

  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.setCacheDisabled", { cacheDisabled: true });
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 75,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    connectionType: "cellular4g",
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.goto("/en/home", { waitUntil: "networkidle" });
  await page.waitForTimeout(1_000);
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const metricsWindow = window as typeof window & {
      __meepleMateLcp?: number;
    };
    return {
      lcpMs: metricsWindow.__meepleMateLcp ?? Number.POSITIVE_INFINITY,
      responseStartMs: navigation.responseStart,
      transferredBytes: performance
        .getEntriesByType("resource")
        .reduce(
          (total, entry) =>
            total + (entry as PerformanceResourceTiming).transferSize,
          navigation.transferSize,
        ),
    };
  });

  testInfo.attach("performance-metrics", {
    body: JSON.stringify(metrics, null, 2),
    contentType: "application/json",
  });
  expect(metrics.responseStartMs).toBeLessThan(800);
  expect(metrics.lcpMs).toBeLessThanOrEqual(2_500);
  expect(metrics.transferredBytes).toBeLessThan(1_500_000);
});
