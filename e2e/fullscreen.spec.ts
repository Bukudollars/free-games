import { expect, test } from "@playwright/test";

test("the dashboard launches only Hex Tactics and restores focus after fullscreen", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("button")).toHaveCount(1);
  const launch = page.getByRole("button", { name: "Play now" });
  await launch.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Hex Tactics" });
  await dialog.getByRole("button", { name: "Enter fullscreen" }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect
    .poll(() =>
      dialog.evaluate((d) => d.clientHeight === innerHeight && d.clientWidth === innerWidth),
    )
    .toBe(true);
  await dialog.getByRole("button", { name: "Exit fullscreen" }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(launch).toBeFocused();
});
