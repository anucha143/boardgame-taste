import { expect, test } from "@playwright/test";

test("settings sections and destructive dialog work entirely from the keyboard", async ({
  page,
}) => {
  await page.goto("/en/settings");

  const preferences = page.getByRole("button", { name: "Preferences" });
  await preferences.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 2, name: "Preferences" }),
  ).toBeVisible();

  const account = page.getByRole("button", { name: "Account", exact: true });
  await account.focus();
  await page.keyboard.press("Space");

  const deleteButton = page.getByRole("button", { name: "Delete my account" });
  await deleteButton.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("alertdialog", { name: "Delete account" });
  await expect(dialog).toBeVisible();

  for (let step = 0; step < 5; step += 1) {
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const dialogElement = document.querySelector('[role="alertdialog"]');
          return Boolean(
            dialogElement &&
            document.activeElement &&
            dialogElement.contains(document.activeElement),
          );
        }),
      )
      .toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(deleteButton).toBeFocused();
});

test("recommendation actions expose visible keyboard focus and remain reversible", async ({
  page,
}) => {
  await page.goto("/en/recommendations");
  const firstCard = page.getByRole("article").first();
  const hideButton = firstCard.getByRole("button", { name: /Not interested/ });

  await hideButton.focus();
  const focusIndicator = await hideButton.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
      boxShadow: style.boxShadow,
    };
  });
  expect(
    (focusIndicator.outlineStyle !== "none" &&
      focusIndicator.outlineWidth >= 2) ||
      focusIndicator.boxShadow !== "none",
  ).toBe(true);

  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Recommendation hidden");

  const undo = page.getByRole("button", { name: "Undo" });
  await undo.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("status")).toBeHidden();
});
