import { expect, test } from "@playwright/test";
import { launchBattle, openSkirmish } from "./hex-skirmish";

for (const [seed, spell, name, cost, mp, ally, approach] of [
  [1, "frostBolt", "Frost Bolt", 2, 0, false, false],
  [1, "shockingGrasp", "Shocking Grasp", 3, 0, false, true],
  [1, "chromaticOrb", "Chromatic Orb", 2, 3, false, false],
  [15, "sacredFlame", "Sacred Flame", 2, 0, false, false],
  [15, "resistance", "Resistance", 1, 0, true, false],
  [15, "guidingBolt", "Guiding Bolt", 2, 3, false, false],
  [15, "bless", "Bless", 2, 3, true, false],
  [15, "shieldOfFaith", "Shield of Faith", 1, 2, true, false],
  [15, "inflictWounds", "Inflict Wounds", 3, 3, false, true],
] as const) {
  test(`${name} previews, cancels and commits through the selected slot`, async ({ page }) => {
    await openSkirmish(page, seed);
    const id = (key: string) => page.getByTestId(`hex-${key}`);
    const actor = id(seed === 1 ? "unit-3" : "unit-5");
    const meter = page.getByRole("meter", { name: seed === 1 ? "Wizard mana" : "Cleric mana" });
    const start = seed === 1 ? 10 : 9;
    if (ally)
      await page.setViewportSize(
        spell === "resistance" ? { width: 320, height: 568 } : { width: 375, height: 740 },
      );
    await launchBattle(page, mp ? name : undefined);
    if (spell === "bless") await page.getByTestId("game-fullscreen").click();
    const action = id(`action-${approach ? "approach-" : ""}${spell}`);
    const target = id(ally ? "unit-0" : "unit-1");
    await id(spell).click();
    await target.click();
    await expect(action).toContainText(`${cost} AP`);
    if (spell === "chromaticOrb") await expect(action).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(action).toBeHidden();
    await expect(actor).toHaveAccessibleName(/3 of 3 AP/);
    await expect(meter).toHaveAttribute("value", String(start));
    await target.click();
    if (spell === "chromaticOrb") await page.getByLabel("Orb element").selectOption("lightning");
    if (spell === "bless")
      for (const label of ["Wizard", "Ranger"])
        await page.getByRole("checkbox", { name: label }).check();
    await action.click();
    await expect(id("log")).toContainText(name);
    if (spell === "bless") await expect(id("log")).toContainText("Bless → Fighter, Wizard, Ranger");
    if (ally) {
      await expect(id("status-0")).toBeVisible();
      await target.focus();
      await expect(id("status-details")).toContainText(`${name} from Cleric`);
      await expect(target).toHaveAccessibleDescription(new RegExp(`${name} from Cleric`));
      await id("party").click();
      const sheet = id("character-sheet");
      await expect(sheet).toContainText(`${name} · Active`);
      if (mp) await expect(sheet).toContainText("Cure Wounds · Inactive");
      await sheet.getByRole("button", { name: "Fighter", exact: true }).click();
      await expect(sheet).toContainText(`Buff · ${name} from Cleric`);
      await expect(sheet).toContainText(
        spell === "resistance" ? "on the next save" : "3 turns left",
      );
      await page.keyboard.press("Escape");
    }
    if (cost < 3) {
      await expect(actor).toHaveAccessibleName(new RegExp(`${3 - cost} of 3 AP`));
      await expect(meter).toHaveAttribute("value", String(start - mp));
    } else {
      await expect(id("log")).toContainText(seed === 1 ? "Wizard moved" : "Cleric moved");
    }
  });
}
test("Blink Step selects an open tile by keyboard and spends only after confirmation", async ({
  page,
}) => {
  await openSkirmish(page, 1);
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page, "Blink Step");
  await expect(id("blinkStep")).toBeEnabled();
  await id("blinkStep").press("Enter");
  await id("board").press("Enter");
  await expect(id("action-blinkStep")).toBeFocused();
  await page.keyboard.press("Backspace");
  const mana = page.getByRole("meter", { name: "Wizard mana" });
  await expect(mana).toHaveAttribute("value", "10");
  await expect(id("blinkStep")).toBeEnabled();
  await id("blinkStep").press("Enter");
  await id("board").press("Enter");
  await id("action-blinkStep").click();
  await expect(id("unit-3")).toHaveAccessibleName(/2 of 3 AP/);
  await expect(mana).toHaveAttribute("value", "7");
});
