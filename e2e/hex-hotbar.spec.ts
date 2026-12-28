import { expect, test } from "@playwright/test";
import { launchBattle, openSkirmish } from "./hex-skirmish";

for (const [name, seed, actor, action, target, choice, key, cost] of [
  ["Fighter", 10, 0, "power", 2, "approach-power", "3", 3],
  ["Wizard", 1, 3, "fireBolt", 1, "fireBolt", "3", 2],
  ["Ranger", 2, 4, "aimed", 2, "aimed", "3", 2],
  ["Cleric", 27, 5, "healing-word", 5, "heal", "4", 1],
] as const) {
  test(`${name} selects, cancels and confirms from the action bar across desktop and mobile fullscreen`, async ({
    page,
  }) => {
    await openSkirmish(
      page,
      seed,
      name === "Cleric" ? "cleric" : name === "Fighter" ? "ranger" : undefined,
    );
    const id = (key: string) => page.getByTestId(`hex-${key}`);
    const slot = id(action);
    const unit = id(`unit-${actor}`);
    const toggle = page.getByTestId("game-fullscreen");
    const panel = id("hotbar");
    await launchBattle(page);
    await expect(slot).toBeEnabled();
    await expect(panel).toHaveAccessibleName(`${name} actions`);
    await expect(slot).toHaveAttribute("aria-keyshortcuts", key);
    await expect(slot).toHaveText("");
    await slot.hover();
    const tip = panel.getByRole("tooltip");
    await expect(tip).toContainText(`${action === "healing-word" ? 1 : 2} AP`);
    if (name === "Wizard" || name === "Cleric")
      await expect(tip).toContainText(name === "Wizard" ? "0 MP" : "3 MP");
    await slot.click();
    await expect(slot).toHaveAttribute("aria-pressed", "true");
    await expect(id(`target-${target}`)).toContainText(`${cost} AP`);
    await expect(unit).toHaveAccessibleName(/3 of 3 AP/);
    await panel.getByRole("button", { name: "Cancel selection" }).click();
    await expect(slot).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAccessibleName("Exit fullscreen");
    await page.keyboard.press(key);
    await expect(id("board")).toBeFocused();
    await expect(slot).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(toggle).toHaveAccessibleName("Enter fullscreen");
    await page.setViewportSize({ width: 360, height: 720 });
    await toggle.click();
    await expect(toggle).toHaveAccessibleName("Exit fullscreen");
    await expect(id("end-turn")).toBeInViewport({ ratio: 1 });
    await expect(panel.locator(".hex-icon-grid > *")).toHaveCount(name === "Cleric" ? 15 : 10);
    for (const icon of await panel.locator(".hex-slot").all())
      await expect(icon).toBeInViewport({ ratio: 1 });
    await expect.poll(() => panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    await expect
      .poll(() =>
        id("board").evaluate(
          (e) =>
            e.getBoundingClientRect().bottom <=
            (document.querySelector('[data-testid="hex-hotbar"]')?.getBoundingClientRect().top ??
              0) +
              1,
        ),
      )
      .toBe(true);
    await toggle.click();
    await expect(toggle).toHaveAccessibleName("Enter fullscreen");
    await expect(slot).toHaveAttribute("aria-pressed", "true");
    await id(`unit-${target}`).press("Enter");
    await expect(id(`action-${choice}`)).toBeFocused();
    await expect(unit).toHaveAccessibleName(/3 of 3 AP/);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(slot).toHaveAttribute("aria-pressed", "false");
    await expect(unit).toHaveAccessibleName(/3 of 3 AP/);
    await expect(slot).toBeInViewport({ ratio: 0.95 });
    await slot.click();
    await id(`unit-${target}`).click();
    await id(`action-${choice}`).press("Enter");
    await expect(unit).toHaveAccessibleName(new RegExp(`${3 - cost} of 3 AP`));
    if (name === "Cleric")
      await expect(page.getByRole("meter", { name: "Cleric mana" })).toHaveAttribute("value", "6");
  });
}

test("disabled slots explain requirements and keyboard shortcuts respect overlays", async ({
  page,
}) => {
  await openSkirmish(page, 4480);
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page);
  await expect(id("move")).toBeEnabled();
  // Start battle can leave the pointer over the potion slot before keyboard navigation.
  await page.mouse.move(0, 0);
  await id("power").focus();
  await expect(page.getByRole("tooltip")).toContainText("No enemy");
  await page.keyboard.press("ArrowRight");
  await expect(id("switch")).toBeFocused();
  await id("potion").hover();
  await expect(page.getByRole("tooltip")).toContainText("Already at full HP");
  await expect(id("potion")).toHaveAccessibleName(/1 remaining/);
  await page.keyboard.press("Shift+5");
  await expect(id("action-raiseShield")).toHaveCount(0);
  await id("party").click();
  await page.keyboard.press("5");
  await page.keyboard.press("Escape");
  await expect(id("action-raiseShield")).toHaveCount(0);
  await page.keyboard.press("5");
  await expect(id("action-raiseShield")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(id("unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  await id("switch").click();
  await id("set-2").click();
  await expect(id("attack")).toHaveAccessibleName(/Greatsword/);
  await expect(id("raiseShield")).toHaveCount(0);
  await expect(id("unit-0")).toHaveAccessibleName(/2 of 3 AP/);
});

test("Fighter previews, cancels and confirms Second Wind after an enemy hit", async ({ page }) => {
  await openSkirmish(page, 145);
  await page.evaluate(async () => {
    const source = "/tests/hex-fixture.ts";
    const { installReactionEncounter } = await import(source);
    installReactionEncounter();
  });
  await launchBattle(page);
  await page.getByRole("button", { name: "Pass", exact: true }).click();
  const wind = page.getByTestId("hex-secondWind");
  const confirm = page.getByTestId("hex-action-secondWind");
  const fighter = page.getByTestId("hex-unit-0");
  await expect(wind).toBeEnabled();
  await wind.click();
  await expect(confirm).toContainText("1d10+1 HP");
  await page.keyboard.press("Escape");
  await expect(fighter).toHaveAccessibleName(/Fighter, 9 HP, 3 of 3 AP/);
  await expect(wind).toHaveAccessibleName(/1 remaining/);
  await page.keyboard.press("8");
  await confirm.press("Enter");
  await expect(fighter).toHaveAccessibleName(/Fighter, 13 HP, 2 of 3 AP/);
  await expect(wind).toBeDisabled();
  await expect(wind).toHaveAccessibleName(/0 remaining/);
  await expect(page.getByTestId("hex-log")).toContainText("Fighter · Second Wind · +4 HP");
});
