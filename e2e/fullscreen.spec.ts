import { expect, test } from "@playwright/test";

test("every game can enter and exit fullscreen without closing", async ({ page }) => {
  await page.goto("/");
  const games = page.getByRole("article").getByRole("heading");
  await expect(games.first()).toBeVisible();
  const names = await games.allTextContents();
  const dialog = page.getByRole("dialog");
  for (const name of names) {
    await games.filter({ hasText: name }).click();
    await dialog.getByRole("button", { name: "Enter fullscreen" }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    await expect
      .poll(() =>
        dialog.evaluate((d) => d.clientHeight === innerHeight && d.clientWidth === innerWidth),
      )
      .toBe(true);
    await dialog.getByRole("button", { name: "Exit fullscreen" }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
    await expect(dialog).toHaveAccessibleName(name);
    await dialog.getByRole("button", { name: "Close" }).click();
  }
});

test("Solitaire stays playable when native fullscreen is unavailable", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await page.goto("/");
  await page.getByRole("heading", { name: "Solitaire" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Drag cards");
  await dialog.getByRole("button", { name: "Enter fullscreen" }).click();
  await expect(dialog).toHaveAttribute("data-fullscreen", "true");
  await dialog.locator("canvas").click({ position: { x: 30, y: 40 } });
  await expect(dialog).toContainText("1 move");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveAttribute("data-fullscreen", "false");
  await expect(dialog).toContainText("1 move");
});
