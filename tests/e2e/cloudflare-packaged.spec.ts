import { expect, test } from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

test("filtered catalog explains incomplete details and clearing restores full coverage", async ({
  page,
}) => {
  await page.route("**/api/catalog/discover?**", async (route) => {
    const filtered = new URL(route.request().url()).searchParams.has(
      "category",
    );

    await route.fulfill({
      json: {
        items: [],

        pageInfo: { nextCursor: null, hasNextPage: false },

        resultCount: filtered ? 0 : 179619,

        catalogSnapshotAt: "2026-08-09T00:00:00.000Z",

        detailFreshness: { newestAt: null, coverage: "none" },

        coverage: filtered ? "hydrated-subset" : "full-title-index",

        requestId: "00000000-0000-4000-8000-000000000099",
      },
    });
  });

  await page.goto("/en/discover/?category=Adventure");

  await expect(page.getByRole("note")).toContainText("not the total number");

  await expect(
    page.getByText("0 matches in games with known details", { exact: true }),
  ).toBeVisible();

  await expect(
    page.getByText("No matches in the available details yet", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Remove Category filter", exact: true }).click();

  await expect(page.getByRole("note")).toHaveCount(0);

  await expect(
    page.getByText("Explore all games", { exact: true }),
  ).toBeVisible();
});

test("packaged landing hydrates once and keeps the carousel responsive", async ({
  page,
}) => {
  const consoleProblems: string[] = [];

  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      consoleProblems.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.emulateMedia({ reducedMotion: "reduce" });

  await page.goto("/en/");

  await expect(page.getByRole("banner")).toHaveCount(1);

  await expect(page.locator("#landing-actions-static-root")).toHaveCount(1);

  await expect(page.locator("#landing-preview-static-root")).toHaveCount(1);

  await expect(
    page.getByRole("link", { name: "Create your profile" }),
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: "Profile", exact: true }),
  ).toHaveCount(0);

  const carousel = page.getByRole("region", {
    name: "BoardgameTaste feature preview",
  });

  const next = carousel.getByRole("button", { name: "Next preview" });

  await next.focus();

  await page.keyboard.press("Enter");

  await expect(
    carousel.getByRole("heading", { name: "Show your board game taste" }),
  ).toBeVisible();

  await expect(carousel.locator('img[src*="__small/"]').first()).toBeVisible();

  await next.click();

  await expect(
    carousel.getByRole("heading", { name: "Share the games you own" }),
  ).toBeVisible();

  await next.click();

  await expect(
    carousel.getByRole("heading", { name: "Find a game for tonight" }),
  ).toBeVisible();

  const tasteDot = carousel.getByRole("button", {
    name: "Show preview: Show your board game taste",
  });

  await tasteDot.click();

  await expect(tasteDot).toHaveCSS("transition-property", "none");

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  expect(consoleProblems).toEqual([]);
});

test("packaged auth keeps password guidance in account creation", async ({
  page,
}) => {
  await page.goto("/en/auth/sign-in/");

  await expect(page.getByText(/Use at least 8 characters/)).toHaveCount(0);

  await page.goto("/en/auth/sign-up/");

  await expect(page.getByText(/Use at least 8 characters/)).toBeVisible();

  await expect(
    page.getByRole("checkbox", { name: /I agree to and acknowledge/i }),
  ).toBeVisible();
});

test("packaged OAuth correlates its callback and shows provider-specific errors", async ({
  page,
}) => {
  let callbackHref = "";

  await page.route(
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/auth\/v1\/authorize(?:\?|$)/,

    async (route) => {
      const authorizeUrl = new URL(route.request().url());

      const redirectTo = authorizeUrl.searchParams.get("redirect_to");

      callbackHref = redirectTo ?? "";

      await route.abort();
    },
  );

  await page.goto("/en/auth/sign-in/");

  await page.getByRole("button", { name: "Google" }).click();

  await expect

    .poll(() =>
      callbackHref
        ? new URL(callbackHref).searchParams.get("sb_flow_id")
        : null,
    )

    .toMatch(/^[A-Za-z0-9_-]{8,64}$/);

  const callbackUrl = new URL(callbackHref);

  expect(callbackUrl.pathname).toBe("/en/auth/callback");

  expect(callbackUrl.searchParams.get("provider")).toBe("google");

  await page.goto("/en/auth/sign-up/?error=invalid_or_expired&provider=google");

  await expect(
    page.getByText(
      "That connected-account sign-in is unavailable right now. Try another method.",
    ),
  ).toBeVisible();

  await expect(page.getByText("This sign-in link has expired.")).toHaveCount(0);
});

test("profile sharing accepts a personal invitation and fits a narrow screen", async ({
  page,
}) => {
  await page.route("**/api/profiles/share-test", (route) =>
    route.fulfill({
      json: {
        data: {
          username: "share-test",

          displayName: "Share Test",

          bio: "Board game nights",

          visibility: "public",

          favoriteMechanics: [],

          favoriteCategories: [],

          recentPlays: [],

          games: Array.from({ length: 9 }, (_, index) => 900123 + index).map((id) => ({
            bggId: id,
            title: `Game ${id}`,
            year: 2026,
            pinned: false,
            statuses: ["favorite"],
          })),
        },
      },
    }),
  );

  await page.route("**/api/catalog/games/*", (route) => {
    const id = Number(route.request().url().split("/").at(-1));

    return route.fulfill({
      json: {
        data: {
          bggId: id,
          primaryName: `Game ${id}`,
          yearPublished: 2026,
          minPlayers: 2,
          maxPlayers: 4,
          minPlaytimeMinutes: 30,
          maxPlaytimeMinutes: 60,
          bggRating: 7,
          complexityWeight: 2,
          categories: [],
          mechanics: [],
          imageUrl: null,
          thumbnailUrl: null,
        },
      },
    });
  });

  // The local asset server has no Worker rewrites; serve the same auto shell.

  await page.route("**/en/u/share-test/", async (route) => {
    const shell = await page.request.get("/index.html");

    await route.fulfill({ response: shell });
  });

  await page.goto("/en/u/share-test/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("collector-profile.png"), fullPage: true });

  await page

    .getByRole("button", { name: "Share profile", exact: true })

    .click();

  const invitation = page.getByRole("textbox", {
    name: "Your invitation (optional)",
  });

  await invitation.fill("Join our game night this Friday!");

  await expect(invitation).toHaveValue("Join our game night this Friday!");

  await expect(
    page.getByRole("button", { name: "Copy invitation + link" }),
  ).toBeVisible();

  await expect(
    page.getByRole("textbox", { name: "Profile link", exact: true }),
  ).toHaveValue(/share-test/);

  await page.getByText("Choose games - 9/9 selected", { exact: true }).click();

  await page
    .getByRole("checkbox", { name: "Game 900124", exact: true })
    .uncheck();

  await expect(
    page.getByText("Choose games - 8/9 selected", { exact: true }),
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: /Download favorite games/ }),
  ).toBeEnabled();

  const dialog = page.getByRole("dialog");
  await page.getByRole("checkbox", { name: "Game 900124", exact: true }).check();
  await expect(page.getByRole("button", { name: /Download favorite games/ })).toBeEnabled();
  const pngDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download favorite games/ }).click();
  const png = await pngDownload;
  await png.saveAs(test.info().outputPath("nine-games.png"));


  const accessibility = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .analyze();

  expect(
    accessibility.violations.filter(
      (item) => item.impact === "serious" || item.impact === "critical",
    ),
  ).toEqual([]);

  await dialog.screenshot({ path: test.info().outputPath("share-dialog.png") });

  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
});

test("category browser supports keyboard search on desktop and mobile", async ({
  page,
}) => {
  await page.route("**/api/catalog/discover?**", (route) =>
    route.fulfill({
      json: {
        items: [
          {
            bggId: 900125,
            type: "boardgame",
            primaryName: "Category Test",
            yearPublished: 2026,
            thumbnailUrl: null,
            imageUrl: null,
            bggUrl: "https://boardgamegeek.com/boardgame/900125",
            minPlayers: 2,
            maxPlayers: 4,
            minPlaytimeMinutes: 30,
            maxPlaytimeMinutes: 60,
            bggRating: 7,
            complexityWeight: 2,
            categories: [
              { bggId: 1010, name: "Fantasy" },
              { bggId: 1002, name: "Card Game" },
            ],
            mechanics: [],
            gameRank: 1000,
            averageRating: 7,
            detailAvailable: true,
          },
        ],

        pageInfo: { nextCursor: null, hasNextPage: false },

        resultCount: 0,

        catalogSnapshotAt: "2026-09-09T00:00:00Z",

        detailFreshness: { newestAt: null, coverage: "none" },

        coverage: "full-title-index",

        requestId: "00000000-0000-4000-8000-000000000099",
      },
    }),
  );

  await page.goto("/en/discover/");

  const trigger = page.getByRole("button", {
    name: "All available categories",
  });

  await trigger.focus();

  await page.keyboard.press("Enter");

  await page

    .getByRole("searchbox", { name: "Search categories" })

    .fill("Fantasy");

  await page

    .getByRole("dialog")

    .getByRole("button", { name: "Fantasy", exact: true })

    .click();

  await expect(page).toHaveURL(/category=Fantasy/);

  await expect(page.getByRole("dialog")).toHaveCount(0);
});
