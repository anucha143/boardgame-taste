import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("core member journeys", () => {
  test("search calls the backend and status persists into the library", async ({
    page,
  }) => {
    await page.goto("/en/discover", { waitUntil: "networkidle" });
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes("/api/catalog/discover") &&
        response.url().includes("q=Azul") &&
        response.status() === 200,
    );
    await page.getByRole("searchbox", { name: "Game title" }).fill("Azul");
    const response = await responsePromise;
    const payload = (await response.json()) as {
      items: Array<{
        primaryName: string;
        categories: Array<{ name: string }>;
      }>;
    };
    expect(payload.items[0]?.primaryName).toBe("Azul");
    expect(payload.items[0]?.categories.length).toBeGreaterThan(0);
    await expect(page).toHaveURL(/\/en\/discover\?q=Azul/);

    const result = page
      .getByRole("article")
      .filter({ hasText: "Azul" })
      .first();
    await expect(result).toBeVisible();
    await expect(page.locator('img[alt="Powered by BGG"]')).toBeVisible();
    await expect(
      page.getByRole("link", { name: "View original on BoardGameGeek" }),
    ).toHaveAttribute("href", "https://boardgamegeek.com");
    await result
      .getByRole("button", { name: /Save game|Edit statuses/ })
      .click();
    await result
      .getByRole("button", { name: "Want to play", exact: true })
      .click();
    await expect(
      result.getByRole("button", { name: "Want to play", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/en/library");
    await expect(
      page.getByRole("heading", { level: 1, name: "Saved games" }),
    ).toBeVisible();
    await expect(
      page.getByText("A status appears here after you use it."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /All saved/ })).toBeVisible();
    const libraryControls = page.getByTestId("library-controls");
    await expect(
      libraryControls.getByRole("button", { name: /^Want to buy/ }),
    ).toHaveCount(0);
    await expect(
      libraryControls.getByRole("button", { name: /^Learning/ }),
    ).toHaveCount(0);
    await expect(
      libraryControls.getByRole("button", { name: /^Not for me/ }),
    ).toHaveCount(0);
    expect(
      await libraryControls.evaluate((element) => {
        return element.scrollWidth <= element.clientWidth + 1;
      }),
    ).toBe(true);
    await expect(page.getByText("Azul", { exact: true }).first()).toBeVisible();
    const savedGame = page
      .getByRole("article")
      .filter({ hasText: "Azul" })
      .first();
    await expect(
      savedGame.getByRole("button", { name: "Edit statuses" }),
    ).toBeVisible();
  });

  test("game details show every saved-game status where people can find it", async ({
    isMobile,
    page,
  }) => {
    await page.goto("/en/games/230802");

    const statusGroup = page.getByRole("group", {
      name: "Choose game statuses",
    });
    await expect(
      page.getByRole("heading", { level: 2, name: "Save this game" }),
    ).toBeVisible();
    for (const label of [
      "Favorite",
      "Want to play",
      "Played",
      "I own it",
      "Want to buy",
      "Learning",
      "Not for me",
    ]) {
      await expect(
        statusGroup.getByRole("button", { name: label, exact: true }),
      ).toBeVisible();
    }

    if (isMobile) {
      const statusBox = await statusGroup.boundingBox();
      const aboutBox = await page
        .getByRole("heading", { level: 2, name: "About this game" })
        .boundingBox();
      expect(statusBox).not.toBeNull();
      expect(aboutBox).not.toBeNull();
      expect(statusBox!.y).toBeLessThan(aboutBox!.y);
    }
  });

  test("discover persists filters and layouts without refetching catalog data", async ({
    isMobile,
    page,
  }) => {
    let discoveryRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/api/catalog/discover")) {
        discoveryRequests += 1;
      }
    });

    await page.goto("/en/discover?category=Animals", {
      waitUntil: "commit",
    });
    await expect(page.getByLabel("Category")).toHaveValue("Animals");
    await expect(
      page.getByText("Cascadia", { exact: true }).first(),
    ).toBeVisible();
    const initialRequests = discoveryRequests;

    await page.getByRole("button", { name: "Cards" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/category=Animals/);
    await expect(page).toHaveURL(/layout=cards/);
    await expect(page.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByRole("button", { name: "Compact table" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/layout=table/);
    const table = page.getByRole("table", { name: "Compact table" });
    const mobileResult = page
      .getByRole("article")
      .filter({ hasText: "Cascadia" });
    if (isMobile) {
      await expect(table).toBeHidden();
      await expect(mobileResult).toBeVisible();
    } else {
      await expect(table).toBeVisible();
    }
    expect(discoveryRequests).toBe(initialRequests);

    const detailLink = isMobile
      ? mobileResult.getByRole("link", { name: "Cascadia", exact: true })
      : table.getByRole("link", { name: "Cascadia", exact: true });
    await detailLink.click();
    await expect(page).toHaveURL(/\/en\/games\/295947$/);
    await page.goBack({ waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/category=Animals/);
    await expect(page).toHaveURL(/layout=table/);
    await expect(isMobile ? mobileResult : table).toBeVisible();
    expect(
      await page.evaluate(() =>
        window.localStorage.getItem("meeplemate-catalog-layout"),
      ),
    ).toBe("table");
  });

  test("discover appends a signed cursor page without downloading a full catalog", async ({
    page,
  }) => {
    let cursorRequest = false;
    let catalogOnlyDetailRequests = 0;
    page.on("request", (request) => {
      if (/\/en\/games\/20000[12]/.test(request.url())) {
        catalogOnlyDetailRequests += 1;
      }
    });
    await page.route("**/api/catalog/discover?**", async (route) => {
      const url = new URL(route.request().url());
      const cursor = url.searchParams.get("cursor");
      cursorRequest ||= cursor === "signed-page-2";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            discoveryItem(
              cursor ? 200002 : 200001,
              cursor ? "Second cursor game" : "First cursor game",
            ),
          ],
          pageInfo: cursor
            ? { nextCursor: null, hasNextPage: false }
            : { nextCursor: "signed-page-2", hasNextPage: true },
          resultCount: 2,
          catalogSnapshotAt: "2026-08-09T00:00:00.000Z",
          detailFreshness: { newestAt: null, coverage: "none" },
          coverage: "full-title-index",
          requestId: "00000000-0000-4000-8000-000000000099",
        }),
      });
    });

    await page.goto("/en/discover");
    await expect(
      page.getByRole("heading", { name: "First cursor game", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(
      page.getByRole("heading", { name: "Second cursor game", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "First cursor game", exact: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(/page=2/);
    expect(cursorRequest).toBe(true);
    await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(
      0,
    );

    await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: "Second cursor game", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "First cursor game", exact: true }),
    ).toBeVisible();
    expect(catalogOnlyDetailRequests).toBe(0);
  });

  test("discover refreshes the latest snapshot when a cursor expires", async ({
    page,
  }) => {
    let firstPageRequests = 0;
    await page.route("**/api/catalog/discover?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.has("cursor")) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ error: "invalid_cursor" }),
        });
        return;
      }

      firstPageRequests += 1;
      const refreshed = firstPageRequests > 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            discoveryItem(
              refreshed ? 200004 : 200003,
              refreshed ? "Refreshed snapshot game" : "Initial snapshot game",
            ),
          ],
          pageInfo: refreshed
            ? { nextCursor: null, hasNextPage: false }
            : { nextCursor: "expired-cursor", hasNextPage: true },
          resultCount: 1,
          catalogSnapshotAt: refreshed
            ? "2026-08-10T00:00:00.000Z"
            : "2026-08-09T00:00:00.000Z",
          detailFreshness: { newestAt: null, coverage: "none" },
          coverage: "full-title-index",
          requestId: "00000000-0000-4000-8000-000000000098",
        }),
      });
    });

    await page.goto("/en/discover");
    await expect(
      page.getByRole("heading", { name: "Initial snapshot game" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(
      page.getByRole("heading", { name: "Refreshed snapshot game" }),
    ).toBeVisible();
    await expect(
      page.getByText(/the game list changed while you were browsing/i),
    ).toBeVisible();
    expect(firstPageRequests).toBe(2);
  });

  test("discover falls back to page one when a restored cursor expires", async ({
    page,
  }) => {
    let firstPageRequests = 0;
    await page.route("**/api/catalog/discover?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.has("cursor")) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ error: "expired_cursor" }),
        });
        return;
      }

      firstPageRequests += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [discoveryItem(200005, "Restored first-page game")],
          pageInfo: { nextCursor: "expired-cursor", hasNextPage: true },
          resultCount: 2,
          catalogSnapshotAt: "2026-08-10T00:00:00.000Z",
          detailFreshness: { newestAt: null, coverage: "none" },
          coverage: "full-title-index",
          requestId: "00000000-0000-4000-8000-000000000097",
        }),
      });
    });

    await page.goto("/en/discover?layout=list&page=2");
    await expect(
      page.getByRole("heading", { name: "Restored first-page game" }),
    ).toBeVisible();
    await expect(
      page.getByText(/the game list changed while you were browsing/i),
    ).toBeVisible();
    expect(new URL(page.url()).searchParams.get("page")).toBeNull();
    expect(firstPageRequests).toBe(2);
  });

  test("quick log validates, saves once, and updates history", async ({
    page,
  }) => {
    await page.goto("/en/plays/new?game=163412");
    await expect(page.getByLabel("Game *").first()).toHaveValue("163412");
    await page.getByRole("button", { name: "Save play", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Play saved" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "View play" }).click();
    await expect(
      page.getByText("Patchwork", { exact: true }).first(),
    ).toBeVisible();
  });

  test("public profile HTML excludes private play and library fields", async ({
    page,
  }) => {
    const response = await page.goto("/en/u/anya-plays");
    expect(response?.status()).toBe(200);
    const html = await page.content();
    expect(html).not.toContain("Completed a mountain corridor");
    expect(html).not.toContain("private_note");
    expect(html).not.toContain("personalRating");
    await expect(
      page.getByRole("heading", { level: 1, name: "Anya" }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Taste shelf", { exact: true }),
    ).toBeVisible();
  });

  test("public profile can be downloaded as a privacy-safe social PNG", async ({
    page,
  }) => {
    await page.goto("/en/u/anya-plays");
    await page.getByRole("button", { name: "Share profile" }).click();
    await expect(
      page.getByRole("heading", { name: "Invite your next game group" }),
    ).toBeVisible();

    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Download favorite games card (PNG)" })
      .click();
    const artifact = await download;
    expect(artifact.suggestedFilename()).toBe("anya-plays-favorite-games.png");

    const response = await page.request.get(
      "/api/profiles/anya-plays/share-card",
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    expect(response.headers()["cache-control"]).toContain("private");
    const bytes = await response.body();
    expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(bytes.toString("utf8")).not.toContain("private_note");
    expect(bytes.toString("utf8")).not.toContain("personalRating");
  });

  test("recommendations explain, hide, undo, and save a suggestion", async ({
    page,
  }) => {
    await page.goto("/en/recommendations", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { level: 1, name: "Games you may enjoy" }),
    ).toBeVisible();

    const cards = page.getByRole("article");
    await expect(cards.first().getByText("Why this game?")).toBeVisible();
    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThan(1);

    const hiddenTitle = (
      await cards.first().getByRole("heading").textContent()
    )?.trim();
    expect(hiddenTitle).toBeTruthy();
    await cards
      .first()
      .getByRole("button", { name: /Not interested/ })
      .click();
    await expect(page.getByText("Recommendation hidden.")).toBeVisible();
    await expect(cards).toHaveCount(initialCount - 1);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(cards).toHaveCount(initialCount);
    await expect(
      page.getByRole("heading", { name: hiddenTitle! }),
    ).toBeVisible();

    const savedTitle = (
      await cards.nth(1).getByRole("heading").textContent()
    )?.trim();
    expect(savedTitle).toBeTruthy();
    const savedCard = cards.filter({
      has: page.getByRole("heading", { name: savedTitle!, exact: true }),
    });
    const savedHref = await savedCard
      .getByRole("link", { name: savedTitle!, exact: true })
      .first()
      .getAttribute("href");
    const savedGameId = Number(savedHref?.split("/").at(-1));
    expect(savedGameId).toBeGreaterThan(0);
    await savedCard.getByRole("button", { name: /Want to play/ }).click();
    await expect(savedCard).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate((gameId) => {
          const value = window.localStorage.getItem("meeplemate-demo-v1");
          if (!value) return false;
          const parsed = JSON.parse(value) as {
            library?: Array<{ gameId: number }>;
          };
          return (
            parsed.library?.some((entry) => entry.gameId === gameId) ?? false
          );
        }, savedGameId),
      )
      .toBe(true);

    await page.goto("/en/library");
    await expect(
      page.getByText(savedTitle!, { exact: true }).first(),
    ).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(
      page.getByText(savedTitle!, { exact: true }).first(),
    ).toBeVisible();
  });

  test("discover page has no serious axe violations", async ({ page }) => {
    await page.goto("/en/discover", { waitUntil: "networkidle" });
    await page.getByRole("searchbox", { name: "Game title" }).fill("Azul");
    await expect(page.getByText("Azul", { exact: true }).first()).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.filter((item) =>
        ["critical", "serious"].includes(item.impact ?? ""),
      ),
    ).toEqual([]);
  });
});

function discoveryItem(bggId: number, primaryName: string) {
  return {
    bggId,
    type: "boardgame",
    primaryName,
    yearPublished: 2026,
    thumbnailUrl: null,
    imageUrl: null,
    minPlayers: null,
    maxPlayers: null,
    minPlaytimeMinutes: null,
    maxPlaytimeMinutes: null,
    bggRating: null,
    complexityWeight: null,
    categories: [],
    mechanics: [],
    bggUrl: `https://boardgamegeek.com/boardgame/${bggId}`,
    gameRank: null,
    averageRating: null,
    detailAvailable: false,
  };
}
