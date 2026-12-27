import { expect, test } from "@playwright/test";

test.describe("Full-stack system", () => {
  test("settings renders all services online", async ({ page }) => {
    await page.goto("/settings");

    await expect(page.getByRole("heading", { name: "System Status" })).toBeVisible();

    await expect(page.getByText("online", { exact: true })).toHaveCount(3);
  });

  test("health API returns a successful response", async ({ request }) => {
    const response = await request.get("/api/health");

    expect(response.status()).toBe(200);
    expect(response.headers()["x-request-id"]).toBeTruthy();

    expect(await response.json()).toMatchObject({
      status: "ok",
      service: "backend",
    });
  });

  test("database readiness API reports connected", async ({ request }) => {
    const response = await request.get("/api/ready");

    expect(response.status()).toBe(200);

    expect(await response.json()).toMatchObject({
      status: "ok",
      service: "backend",
      database: "connected",
    });
  });

  test("refresh triggers both API requests", async ({ page }) => {
    await page.goto("/settings");

    await expect(page.getByText("online", { exact: true })).toHaveCount(3);

    const [health, readiness] = await Promise.all([
      page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/health" &&
          response.request().method() === "GET",
      ),
      page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/ready" &&
          response.request().method() === "GET",
      ),
      page.getByRole("button", { name: "Refresh" }).click(),
    ]);

    expect(health.status()).toBe(200);
    expect(readiness.status()).toBe(200);

    await expect(page.getByText("online", { exact: true })).toHaveCount(3);
  });

  test("navigation and direct page reload work", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "Settings" }).click();

    await expect(page).toHaveURL(/\/settings$/);

    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();

    await page.reload();

    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();

    await expect(page.getByRole("heading", { name: "All games" })).toBeVisible();
  });

  test("mobile dashboard has no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({
      width: 390,
      height: 844,
    });

    await page.goto("/");

    await expect(page.getByRole("heading", { name: "All games" })).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );

    expect(hasOverflow).toBe(false);
  });
});
test("save, launch and revisit a game", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("Snake");
  await page.getByRole("button", { name: "Favorite Pixel Snake" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("heading", { name: "Pixel Snake" }).click();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("dialog")).toContainText("Score");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Recent" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("featured game fits a tablet screen", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Play now" })).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(768);
});

test("Solitaire draws, undoes and starts a fresh deal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Cards", exact: true }).click();
  await page.getByRole("heading", { name: "Solitaire" }).click();
  const dialog = page.getByRole("dialog", { name: "Solitaire" });
  await expect(dialog).toContainText("Drag cards");
  const canvas = dialog.locator("canvas");
  await canvas.click({ position: { x: 30, y: 40 } });
  await expect(dialog).toContainText("1 move");
  await dialog.getByRole("button", { name: "Undo" }).click();
  await expect(dialog).toContainText("0 moves");
  await canvas.press("ArrowRight");
  await canvas.press("Enter");
  await expect(dialog).toContainText("1 move");
  await dialog.getByRole("button", { name: "New deal" }).click();
  await expect(dialog).toContainText("0 moves");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("Solitaire remembers the draw count and deals three cards per move", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("heading", { name: "Solitaire" });
  await open.click();
  const three = page.getByRole("button", { name: "Draw 3 cards" });
  await three.click();
  await page.reload();
  await open.click();
  await expect(three).toHaveAttribute("aria-pressed", "true");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Drag cards");
  const canvas = dialog.locator("canvas");
  const fan = () =>
    canvas.evaluate(
      (el) => (el as HTMLCanvasElement).getContext("2d")?.getImageData(401, 30, 1, 1).data[3],
    );
  await canvas.click({ position: { x: 30, y: 40 } });
  await expect.poll(fan).toBe(255);
  await dialog.getByRole("button", { name: "Undo" }).click();
  await expect.poll(fan).toBe(0);
});

test("Rune Arena resolves hero and enemy turns and restarts after victory", async ({ page }) => {
  // Rendering a complete battle on software WebGL can take about a minute.
  test.slow();
  await page.goto("/");
  await page.getByRole("heading", { name: "Rune Arena" }).click();
  const dialog = page.getByRole("dialog", { name: "Rune Arena" });
  const imp = dialog.getByRole("button", { name: "Attack Imp" });
  const brute = dialog.getByRole("button", { name: "Attack Brute" });
  for (let i = 0; i < 3; i++) await imp.click();
  await expect(dialog).toContainText("Round 2");
  await expect(dialog).toContainText("14 HP");
  await imp.click();
  await expect(imp).toBeDisabled();
  for (let i = 0; i < 5; i++) await brute.click();
  await expect(dialog).toContainText("Victory");
  await dialog.getByRole("button", { name: "Play again" }).click();
  await expect(dialog).toContainText("Round 1");
  await expect(imp).toBeEnabled();
});

test("restarting Rune Arena cancels an attack in progress", async ({ page }) => {
  // This also loads the full 3D scene and runs combat animations.
  test.slow();
  await page.goto("/");
  await page.getByRole("heading", { name: "Rune Arena" }).click();
  const dialog = page.getByRole("dialog", { name: "Rune Arena" });
  const attack = dialog.getByRole("button", { name: "Attack Brute" });
  await attack.click();
  await expect(attack).toBeDisabled();
  await dialog.getByRole("button", { name: "Restart battle" }).click();
  await dialog.getByRole("button", { name: "Attack Imp" }).click();
  await expect(dialog).toContainText("Mage’s turn");
  await expect(dialog).toContainText("65 HP");
  await expect(dialog).toContainText("34 HP");
});

test("Rune Arena shows the loading artwork until the arena is ready", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/lib/arena.ts*", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/");
  await page.getByRole("heading", { name: "Rune Arena" }).click();
  const dialog = page.getByRole("dialog", { name: "Rune Arena" });
  try {
    await expect(dialog.getByRole("status")).toHaveText("Loading arena…");
    await expect(dialog.locator("img")).toHaveJSProperty("naturalWidth", 1672);
    await expect(dialog.getByRole("button", { name: "Attack Imp" })).toBeHidden();
  } finally {
    release();
  }
  await expect(dialog.getByRole("button", { name: "Attack Imp" })).toBeEnabled({ timeout: 30000 });
  await expect(dialog.getByRole("status")).toBeHidden();
});
