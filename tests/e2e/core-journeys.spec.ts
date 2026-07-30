import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("core member journeys", () => {
  test("search calls the backend and status persists into the library", async ({
    page,
  }) => {
    await page.goto("/en/discover", { waitUntil: "networkidle" });
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes("/api/catalog/search") &&
        response.status() === 200,
    );
    await page.getByRole("searchbox", { name: "Game title" }).fill("Azul");
    const response = await responsePromise;
    const payload = (await response.json()) as {
      data: {
        games: Array<{
          primaryName: string;
          categories: Array<{ name: string }>;
        }>;
      };
    };
    expect(payload.data.games[0]?.primaryName).toBe("Azul");
    expect(payload.data.games[0]?.categories.length).toBeGreaterThan(0);

    const result = page
      .getByRole("article")
      .filter({ hasText: "Azul" })
      .first();
    await expect(result).toBeVisible();
    await expect(page.locator('img[alt="Powered by BGG"]')).toBeVisible();
    await expect(
      page.getByRole("link", { name: "View original on BoardGameGeek" }),
    ).toHaveAttribute("href", "https://boardgamegeek.com");
    await result.getByRole("button", { name: /Want to play/ }).click();
    await expect(
      result.getByRole("button", { name: /Want to play/ }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/en/library");
    await expect(page.getByText("Azul", { exact: true }).first()).toBeVisible();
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
      page.getByRole("heading", { name: "Check what you are sharing" }),
    ).toBeVisible();

    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Download social card (PNG)" })
      .click();
    const artifact = await download;
    expect(artifact.suggestedFilename()).toBe("anya-plays-boardgame-taste.png");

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
    await page.reload();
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
