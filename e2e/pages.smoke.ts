import { expect, test } from "@playwright/test";

test("Pages loads the full scene and plays a turn without the API", async ({ page, baseURL }) => {
  const problems: string[] = [];
  const assets = new Set<string>();
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || /using fallback|portraits unavailable/i.test(message.text()))
      problems.push(message.text());
  });
  page.on("requestfailed", (request) => problems.push(request.url()));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol === "blob:" || url.protocol === "data:") return;
    if (!url.href.startsWith(baseURL ?? "") || /\/api\//.test(url.pathname))
      problems.push(url.href);
  });
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(response.url());
    if (/\.(glb|gltf|bin|png)$/.test(response.url())) assets.add(response.url());
  });

  // An initiative seed alone keeps the real models, portraits and animations enabled.
  await page.goto("./?seed=4480");
  await expect(page.getByRole("heading", { name: "Hex Tactics" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await page.getByTestId("hex-launch").press("Enter");
  await page.getByTestId("hex-start-wave").click();
  expect(assets.size).toBe(23);
  const models = [...assets]
    .filter((url) => url.endsWith(".glb"))
    .map((url) => new URL(url).pathname.split("/").pop()?.split("-")[0]);
  expect(models.sort()).toEqual(["Downtown", "Mannequin_F", "UAL1_Standard", "UAL2_Standard"]);
  await expect(page.getByTestId("hex-turn").locator("img")).toHaveCount(1);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.getByTestId("hex-board")).toBeInViewport();
    await expect(page.getByTestId("hex-end-turn")).toBeInViewport();
    await expect
      .poll(() => page.getByTestId("hex-dialog").evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBe(0);
  }
  const fighter = page.getByTestId("hex-unit-0");
  await fighter.click();
  await page.getByTestId("hex-action-raiseShield").click();
  await expect(fighter).toHaveAccessibleName(/2 of 3 AP, shield raised/);
  await page.getByTestId("hex-end-turn").click();
  await expect(page.getByTestId("hex-log")).toContainText("Imp 1 moved");
  expect(problems).toEqual([]);
});

test("Pages fits desktop, tablet and mobile viewports", async ({ page }) => {
  await page.goto("./");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.getByTestId("hex-launch")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.getByRole("button", { name: /Switch to light/ }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /Switch to dark/ })).toBeVisible();
});
