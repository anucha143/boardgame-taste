import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const memberRoutes = [
  "/en/home",
  "/en/recommendations",
  "/en/library",
  "/en/plays/new",
  "/en/settings",
  "/en/profile",
] as const;

test("member pages have clean critical accessibility and heading structure", async ({
  page,
}) => {
  for (const route of memberRoutes) {
    await page.goto(route);
    const activeMain = page.locator("main:visible");
    await expect(activeMain).toHaveCount(1);
    await expect(
      activeMain.locator("h1"),
      `${route} should have one page heading`,
    ).toHaveCount(1);

    const results = await new AxeBuilder({ page }).analyze();
    const blockers = results.violations.filter((violation) =>
      ["critical", "serious"].includes(violation.impact ?? ""),
    );

    expect(blockers, `${route}\n${JSON.stringify(blockers, null, 2)}`).toEqual(
      [],
    );
  }
});

test("reduced-motion preference suppresses long-running motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");

  const longRunningMotion = await page.evaluate(() => {
    const longestDuration = (durations: string) =>
      Math.max(
        ...durations.split(",").map((duration) => {
          const value = Number.parseFloat(duration);
          return duration.trim().endsWith("ms") ? value / 1000 : value;
        }),
      );

    return [...document.querySelectorAll<HTMLElement>("*")]
      .map((element) => {
        const style = getComputedStyle(element);
        return {
          tag: element.tagName,
          animationDuration: longestDuration(style.animationDuration),
          animationIterations: style.animationIterationCount,
          transitionDuration: longestDuration(style.transitionDuration),
        };
      })
      .filter(
        ({ animationDuration, animationIterations, transitionDuration }) =>
          animationDuration > 0.001 ||
          animationIterations === "infinite" ||
          transitionDuration > 0.001,
      );
  });

  expect(longRunningMotion).toEqual([]);
});
