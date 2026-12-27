import { expect, test } from "@playwright/test";
import { launchBattle } from "./hex-skirmish";

for (const ids of [
  [1, 1, 1],
  [1, 2, 1],
  [1, 2, 3],
  [1, 2, 3, 1],
]) {
  test(`Magic Missile assigns ${ids.join(",")} before a single confirmed cast`, async ({
    page,
  }) => {
    const mobile = ids[2] === 3;
    if (mobile) await page.setViewportSize({ width: 375, height: 740 });
    await page.goto("/?testMode=true&seed=13");
    const id = (key: string) => page.getByTestId(`hex-${key}`);
    await id("launch").waitFor();
    await page.evaluate(async (count) => {
      const path = "/tests/hex-fixture.ts";
      (await import(path)).installMissileEncounter(count);
    }, ids.length);
    await launchBattle(page);
    await page.addStyleTag({ content: ".hex-impact {animation-play-state:paused}" });
    const controls = id("missiles");
    const confirm = controls.getByRole("button", { name: "Confirm" });
    const mana = page.getByRole("meter", { name: "Wizard mana" });
    const unchanged = async () => {
      await expect(mana).toHaveAttribute("value", "18");
      await expect(id("unit-6")).toHaveAccessibleName(/3 of 3 AP/);
      await expect(id("log")).not.toContainText("Magic Missile →");
    };
    await id("missile").click();
    await expect(controls).toContainText(`${ids.length} remaining`);
    await expect(controls).toContainText("2 AP · 3 MP");
    await expect(confirm).toBeDisabled();
    for (const n of [1, 2, 3]) await expect(id(`missile-count-${n}`)).toHaveText("×0");
    for (const n of [4, 5, 0]) await expect(id(`unit-${n}`)).toBeDisabled();
    await id("unit-2").focus();
    await expect(id("cursor")).toHaveText("Assign one missile");
    await id("unit-2").press("Enter");
    await expect(id("cursor")).toHaveText("Assign one missile");
    await page.keyboard.press("Escape");
    await expect(controls).toHaveCount(0);
    await unchanged();
    await id("missile").click();
    await id("unit-3").click();
    await controls.getByRole("button", { name: "Cancel" }).click();
    await unchanged();
    await id("missile").click();
    await controls.getByRole("button", { name: /Assign missile to Brute 1/ }).press("Space");
    await expect(id("missile-count-2")).toHaveText("×1");
    await controls.getByRole("button", { name: "Undo" }).click();
    await expect(id("missile-count-2")).toHaveText("×0");
    if (mobile) await page.getByTestId("game-fullscreen").click();
    for (const n of ids) {
      await expect(confirm).toBeDisabled();
      await id(`unit-${n}`).click();
    }
    await expect(controls).toContainText("0 remaining");
    await expect(confirm).toBeEnabled();
    await controls.getByRole("button", { name: "Undo" }).click();
    await expect(confirm).toBeDisabled();
    await id(`unit-${ids.at(-1)}`).press("Enter");
    for (const n of [1, 2, 3])
      await expect(id(`missile-count-${n}`)).toHaveText(`×${ids.filter((v) => v === n).length}`);
    await unchanged();
    await confirm.press("Enter");
    await expect(controls).toHaveCount(0);
    await expect(id("unit-6")).toHaveAccessibleName(/1 of 3 AP/);
    await expect(mana).toHaveAttribute("value", "15");
    await expect(id("impact")).toHaveCount(new Set(ids).size);
    await expect(id("log").getByText(/Magic Missile →/)).toHaveCount(new Set(ids).size);
    await expect(id("log").getByText(/Magic Missile · −3 MP/)).toHaveCount(1);
  });
}

test("Confirm rechecks an allocation that went stale on the default board", async ({ page }) => {
  await page.goto("/?testMode=true&seed=1");
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page);
  await id("missile").click();
  for (const n of [6, 6, 1]) await id(`unit-${n}`).click();
  const confirm = id("missiles").getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeEnabled();
  const before = await id("log").innerText();
  await page.evaluate(async () => {
    const path = "/tests/hex-fixture.ts";
    (await import(path)).setMissileRange(1);
  });
  await confirm.press("Enter");
  await expect(id("missiles")).toHaveCount(0);
  await expect(id("unit-3")).toHaveAccessibleName(/3 of 3 AP/);
  await expect(page.getByRole("meter", { name: "Wizard mana" })).toHaveAttribute("value", "18");
  expect(await id("log").innerText()).toBe(before);
});

test("Magic Missile tooltip follows the planned casting position", async ({ page }) => {
  await page.goto("/?testMode=true&seed=13");
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await id("launch").waitFor();
  await page.evaluate(async () => {
    const path = "/tests/hex-fixture.ts";
    (await import(path)).installMissileEncounter();
  });
  await launchBattle(page);
  await id("missile").click();
  await expect(id("unit-5")).toBeDisabled();
  await id("unit-1").hover();
  await expect(id("cursor")).toHaveText("Assign one missile");
  await id("missiles").getByText("Preview target").click();
  await id("unit-5").click();
  await id("action-approach-missile").click();
  await id("unit-5").hover();
  await expect(id("cursor")).toHaveText("Assign one missile");
  await id("unit-5").click();
  await expect(id("missile-count-5")).toHaveText("×2");
});
