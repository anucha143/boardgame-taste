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
    await expect(
      page.getByRole("region", { name: "BoardgameTaste feature preview" }),
    ).toBeVisible();
    await expect(page.getByText("Anya · @anya-plays")).toHaveCount(0);
    await expect(
      page.locator('img[src^="https://cf.geekdo-images.com/"]').first(),
    ).toBeVisible();
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByLabel("Language")).toHaveCount(0);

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

  test("guided onboarding offers five characters and reaches mechanic ranking", async ({
    page,
  }) => {
    await page.goto("/en/onboarding");
    const avatarNames = [
      "Red panda host",
      "Capybara strategist",
      "Otter explorer",
      "Owl thinker",
      "Tuxedo cat host",
    ];
    for (const name of avatarNames) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }

    await page.getByRole("button", { name: "Capybara strategist" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", { name: "Choose 3–5 games you enjoy" }),
    ).toBeVisible();

    await page.locator('button[aria-pressed="false"]').first().click();
    await expect(page.getByText("3 favorite games selected")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", { name: "Rank the mechanics you like" }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Ranked mechanics" }),
    ).toBeVisible();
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
    await expect(page.getByText(/Use at least 8 characters/)).toHaveCount(0);
    await expect(
      page.getByRole("checkbox", { name: /at least 18/i }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Create profile" }).click();
    await expect(page).toHaveURL(/\/en\/auth\/sign-up$/);
    await expect(
      page.getByRole("heading", { name: "Create your player profile" }),
    ).toBeVisible();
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
    await expect(page.getByText(/Use at least 8 characters/)).toBeVisible();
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
  });

  test("skip link is the first keyboard destination", async ({ page }) => {
    await page.goto("/en");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("feature carousel wraps with keyboard and fits the viewport", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");

    const carousel = page.getByRole("region", {
      name: "BoardgameTaste feature preview",
    });
    const next = carousel.getByRole("button", { name: "Next preview" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(
      carousel.getByRole("heading", { name: "Show your board game taste" }),
    ).toBeVisible();

    await next.click();
    await expect(
      carousel.getByRole("heading", { name: "Share the games you own" }),
    ).toBeVisible();
    await next.click();
    await expect(
      carousel.getByRole("heading", { name: "Find a game for tonight" }),
    ).toBeVisible();

    await carousel
      .getByRole("button", {
        name: "Show preview: Show your board game taste",
      })
      .click();
    await expect(
      carousel.getByRole("heading", { name: "Show your board game taste" }),
    ).toBeVisible();
    await expect(
      carousel.locator('img[src*="__small/"]').first(),
    ).toBeVisible();

    const activeDot = carousel.getByRole("button", {
      name: "Show preview: Show your board game taste",
    });
    await expect(activeDot).toHaveCSS("transition-property", "none");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
