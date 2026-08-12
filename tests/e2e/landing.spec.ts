import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("English-only landing", () => {
  test("default landing has clean critical accessibility and semantic structure", async ({
    page,
  }) => {
    const consoleProblems: string[] = [];
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) {
        consoleProblems.push(`${message.type()}: ${message.text()}`);
      }
    });

    const response = await page.goto("/");
    expect(response?.headers()["content-security-policy"]).toContain(
      "default-src 'self'",
    );
    await expect(page).toHaveURL(/\/en$/);
    await expect(page).toHaveTitle(/BoardgameTaste/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Find the right board game for your group",
      }),
    ).toBeVisible();
    await expect(page.getByText(/Anya|anya-plays/)).toHaveCount(0);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByLabel("Language")).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en$/,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /Find board games your group will love/,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/en\/opengraph-image/,
    );
    await expect(
      page.locator('script[type="application\/ld\+json"]'),
    ).toHaveCount(1);
    const cascadiaCover = page.locator('img[src*="pic5100691"]').last();
    await expect(cascadiaCover).toBeVisible();
    await expect
      .poll(() =>
        cascadiaCover.evaluate(
          (image) =>
            image instanceof HTMLImageElement &&
            image.complete &&
            image.naturalWidth > 0,
        ),
      )
      .toBe(true);

    const results = await new AxeBuilder({ page }).analyze();
    const blockers = results.violations.filter((violation) =>
      ["critical", "serious"].includes(violation.impact ?? ""),
    );
    expect(blockers, JSON.stringify(blockers, null, 2)).toEqual([]);
    expect(consoleProblems).toEqual([]);
  });

  test("legacy Thai links redirect to the matching English page", async ({
    page,
  }) => {
    await page.goto("/th/discover");
    await expect(page).toHaveURL(/\/en\/discover$/);
  });

  test("sign-in and account creation are separate, age-neutral flows", async ({
    page,
  }) => {
    await page.goto("/en/auth/sign-in");
    await expect(
      page.getByRole("heading", {
        name: "Sign in to BoardgameTaste",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Email link", exact: true }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Facebook" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "X", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("checkbox", { name: /at least 18/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/Use at least 8 characters/i)).toHaveCount(0);
    await page.getByRole("link", { name: "Create profile" }).click();
    await expect(page).toHaveURL(/\/en\/auth\/sign-up$/);
    await expect(
      page.getByRole("heading", { name: "Create your player profile" }),
    ).toBeVisible();
    await expect(page.getByText("Choose a game with confidence")).toHaveCount(
      1,
    );
    await expect(
      page.getByText("Keep every game and play together"),
    ).toHaveCount(1);
    await expect(
      page.getByRole("checkbox", {
        name: /I agree to and acknowledge/i,
      }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Facebook" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "X", exact: true }),
    ).toBeVisible();
    const consentAfterConfirmation = await page
      .locator("form")
      .evaluate((form) => {
        const confirmation = form.querySelector(
          "#sign-up-password-confirmation",
        );
        const consent = form.querySelector('input[type="checkbox"]');
        return Boolean(
          confirmation &&
          consent &&
          confirmation.compareDocumentPosition(consent) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });
    expect(consentAfterConfirmation).toBe(true);
    await expect(
      page.getByRole("checkbox", { name: /at least 18/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/Use at least 8 characters/i)).toBeVisible();
  });

  test("public SEO endpoints list real routes without demo profiles", async ({
    page,
  }) => {
    await page.goto("/en/discover");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en\/discover$/,
    );

    await page.goto("/en/auth/sign-in");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex, nofollow/,
    );

    const sitemap = await page.request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain("/en/discover");
    expect(sitemapBody).not.toContain("anya-plays");

    const socialImage = await page.request.get("/en/opengraph-image");
    expect(socialImage.ok()).toBe(true);
    expect(socialImage.headers()["content-type"]).toContain("image/png");

    const robots = await page.request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    const robotsBody = await robots.text();
    expect(robotsBody).toContain("/sitemap.xml");
    expect(robotsBody).toContain("/game-sitemaps/index.xml");
    expect(robotsBody).not.toContain("Disallow: /en/home");
  });

  test("skip link is the first keyboard destination", async ({ page }) => {
    await page.goto("/en");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });
});
