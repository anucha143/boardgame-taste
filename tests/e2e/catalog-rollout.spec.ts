import { expect, test } from "@playwright/test";

test("catalog kill switches restore the legacy Discover path", async ({
  page,
}) => {
  test.skip(
    process.env.CATALOG_V2_SEARCH !== "off",
    "Run this rehearsal with the Plan 5 catalog flags disabled.",
  );

  const browseResponse = page.waitForResponse((response) =>
    response.url().includes("/api/catalog/browse"),
  );
  let discoverRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/catalog/discover")) discoverRequests += 1;
  });

  await page.goto("/en/discover", { waitUntil: "domcontentloaded" });
  const browse = await browseResponse;
  expect(browse.status()).toBe(200);
  expect(browse.headers().deprecation).toBe("true");
  expect(browse.headers()["x-catalog-compatibility"]).toBe("legacy");
  expect(browse.headers().link).toContain("/api/catalog/discover");
  await expect(page.getByRole("button", { name: "Cards" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Compact table" })).toHaveCount(
    0,
  );

  const searchResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/catalog/search") &&
      response.url().includes("q=Azul"),
  );
  await page.getByRole("searchbox", { name: "Game title" }).fill("Azul");
  const search = await searchResponse;
  expect(search.status()).toBe(200);
  expect(search.headers().deprecation).toBe("true");
  await expect(page.getByText("Azul", { exact: true }).first()).toBeVisible();
  expect(discoverRequests).toBe(0);

  const disabledV2 = await page.request.get("/api/catalog/discover?q=Azul");
  expect(disabledV2.status()).toBe(404);
  await expect(disabledV2.json()).resolves.toMatchObject({
    error: { code: "CATALOG_V2_DISABLED" },
  });
});

test("layout kill switch keeps v2 search while forcing the list view", async ({
  page,
}) => {
  test.skip(
    process.env.CATALOG_V2_SEARCH !== "on" ||
      process.env.CATALOG_LAYOUT_SWITCHER !== "off",
    "Run this rehearsal with v2 search on and the layout switcher off.",
  );

  let discoveryRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/catalog/discover")) discoveryRequests += 1;
  });

  await page.goto("/en/discover?layout=cards", { waitUntil: "networkidle" });

  expect(discoveryRequests).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Cards" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Compact table" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("article").first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Compact table" })).toHaveCount(
    0,
  );
});
