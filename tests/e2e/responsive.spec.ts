import { expect, test } from "@playwright/test";

test("core pages do not overflow at 320px", async ({ page }) => {
  for (const route of [
    "/en",
    "/en/discover",
    "/en/home",
    "/en/recommendations",
    "/en/plays/new",
    "/en/settings",
    "/en/u/anya-plays",
  ]) {
    await page.goto(route);
    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.scrollWidth, route).toBeLessThanOrEqual(
      dimensions.clientWidth,
    );
  }
});

test("essential pages remain usable with text resized to 200%", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });

  for (const route of [
    "/en",
    "/en/home",
    "/en/recommendations",
    "/en/settings",
  ]) {
    await page.goto(route);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });

    const audit = await page.evaluate(() => {
      const clipped = [
        ...document.querySelectorAll<HTMLElement>(
          "a, button, input, select, textarea, h1, h2, h3",
        ),
      ]
        .filter((element) => element.getClientRects().length > 0)
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return box.left < -1 || box.right > window.innerWidth + 1;
        })
        .map((element) => element.outerHTML.slice(0, 180));

      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        clipped,
        overflowing: [...document.querySelectorAll<HTMLElement>("body *")]
          .filter((element) => element.getClientRects().length > 0)
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return box.left < -1 || box.right > window.innerWidth + 1;
          })
          .slice(0, 10)
          .map((element) => ({
            tag: element.tagName,
            className: element.className,
            text: element.textContent?.trim().slice(0, 80),
            rect: element.getBoundingClientRect().toJSON(),
          })),
      };
    });

    expect(
      audit.scrollWidth,
      `${route}\n${JSON.stringify(audit.overflowing, null, 2)}`,
    ).toBeLessThanOrEqual(audit.clientWidth);
    expect(audit.clipped, route).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
    });
  }
});
