import { readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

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
  await expect(dialog).toContainText("Wizard’s turn");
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

test("full-quality arena matches the reference composition", async ({ page }, info) => {
  await page.goto("/");
  await page.getByTestId("rpg-launch").click();
  await expect(page.getByTestId("rpg-attack-imp")).toBeEnabled({ timeout: 60000 });
  await expect(page.getByTestId("rpg-test-mode")).toHaveCount(0);
  expect(await page.evaluate(() => "__rpgTest" in window)).toBe(false);
  await info.attach("full-quality.png", {
    body: await page.getByTestId("rpg-dialog").screenshot(),
    contentType: "image/png",
  });
  // Compare area averages to tolerate idle poses and randomized hair. Keep the
  // full-resolution screenshot in the report and only text in source control.
  const colors = await page.getByTestId("rpg-canvas").evaluate((el) => {
    const sample = document.createElement("canvas");
    sample.width = 30;
    sample.height = 18;
    const ctx = sample.getContext("2d");
    if (!ctx) throw Error("Canvas readback unavailable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(el as HTMLCanvasElement, 0, 0, 30, 18);
    return Array.from(ctx.getImageData(0, 0, 30, 18).data).filter((_, i) => i % 4 !== 3);
  });
  const reference = "e2e/rpg-colors.txt";
  if (process.env.UPDATE_RPG_REFERENCE === "1") {
    const lines = Array.from({ length: 18 }, (_, i) => colors.slice(i * 90, i * 90 + 90).join(" "));
    writeFileSync(reference, `${lines.join("\n")}\n`);
  }
  const expected = readFileSync(reference, "utf8").trim().split(/\s+/).map(Number);
  expect(colors).toHaveLength(expected.length);
  const differences = colors.map((v, i) => Math.abs(v - expected[i]));
  expect(differences.reduce((a, b) => a + b, 0) / differences.length).toBeLessThan(5);
  expect(differences.filter((v) => v > 35).length).toBeLessThan(35);
});
