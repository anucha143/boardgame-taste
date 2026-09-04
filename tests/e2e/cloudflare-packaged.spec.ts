import { expect, test } from "@playwright/test";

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
    "https://boardgametaste-ci.supabase.co/auth/v1/authorize**",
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
