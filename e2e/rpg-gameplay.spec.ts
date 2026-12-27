import { expect, test } from "@playwright/test";

test("Rune Arena resolves hero and enemy turns and restarts after victory", async ({ page }) => {
  await page.goto("/?quality=ultra-low");
  await page.getByTestId("rpg-launch").click();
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

for (const [engine, query] of [
  ["webgl", "quality=ultra-low"],
  ["null", "testMode=true&engine=null"],
]) {
  test(`instant RPG turns, inspection and asset isolation (${engine})`, async ({ page }) => {
    const assets: string[] = [];
    page.on("request", (req) => {
      if (
        /\/(models|animations)\/|\/assets\/|\.(glb|gltf|bin|ktx2|dds)(\?|$)|rpg-load-screen/i.test(
          req.url(),
        )
      )
        assets.push(req.url());
    });
    await page.goto(`/?${query}&seed=123`);
    await page.getByTestId("rpg-launch").click();
    await expect(page.getByTestId("rpg-test-mode")).toBeVisible();
    await expect(page.getByTestId("rpg-attack-imp")).toBeEnabled();
    const snapshot = () => page.evaluate(() => window.__rpgTest?.getState());
    expect(await snapshot()).toMatchObject({ seed: 123, ready: true, actor: 0, engine });
    const canvas = page.getByTestId("rpg-canvas");
    await expect(canvas).toHaveAttribute("width", "320");
    if (engine === "webgl")
      expect(
        await canvas.evaluate(
          (el) => (el as HTMLCanvasElement).getContext("webgl2")?.getContextAttributes()?.antialias,
        ),
      ).toBe(false);
    await page.evaluate(() => {
      const state = window.__rpgTest?.getState();
      if (state) state.hp[0] = 0;
    });
    for (let i = 0; i < 3; i++) await page.getByTestId("rpg-attack-imp").click();
    await expect(page.getByTestId("rpg-heal")).toBeEnabled();
    expect(await snapshot()).toMatchObject({ hp: [14, 28, 32, 8, 65], actor: 0, round: 2 });
    await page.getByTestId("rpg-heal").click();
    await expect(page.getByTestId("rpg-hp-knight")).toContainText("38 HP");
    expect(await snapshot()).toMatchObject({ potions: 1, actor: 1 });
    await page.getByTestId("rpg-restart").click();
    expect(await snapshot()).toMatchObject({ potions: 2, actor: 0, round: 1 });
    await page.getByTestId("rpg-close").click();
    expect(await page.evaluate(() => "__rpgTest" in window)).toBe(false);
    expect(assets).toEqual([]);
  });
}

test("fullscreen contains scrolling and restores the page across native exits and close", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/?quality=ultra-low");
  const launch = page.getByTestId("rpg-launch");
  await launch.waitFor();
  await page.evaluate(() => window.scrollTo(0, 120));
  const scroll = () => page.evaluate(() => scrollY);
  await expect.poll(scroll).toBe(120);
  await launch.click();
  const dialog = page.getByTestId("rpg-dialog");
  const toggle = page.getByTestId("game-fullscreen");
  const native = () => page.evaluate(() => !!document.fullscreenElement);
  await page.getByTestId("rpg-attack-imp").click();
  for (const exit of ["button", "escape", "browser", "close"]) {
    await toggle.click();
    await expect.poll(native).toBe(true);
    await expect(dialog).toHaveAttribute("data-fullscreen", "true");
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
    await page.mouse.move(900, 460);
    await page.mouse.wheel(0, 650);
    await page.keyboard.press("PageDown");
    await expect.poll(scroll).toBe(120);
    if (exit === "button") await toggle.click();
    if (exit === "escape") await page.keyboard.press("Escape");
    if (exit === "browser") await page.evaluate(() => document.exitFullscreen());
    if (exit === "close") await page.getByTestId("rpg-close").click();
    await expect.poll(native).toBe(false);
    if (exit !== "close") {
      await expect(dialog).toHaveAttribute("data-fullscreen", "false");
      await expect(page.getByTestId("rpg-hp-imp")).toContainText("34 HP");
    }
    await expect.poll(scroll).toBe(120);
  }
  await expect(dialog).toHaveCount(0);
  await page.mouse.wheel(0, 500);
  await expect.poll(scroll).toBeGreaterThan(120);
});

test("arena projection and HUD resize together, including short modal exits", async ({ page }) => {
  await page.goto("/?testMode=true");
  await page.getByTestId("rpg-launch").click();
  await page.getByTestId("rpg-attack-imp").waitFor();
  const dialog = page.getByTestId("rpg-dialog");
  for (const [width, height] of [
    [1920, 1080],
    [2560, 1080],
    [1280, 720],
    [768, 1024],
    [390, 844],
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    for (const expanded of [true, false]) {
      await page.getByTestId("game-fullscreen").click();
      await expect(dialog).toHaveAttribute("data-fullscreen", String(expanded));
      await expect
        .poll(
          () =>
            dialog.evaluate((el, full) => {
              const canvas = el.querySelector("canvas");
              if (!canvas) return false;
              const rect = canvas.getBoundingClientRect();
              const bounds = el.getBoundingClientRect();
              const hud = el
                .querySelector('[data-testid="rpg-hp-knight"]')
                ?.getBoundingClientRect();
              if (
                !hud ||
                el.scrollHeight > el.clientHeight + 1 ||
                el.scrollWidth > el.clientWidth + 1
              )
                return false;
              const scale = Math.min(rect.width / 11.8, rect.height / 8.4);
              return (
                Math.abs(canvas.height - (canvas.width * rect.height) / rect.width) < 1 &&
                Math.abs(hud.x + hud.width / 2 - (rect.x + rect.width / 2 - 3.9 * scale)) < 1 &&
                Math.abs(hud.y - (rect.y + rect.height / 2 - 0.6 * scale)) < 1 &&
                rect.top >= bounds.top &&
                rect.bottom <= bounds.bottom &&
                (!full || rect.width >= innerWidth - 1)
              );
            }, expanded),
          { message: `${width}x${height} expanded=${expanded}` },
        )
        .toBe(true);
      await expect(page.getByTestId("rpg-heal")).toBeInViewport({ ratio: 1 });
    }
  }
});
