import { expect, type Page, test } from "@playwright/test";
import { boardLayout } from "../apps/frontend/src/lib/hex/board";
import { HexGrid } from "../apps/frontend/src/lib/hex/hex-grid";
import { launchBattle, openSkirmish, skirmishGrid } from "./hex-skirmish";

async function reachIntermission(page: Page) {
  // Keep this scripted defeat and its seeded damage rolls by declining each block.
  await page.addLocatorHandler(
    page.getByRole("dialog", { name: "Shield Block" }),
    async (dialog) => {
      await dialog.getByRole("button", { name: "Pass" }).click();
    },
    { noWaitAfter: true },
  );
  await openSkirmish(page, 4480, "recovery");
  await launchBattle(page);
  const board = page.getByTestId("hex-board");
  const dialog = page.getByTestId("hex-dialog");
  const move = dialog.getByRole("button", { name: "Move", exact: true });
  await expect(move).toBeEnabled();
  const bounds = await board.boundingBox();
  if (!bounds) throw Error("Missing board");
  const grid = skirmishGrid(),
    layout = boardLayout(grid, undefined, bounds);
  function position(column: number, row: number) {
    const tile = grid.cell(column, row);
    if (!tile) throw Error("Invalid destination");
    const { left, top } = layout.project(tile);
    return { x: left * bounds.width, y: top * bounds.height };
  }
  const turn = page.getByTestId("hex-turn");
  await expect(turn).toContainText("Fighter");
  const queue = dialog
    .getByRole("list", { name: "Upcoming turns" })
    .getByRole("listitem")
    .locator("span:not([aria-hidden])");
  await expect(queue).toHaveText(["Imp", "Wizard", "Ranger", "Cleric", "Brute"]);
  const stats = page.getByTestId("hex-stats");
  await stats.locator("summary").click();
  await expect(stats).toContainText("18 (+4)");
  await expect(stats).toContainText("Feat · Power Attack · 2 AP");
  await expect(stats).toContainText("Proficiency +2 · Initiative +3");
  await expect(stats).not.toContainText("Save DC");
  await stats.locator("summary").click();
  const fighter = page.getByTestId("hex-unit-0");
  const wizard = page.getByTestId("hex-unit-3");
  const filled = '[data-filled="true"]';
  await expect(fighter.locator(filled)).toHaveCount(3);
  await expect(wizard.locator(filled)).toHaveCount(0);
  const first = position(7, 6);
  await board.hover({ position: first });
  await expect(dialog).toContainText("Move 6 / 6 hexes");
  await board.click({ position: first, button: "right" });
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await move.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await move.click();
  await board.click({ position: first });
  await page.getByTestId("hex-action-move").click();
  await expect(dialog).toContainText("2 AP");
  await expect(fighter.locator(filled)).toHaveCount(2);
  await board.click({ position: position(8, 7) });
  await expect(fighter.locator("[data-cost=true]")).toHaveCount(1);
  await page.getByTestId("hex-action-approach").hover();
  await expect(fighter.locator("[data-cost=true]")).toHaveCount(2);
  await expect(fighter.locator(filled)).toHaveCount(2);
  await page.getByTestId("hex-action-move").click();
  await expect(dialog).toContainText("Choose a red target");
  // Hold the transient labels while checking the instant enemy turn.
  await page.addStyleTag({ content: ".hex-impact {animation-play-state: paused}" });
  const end = dialog.getByRole("button", { name: "End Turn" });
  await page.getByTestId("hex-unit-1").click();
  await page.getByTestId("hex-action-attack").click();
  const impacts = page.getByTestId("hex-impact");
  await expect(impacts).toHaveText(["HIT −7", "MISS"]);
  await expect(dialog.getByRole("heading", { name: "Wizard" })).toBeVisible();
  await expect(fighter.locator(filled)).toHaveCount(0);
  await expect(turn).toContainText("Wizard");
  await expect(queue).toHaveText(["Ranger", "Cleric", "Brute", "Fighter", "Imp"]);
  await expect(wizard.locator(filled)).toHaveCount(3);
  await expect(page.getByTestId("hex-switch")).toHaveCount(0);
  await page.keyboard.press("x");
  await expect(page.getByTestId("hex-weapons")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Fire Bolt" })).toBeEnabled();
  await page.getByTestId("hex-fireBolt").click();
  await page.getByTestId("hex-unit-1").click();
  await page.getByTestId("hex-action-fireBolt").click();
  await expect(wizard.locator(filled)).toHaveCount(1);
  await expect(impacts.last()).toHaveText("CRIT! −14");
  await expect(dialog.getByRole("button", { name: "Fire Bolt" })).toBeDisabled();
  await expect(move).toBeEnabled();
  await expect(queue).toHaveText(["Ranger", "Cleric", "Brute", "Fighter"]);
  await expect(dialog.getByRole("meter", { name: "Wizard mana" })).toHaveAttribute("value", "10");
  await expect(page.getByTestId("hex-log")).toContainText("Wizard · Fire Bolt → Imp");
  await end.click();
  await expect(turn).toContainText("Ranger");
  await expect(dialog.getByRole("button", { name: "Longbow Shot" })).toBeEnabled();
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-attack").click();
  await expect(page.getByTestId("hex-unit-4")).toHaveAccessibleName(/2 of 3 AP/);
  await expect(page.getByTestId("hex-log")).toContainText("Ranger · Longbow Shot → Brute");
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-attack").click();
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-attack").click();
  await expect(turn).toContainText("Cleric");
  await page.getByTestId("hex-divine").click();
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-approach-divine").click();
  // Let the Brute finish the Fighter to exercise fallen-hero progression.
  await expect(turn).toContainText("Fighter");
  for (let i = 0; i < 8; i++) {
    // Give the Brute a reachable follow-up target after the Fighter falls.
    if (i === 7) {
      await board.click({ position: position(7, 6) });
      await page.getByTestId("hex-action-move").click();
      await page.getByTestId("hex-raiseShield").click();
      await page.getByTestId("hex-action-raiseShield").click();
    }
    await end.click();
  }
  await expect(fighter).toHaveCount(0);
  await expect(turn).toContainText("Wizard");
  await page.getByTestId("hex-fireBolt").click();
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-fireBolt").click();
  await expect(page.getByTestId("hex-log")).toContainText("Victory");
  await expect(queue).toHaveCount(0);
  const recovery = page.getByTestId("hex-rest");
  await expect(recovery).toContainText("Wave 1 complete · Short rest");
  await expect(recovery).toContainText("HP 0 → 3/13 (+3)");
  await expect(recovery).toContainText("MP 10 → 10/10 (+0)");
  const reward = page.getByTestId("hex-level-up");
  await expect(reward).toHaveCount(0);
  return { dialog, fighter, turn, queue, end, recovery, reward, impacts };
}

test("Hex Tactics previews, cancels, moves, fights through victory and restarts", async ({
  page,
}) => {
  const { dialog, fighter, turn, queue, end, recovery, reward, impacts } =
    await reachIntermission(page);
  const party = page.getByTestId("hex-party");
  const sheet = page.getByTestId("hex-character-sheet");
  await party.click();
  await sheet.getByRole("button", { name: "Fighter" }).click();
  await expect(sheet).toContainText("3/13");
  await expect(sheet).toContainText("Level 1");
  await page.keyboard.press("Escape");
  const advance = dialog.getByRole("button", { name: "Continue" });
  await party.click();
  await sheet.getByRole("button", { name: "Weapon sets · Free" }).click();
  await page.getByTestId("hex-set-2").click();
  await expect(page.getByTestId("hex-set-2")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(sheet).toContainText("Greatsword");
  await page.keyboard.press("Escape");
  await advance.click();
  await expect(dialog).toContainText("Wave 2/2");
  await expect(reward).toHaveCount(0);
  await expect(fighter).toHaveAccessibleName(/Fighter, 3 HP/);
  await party.click();
  await expect(sheet).toContainText("3/13");
  await expect(sheet).toContainText("Greatsword");
  await expect(sheet).not.toContainText("Defeated");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("hex-log")).not.toContainText("Wizard reached level 2");
  await expect(page.getByTestId("hex-unit-1")).toHaveAccessibleName(/Imp, 17 HP/);
  await expect(page.getByTestId("hex-unit-2")).toHaveAccessibleName(/Brute, 30 HP/);
  await expect(page.getByTestId("hex-log")).toContainText("Wizard · Fire Bolt → Imp");
  await expect(turn).toContainText("Cleric");
  await expect(dialog.getByText("Level 1 · WIS 16")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Divine Bolt" })).toBeEnabled();
  await expect(dialog.getByRole("meter", { name: "Cleric mana" })).toHaveAttribute("value", "9");
  await expect(page.getByTestId("hex-unit-5")).toHaveAccessibleName(/Cleric, 10 HP/);
  for (const target of [
    "bolt2",
    "end",
    "fire2",
    "end",
    "aim",
    1,
    "power",
    "fire1",
    "end",
    "aim1",
  ]) {
    if (target === "end") {
      await end.click();
    } else if (target === "power") {
      await page.getByTestId("hex-power").click();
      await page.getByTestId("hex-unit-2").click();
      await page.getByTestId("hex-action-approach-power").click();
      await expect(turn).toContainText("Wizard");
      await expect(page.getByTestId("hex-unit-5")).toHaveCount(0);
    } else if (target === "aim1") {
      await page.getByTestId("hex-aimed").click();
      await page.getByTestId("hex-unit-1").click();
      await page.getByTestId("hex-action-aimed").click();
    } else if (target === "bolt2") {
      await dialog.getByRole("button", { name: "Divine Bolt" }).click();
      await page.getByTestId("hex-unit-2").click();
      await expect(page.getByTestId("hex-action-divine")).toBeFocused();
      await page.keyboard.press("Enter");
    } else if (target === "aim") {
      await page.getByTestId("hex-unit-2").click();
      const odds = page.getByTestId("hex-odds");
      await expect(odds).toContainText("partial cover +2");
      await page.keyboard.press("Escape");
      await page.getByTestId("hex-aimed").click();
      await page.getByTestId("hex-unit-2").click();
      const aimed = page.getByTestId("hex-action-aimed");
      await aimed.focus();
      await expect(odds).toContainText("partial cover ignored");
      await aimed.click();
    } else if (target === "fire2" || target === "fire1") {
      await page.getByTestId("hex-fireBolt").click();
      await page.getByTestId(target === "fire2" ? "hex-unit-2" : "hex-unit-1").click();
      await page.getByTestId("hex-action-fireBolt").click();
    } else {
      await page.getByTestId(`hex-unit-${target}`).click();
      await page.getByTestId("hex-action-attack").click();
    }
  }
  await expect(page.getByTestId("hex-log")).toContainText("Cleric · Divine Bolt → Brute");
  await expect(dialog).toContainText("Both waves cleared!");
  await expect(recovery).toContainText("Wave 2 complete · Long rest");
  await expect(recovery).toContainText("HP 0 → 17/17 (+17)");
  await expect(recovery).toContainText("MP 9 → 13/13 (+4)");
  await expect(reward).toContainText("Level 2");
  await expect(reward.getByRole("listitem")).toHaveText([
    "Fighter+9 max HPSTR 18 → 20",
    "Wizard+5 max HPINT 18 → 20",
    "Ranger+8 max HPDEX 18 → 20",
    "Cleric+7 max HPWIS 16 → 18",
  ]);
  await expect(advance).toHaveCount(0);
  await dialog.getByRole("button", { name: "Play again" }).click();
  await page.getByTestId("hex-start-wave").click();
  await expect(dialog).toContainText("Wave 1/2");
  await expect(fighter).toHaveAccessibleName(/Fighter, 13 HP/);
  await expect(dialog.getByText("Level 1 · STR 18", { exact: true })).toBeVisible();
  await expect(page.getByTestId("hex-log")).not.toContainText("Victory");
  await expect(impacts).toHaveCount(0);
  await expect(queue).toHaveText(["Imp", "Wizard", "Ranger", "Cleric", "Brute"]);
  await expect(turn).toContainText("Fighter");
  await expect(dialog).toContainText("Round 1");
  await expect(dialog).toContainText("3 AP");
  await expect(page.getByTestId("hex-unit-1")).toBeVisible();
  await end.click();
  await end.click();
  await end.click();
  await end.click();
  await expect(dialog).toContainText("Round 2");
});

test("a fallen Fighter recovers, receives both spells and acts in wave two", async ({ page }) => {
  const { dialog, fighter, turn, end, recovery } = await reachIntermission(page);
  const panel = dialog.getByRole("region", { name: "Intermission" });
  const log = page.getByTestId("hex-log");
  const toggle = page.getByTestId("game-fullscreen");
  await expect(panel).toContainText("Recovered · returns next wave");
  await expect(panel).toContainText("+4–7 HP · 3 MP (6 left)");
  await page.setViewportSize({ width: 375, height: 740 });
  await panel.getByRole("button", { name: "Cast Healing Word" }).press("Enter");
  await expect(recovery).toContainText("HP 7/13");
  await expect(log).toContainText("Cleric · Healing Word → Fighter");
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Exit fullscreen");
  await panel.getByRole("combobox", { name: "Healing ability" }).selectOption("cure");
  await expect(panel).toContainText("+4–6 HP · 3 MP (3 left)");
  await panel.getByRole("button", { name: "Cast Cure Wounds" }).click();
  await expect(log).toContainText("Cleric · Cure Wounds → Fighter");
  await expect(recovery).toContainText("HP 11/13");
  await expect(recovery).toContainText("MP 3/9");
  await expect(recovery).toContainText("HP 0 → 3/13 (+3)");
  await expect(panel.getByRole("status")).toContainText("Fighter +4 HP");
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Enter fullscreen");
  await expect(turn).toContainText("Wizard");
  await panel.getByRole("button", { name: "Continue" }).press("Enter");
  await expect(panel).toHaveCount(0);
  await expect(fighter).toBeVisible();
  await expect(fighter).toHaveAccessibleName(/Fighter, 11 HP/);
  await expect(turn).toContainText("Cleric");
  await expect(dialog.getByRole("meter", { name: "Cleric mana" })).toHaveAttribute("value", "3");
  await end.click();
  await expect(turn).toContainText("Wizard");
  await end.click();
  await expect(turn).toContainText("Fighter");
  await expect(fighter).toHaveAccessibleName(/11 HP, 3 of 3 AP/);
  await page.getByTestId("hex-raiseShield").click();
  await page.getByTestId("hex-action-raiseShield").press("Enter");
  await expect(fighter).toHaveAccessibleName(/11 HP, 2 of 3 AP, shield raised/);
});

test("Hex Tactics keeps aim, turns and a collapsed sidebar across fullscreen changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openSkirmish(page, 4480, "fighter");
  await launchBattle(page);
  const dialog = page.getByTestId("hex-dialog");
  const board = page.getByTestId("hex-board");
  const toggle = page.getByTestId("game-fullscreen");
  const log = page.getByTestId("hex-log");
  const sidebar = dialog.locator("#hex-sidebar");
  const disclosure = dialog.getByRole("button", { name: /sidebar/i });
  const field = dialog.locator(".hex-field");
  const native = () => page.evaluate(() => !!document.fullscreenElement);
  const grid = skirmishGrid();
  async function point(column: number, row: number) {
    const tile = grid.cell(column, row);
    const rect = await board.boundingBox();
    if (!tile || !rect) throw Error("Missing board or tile");
    const { left, top } = boardLayout(grid, undefined, rect).project(tile);
    return { x: left * rect.width, y: top * rect.height };
  }
  async function fits() {
    await expect
      .poll(() =>
        dialog.evaluate(
          (d) =>
            d.scrollWidth === d.clientWidth &&
            d.scrollHeight === d.clientHeight &&
            (d.dataset.fullscreen !== "true" ||
              (d.clientWidth === innerWidth && d.clientHeight === innerHeight)),
        ),
      )
      .toBe(true);
    await expect(disclosure).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "End Turn" })).toBeInViewport();
  }
  await expect(page.getByTestId("hex-unit-0")).toBeVisible();
  await fits();
  const oldSize = await log.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await toggle.click();
  await expect.poll(native).toBe(true);
  await fits();
  await expect
    .poll(() => log.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
    .toBeGreaterThan(oldSize);
  await board.hover({ position: await point(7, 6) });
  await expect(dialog).toContainText("Move 6 / 6");
  await page.keyboard.press("Escape");
  await expect.poll(native).toBe(false);
  await expect(toggle).toHaveAccessibleName("Enter fullscreen");
  await board.click({ position: await point(7, 6) });
  await page.getByTestId("hex-action-move").click();
  await expect(dialog).toContainText("2 AP");
  const initialWidth = await board.evaluate((el) => el.clientWidth);
  await disclosure.focus();
  await page.keyboard.press("Space");
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(disclosure).toHaveAccessibleName("Show sidebar");
  await expect(sidebar).toBeHidden();
  await expect.poll(() => board.evaluate((el) => el.clientWidth)).toBeGreaterThan(initialWidth);
  await expect(log).toBeHidden();
  await toggle.click();
  await expect.poll(native).toBe(true);
  await board.click({ position: await point(8, 7) });
  await page.getByTestId("hex-action-move").click();
  await page.getByTestId("hex-unit-1").click();
  await page.getByTestId("hex-action-attack").click();
  await page
    .getByRole("dialog", { name: "Shield Block" })
    .getByRole("button", { name: "Pass" })
    .click();
  await expect(page.getByTestId("hex-turn")).toContainText("Wizard");
  await page.getByTestId("hex-fireBolt").click();
  await page.getByTestId("hex-unit-1").click();
  await page.getByTestId("hex-action-fireBolt").click();
  await expect(page.getByTestId("hex-unit-3")).toHaveAccessibleName(/1 of 3 AP/);
  await toggle.click();
  await expect.poll(native).toBe(false);
  await expect(log).toBeHidden();
  await disclosure.click();
  await expect(disclosure).toHaveAccessibleName("Hide sidebar");
  await expect(sidebar.getByRole("heading", { name: "Initiative" })).toBeVisible();
  await expect(sidebar.getByText("1 AP", { exact: true })).toBeVisible();
  await expect(log).toBeVisible();
  await expect(log).toContainText("Fighter initiative");
  await expect(log).toContainText("Fire Bolt → Imp");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await fits();
    await toggle.click();
    await expect.poll(native).toBe(true);
    await fits();
    const area = () => field.evaluate((el) => el.clientWidth * el.clientHeight);
    const before = await area();
    await disclosure.click();
    await expect(sidebar).toBeHidden();
    await expect.poll(area).toBeGreaterThan(before);
    await fits();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAccessibleName("Enter fullscreen");
    await expect(sidebar).toBeHidden();
    await disclosure.click();
    await expect(sidebar).toBeVisible();
    await expect(log).toContainText("Fire Bolt → Imp");
    await toggle.click();
    await expect.poll(native).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await expect(toggle).toHaveAccessibleName("Enter fullscreen");
    await expect(page.getByTestId("hex-unit-3")).toHaveAccessibleName(/1 of 3 AP/);
  }
});

test("Escape leaves CSS fullscreen before cancelling a Hex Tactics action", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await openSkirmish(page, 4480, "fighter");
  await launchBattle(page);
  const move = page.getByRole("button", { name: "Move", exact: true });
  await expect(move).toHaveAttribute("aria-pressed", "true");
  const toggle = page.getByTestId("game-fullscreen");
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Exit fullscreen");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAccessibleName("Enter fullscreen");
  await expect(move).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(move).toHaveAttribute("aria-pressed", "false");
});

test("Hex Tactics previews and cancels a full approach before committing", async ({ page }) => {
  await openSkirmish(page, 4480, "fighter");
  await launchBattle(page);
  const imp = page.getByTestId("hex-unit-1");
  const fighter = page.getByTestId("hex-unit-0");
  await imp.click();
  const choice = page.getByTestId("hex-action-approach");
  await expect(choice).toBeFocused();
  await expect(choice).toContainText("3 AP");
  await expect(fighter.locator("[data-cost=true]")).toHaveCount(3);
  await expect(page.getByRole("img", { name: "3 action points, costs 3" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(choice).toBeHidden();
  await expect(fighter.locator("[data-cost=true]")).toHaveCount(0);
  await expect(fighter).toHaveAccessibleName(/3 of 3 AP/);
  await imp.click();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Use Shield Block" }).click();
  await expect(page.getByTestId("hex-turn")).toContainText("Wizard");
  await expect(page.getByTestId("hex-log")).toContainText("Fighter · Longsword → Imp");
});

test("Hex Tactics previews, cancels and confirms Raise Shield", async ({ page }) => {
  await openSkirmish(page, 4480, "fighter");
  await launchBattle(page);
  const fighter = page.getByTestId("hex-unit-0");
  const raiseShield = page.getByTestId("hex-raiseShield");
  await raiseShield.click();
  await expect(fighter.locator("[data-cost=true]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(fighter).toHaveAccessibleName(/3 of 3 AP/);
  await fighter.click();
  await page.getByTestId("hex-action-raiseShield").click();
  await expect(raiseShield).toBeDisabled();
  await expect(fighter).toHaveAccessibleName(/2 of 3 AP, shield raised/);
  await expect(page.getByTestId("hex-log")).toContainText("Fighter uses Raise Shield · +2 AC");
  await page.getByRole("button", { name: "End Turn" }).click();
  await expect(page.getByTestId("hex-turn")).toContainText("Wizard");
  await expect(fighter).toHaveAccessibleName(/shield raised/);
  await expect(raiseShield).toHaveCount(0);
  const end = page.getByRole("button", { name: "End Turn" });
  await end.click();
  await expect(page.getByTestId("hex-turn")).toContainText("Ranger");
  await expect(raiseShield).toHaveCount(0);
  await end.click();
  await expect(page.getByTestId("hex-turn")).toContainText("Cleric");
  await expect(raiseShield).toBeEnabled();
  await raiseShield.click();
  await page.getByTestId("hex-action-raiseShield").click();
  await expect(page.getByTestId("hex-log")).toContainText("Cleric uses Raise Shield · +2 AC (18)");
});

test("Hex Tactics previews and spends one potion charge", async ({ page }) => {
  await openSkirmish(page, 27, "cleric");
  await launchBattle(page);
  const potion = page.getByTestId("hex-potion");
  await potion.click();
  await expect(page.getByTestId("hex-action-potion")).toContainText("2d4+2 HP");
  await page.keyboard.press("Escape");
  await expect(potion).toBeEnabled();
  await page.getByTestId("hex-unit-5").click();
  await page.getByTestId("hex-action-potion").click();
  await expect(potion).toBeDisabled();
  await expect(potion).toHaveAccessibleName(/0 remaining/);
  await expect(page.getByTestId("hex-unit-5")).toHaveAccessibleName(/2 of 3 AP/);
  await expect(page.getByTestId("hex-log")).toContainText("Cleric drinks a potion · +4 HP");
  await page.getByTestId("hex-gear").locator("summary").click();
  await expect(page.getByTestId("hex-gear")).toContainText("Scale Mail");
  await page.getByTestId("hex-unit-1").click();
  await page.getByTestId("hex-action-attack").click();
  await expect(page.getByTestId("hex-log")).toContainText("Cleric · Mace → Imp");
});

test("Hex Tactics spends two AP on a melee Power Attack", async ({ page }) => {
  await openSkirmish(page, 10, "ranger");
  await launchBattle(page);
  await expect(page.getByTestId("hex-turn")).toContainText("Fighter");
  const grid = skirmishGrid();
  const board = page.getByTestId("hex-board");
  const bounds = await board.boundingBox();
  if (!bounds) throw Error("Missing board");
  const { left, top } = boardLayout(grid, undefined, bounds).project(grid.tiles[27]);
  await board.click({ position: { x: left * bounds.width, y: top * bounds.height } });
  await page.getByTestId("hex-action-move").click();
  await page.getByTestId("hex-power").click();
  await page.getByTestId("hex-unit-2").click();
  const power = page.getByTestId("hex-action-power");
  await power.focus();
  await expect(page.getByTestId("hex-unit-0").locator("[data-cost=true]")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("hex-log")).toContainText("Fighter · Power Attack → Brute");
  await expect(page.getByTestId("hex-unit-0")).toHaveAccessibleName(/0 of 3 AP/);
});

test("Hex Tactics previews and commits Move to Power Attack", async ({ page }) => {
  await openSkirmish(page, 10, "ranger");
  await launchBattle(page);
  const option = page.getByTestId("hex-action-approach-power");
  const basic = page.getByTestId("hex-action-approach");
  await page.getByTestId("hex-unit-2").hover();
  await expect(page.getByTestId("hex-cursor")).toContainText(/Move .*2 AP/);
  await page.getByTestId("hex-unit-2").click();
  await expect(basic).toBeFocused();
  await expect(basic).toContainText("2 AP");
  await expect(option).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByTestId("hex-power").click();
  await page.getByTestId("hex-unit-2").click();
  await expect(basic).toHaveCount(0);
  await option.focus();
  await expect(option).toContainText("Move to Power Attack");
  await expect(page.getByTestId("hex-unit-0").locator("[data-cost=true]")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("hex-unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  await page.getByTestId("hex-unit-2").click();
  await option.click();
  await expect(page.getByTestId("hex-log")).toContainText("Fighter · Power Attack → Brute");
  await expect(page.getByTestId("hex-unit-0")).toHaveAccessibleName(/0 of 3 AP/);
});

test("Hex Tactics previews Ranger Aimed Shot and spends two AP", async ({ page }) => {
  await openSkirmish(page, 2);
  await launchBattle(page);
  await page.getByTestId("hex-aimed").click();
  await page.getByTestId("hex-unit-2").click();
  const shot = page.getByTestId("hex-action-aimed");
  await expect(page.getByTestId("hex-odds")).toContainText("Atk 8 + 2");
  await shot.focus();
  await expect(page.getByTestId("hex-dialog")).toContainText("Aimed Shot · +2 to hit · 2 AP");
  const ranger = page.getByTestId("hex-unit-4");
  await expect(ranger.locator("[data-cost=true]")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(ranger).toHaveAccessibleName(/1 of 3 AP/);
  await expect(page.getByTestId("hex-log")).toContainText("Ranger · Aimed Shot → Brute");
  await expect(page.getByTestId("hex-log")).toContainText("+ 2 (aim)");
});

test("Hex Tactics takes directional cover and drops it on attack", async ({ page }) => {
  await openSkirmish(page, 2);
  await launchBattle(page);
  await page.getByTestId("hex-cover").click();
  await page.getByTestId("hex-action-cover").click();
  const ranger = page.getByTestId("hex-unit-4");
  await expect(ranger).toHaveAccessibleName(/2 of 3 AP, taking cover/);
  await expect(page.getByTestId("hex-log")).toContainText("Ranger takes cover");
  await page.getByTestId("hex-unit-2").click();
  await page.getByTestId("hex-action-attack").click();
  await expect(ranger).toHaveAccessibleName(/1 of 3 AP$/);
});

test("Hex Tactics dims movement during targeting and restores it on cancellation", async ({
  page,
}) => {
  await openSkirmish(page, 2);
  await launchBattle(page);
  const dialog = page.getByTestId("hex-dialog");
  const move = dialog.getByRole("button", { name: "Move", exact: true });
  await move.click();
  const board = await page.getByTestId("hex-board").boundingBox();
  const grid = skirmishGrid();
  const tile = grid.cell(2, 3);
  if (!board || !tile) throw Error("Missing board or tile");
  const { left, top } = boardLayout(grid, undefined, board).project(tile);
  // Sample the same empty hex beside the Ranger, clear of targets and menus.
  const sample = () =>
    page.screenshot({
      clip: {
        x: board.x + left * board.width - 4,
        y: board.y + top * board.height - 4,
        width: 8,
        height: 8,
      },
    });
  const highlighted = await sample();
  await dialog.getByRole("button", { name: "Longbow Shot" }).click();
  await expect.poll(async () => (await sample()).equals(highlighted)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await sample()).equals(highlighted)).toBe(true);
});

test("Hex Tactics previews Magic Missile and spends mana only on confirmation", async ({
  page,
}) => {
  await openSkirmish(page, 1);
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  const mana = page.getByRole("meter", { name: "Wizard mana" });
  await id("unit-1").click();
  await expect(id("action-missile")).toHaveCount(0);
  await id("missile").click();
  await id("missiles").getByText("Preview target").click();
  await id("unit-1").click();
  await id("action-missile").focus();
  await expect(id("odds")).toContainText("Automatic hit");
  await expect(id("odds")).toContainText("7 MP left");
  await page.keyboard.press("Escape");
  await expect(mana).toHaveAttribute("value", "10");
  await id("unit-1").click();
  await id("action-missile").click();
  const controls = id("missiles");
  await expect(controls).toContainText("2 remaining");
  await expect(id("missile-count-1")).toHaveText("×1");
  await expect(mana).toHaveAttribute("value", "10");
  await controls.getByRole("button", { name: "Undo" }).click();
  await expect(controls).toContainText("3 remaining");
  for (let i = 0; i < 3; i++) await id("unit-1").click();
  await expect(id("missile-count-1")).toHaveText("×3");
  await expect(mana).toHaveAttribute("value", "10");
  await controls.getByRole("button", { name: "Confirm" }).press("Enter");
  await expect(mana).toHaveAttribute("value", "7");
  await expect(id("unit-3")).toHaveAccessibleName(/1 of 3 AP/);
  await expect(id("log")).toContainText("Magic Missile → Imp");
});

test("Cleric previews, cancels and casts Healing Word without Power Attack", async ({ page }) => {
  await openSkirmish(page, 27, "cleric");
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await id("unit-1").click();
  await expect(id("action-attack")).toBeVisible();
  await expect(id("action-power")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await id("healing-word").click();
  await id("unit-5").click();
  await expect(id("action-heal")).toBeFocused();
  await expect(id("healing-preview")).toContainText("Heal 4–7 HP");
  await page.keyboard.press("Escape");
  await expect(id("unit-5")).toHaveAccessibleName(/2 HP, 3 of 3 AP/);
  await id("unit-5").click();
  await id("action-heal").click();
  await expect(id("unit-5")).toHaveAccessibleName(/6 HP, 2 of 3 AP/);
  await expect(page.getByRole("meter", { name: "Cleric mana" })).toHaveAttribute("value", "6");
  await expect(id("log")).toContainText("Healing Word → Cleric");
  await expect(id("potion")).toBeEnabled();
});

test("Cure Wounds can be cancelled and confirmed on self for two AP", async ({ page }) => {
  await openSkirmish(page, 27, "cleric");
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await id("cure-wounds").click();
  await id("unit-5").click();
  await expect(id("action-cure")).toBeFocused();
  await expect(id("healing-preview")).toContainText("1d8 + 3 WIS");
  await expect(id("healing-preview")).toContainText("Heal 4–8 HP");
  await expect(id("unit-5").locator("[data-cost=true]")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(id("unit-5")).toHaveAccessibleName(/2 HP, 3 of 3 AP/);
  await expect(id("cure-wounds")).toHaveAttribute("aria-pressed", "true");
  await expect(id("action-cure")).toHaveCount(0);
  await id("unit-5").click();
  await expect(id("action-cure")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(id("log")).toContainText("Cure Wounds → Cleric");
  await expect(id("unit-5")).toHaveAccessibleName(/1 of 3 AP/);
  await expect(page.getByRole("meter", { name: "Cleric mana" })).toHaveAttribute("value", "6");
  await expect(id("cure-wounds")).toBeDisabled();
  await expect(id("healing-word")).toBeEnabled();
});

test("Cure Wounds approaches an injured ally before casting", async ({ page }) => {
  await openSkirmish(page, 3, "ranger");
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await id("cure-wounds").click();
  await id("unit-4").click();
  await expect(id("action-approach-cure")).toBeFocused();
  await expect(id("action-approach-cure")).toContainText("3 AP");
  await expect(id("action-heal")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(id("log")).toContainText("Cleric moved 6 hexes");
  await expect(id("log")).toContainText("Cure Wounds → Ranger");
});

test("Switching weapons previews, cancels and changes legal attacks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openSkirmish(page, 2);
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await expect(id("switch")).toBeEnabled();
  await page.keyboard.press("x");
  await expect(id("weapons")).toContainText("Shortsword");
  await expect(id("set-1")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(id("weapons")).toHaveCount(0);
  await expect(id("unit-4")).toHaveAccessibleName(/3 of 3 AP/);
  await id("unit-2").click();
  await id("action-attack").click();
  await expect(id("switch")).toBeEnabled();
  await page.keyboard.press("x");
  await id("set-2").click();
  await expect(id("unit-4")).toHaveAccessibleName(/1 of 3 AP/);
  await expect(id("log")).toContainText("Ranger switches to set 2");
  await expect(page.getByRole("button", { name: "Longbow Shot" })).toHaveCount(0);
  await id("switch").click();
  await id("set-1").click();
  await expect(id("turn")).toContainText("Wizard");
});

test("Threatened Cleric sees the ranged penalty only on Divine Bolt", async ({ page }) => {
  await openSkirmish(page, 27, "cleric");
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await expect(id("threat")).toContainText("−2 to ranged attacks");
  await id("unit-1").click();
  await id("action-attack").focus();
  await expect(id("odds")).toContainText("= +4");
  await expect(id("odds")).not.toContainText("adjacent hostile");
  await page.keyboard.press("Escape");
  await id("divine").click();
  await id("unit-1").click();
  await id("action-divine").focus();
  await expect(id("odds")).toContainText("− 2 (adjacent hostile) = +3");
  await id("action-divine").press("Enter");
  await expect(id("log")).toContainText("− 2 (adjacent hostile) = 6 vs AC 12");
});

test("the default formation deploys four monsters and includes each in initiative", async ({
  page,
}) => {
  await page.goto("/?testMode=true&seed=4480");
  await launchBattle(page);
  const upcoming = page.getByRole("list", { name: "Upcoming turns" });
  await expect(upcoming.getByRole("listitem")).toHaveCount(7);
  for (const name of ["Imp 1", "Brute 1", "Imp 2", "Brute 2"]) {
    await expect(page.getByRole("button", { name: new RegExp(`^${name},`) })).toBeVisible();
    await expect(upcoming).toContainText(name);
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(page.getByTestId("hex-party")).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() => page.getByTestId("hex-dialog").evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBe(0);
  const board = page.getByTestId("hex-board");
  const bounds = await board.boundingBox();
  const grid = new HexGrid();
  const edge = grid.cell(0, 9);
  if (!bounds || !edge) throw Error("Missing arena edge");
  const pos = boardLayout(grid, undefined, bounds).project(edge);
  await board.click({ position: { x: pos.left * bounds.width, y: pos.top * bounds.height } });
  await page.getByTestId("hex-action-move").click();
  await expect(page.getByTestId("hex-unit-0")).toHaveAccessibleName(/2 of 3 AP/);
});

test("Move previews the full route and spends the remaining two AP with one confirmation", async ({
  page,
}) => {
  await openSkirmish(page, 4480, "fighter");
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page);
  await expect(id("move")).toBeEnabled();
  await page.getByTestId("game-fullscreen").click();
  await expect(page.getByTestId("game-fullscreen")).toHaveAccessibleName("Exit fullscreen");
  const board = id("board");
  const grid = skirmishGrid();
  async function position(column: number, row: number) {
    const bounds = await board.boundingBox();
    const tile = grid.cell(column, row);
    if (!bounds || !tile) throw Error("Missing board");
    const p = boardLayout(grid, undefined, bounds).project(tile);
    return { x: p.left * bounds.width, y: p.top * bounds.height };
  }
  const far = await position(11, 0);
  await board.hover({ position: far });
  await expect(id("cursor")).toContainText("2 AP");
  const first = await position(7, 6);
  await board.hover({ position: first });
  await expect(id("cursor")).toHaveText("6 hexes · 1 AP");
  await board.click({ position: first });
  await expect(id("action-move")).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(id("action-move")).toHaveCount(0);
  await expect(page.getByTestId("game-fullscreen")).toHaveAccessibleName("Exit fullscreen");
  await expect(id("unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  await board.click({ position: first, modifiers: ["Shift"] });
  await expect(id("unit-0")).toHaveAccessibleName(/2 of 3 AP/);
  await board.hover({ position: far });
  await expect(id("cursor")).toContainText("2 AP");
  await expect(id("unit-0").locator("[data-cost=true]")).toHaveCount(2);
  await board.click({ position: far });
  await expect(id("action-move")).toContainText("2 AP");
  await expect(id("unit-0")).toHaveAccessibleName(/2 of 3 AP/);
  await page.keyboard.press("Backspace");
  await expect(id("action-move")).toHaveCount(0);
  await expect(id("unit-0")).toHaveAccessibleName(/2 of 3 AP/);
  await board.click({ position: far });
  await id("action-move").click();
  await expect(id("unit-0")).toHaveAccessibleName(/0 of 3 AP/);
  await expect(id("action-move")).toHaveCount(0);
});

test("Fullscreen Cancel clears a targeted approach without spending or leaving fullscreen", async ({
  page,
}) => {
  await openSkirmish(page, 10, "ranger");
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page);
  await expect(id("power")).toBeEnabled();
  await page.getByTestId("game-fullscreen").click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await id("power").click();
  await id("unit-2").click();
  await expect(id("action-approach-power")).toBeFocused();
  await id("hotbar").getByRole("button", { name: "Cancel selection" }).click();
  await expect(id("action-approach-power")).toHaveCount(0);
  await expect(id("power")).toHaveAttribute("aria-pressed", "false");
  await expect(id("unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(true);
});

test("prepares the opening hotbar and spends the remaining potion after victory", async ({
  page,
}) => {
  test.setTimeout(60000);
  await openSkirmish(page, 1);
  await page.getByTestId("hex-launch").click();
  await page
    .getByRole("region", { name: "Intermission" })
    .getByRole("button", { name: "Wizard", exact: true })
    .click();
  const blink = page.getByRole("checkbox", { name: "Blink Step" });
  await expect(blink).toBeDisabled();
  await page.getByRole("checkbox", { name: "Burning Hands" }).uncheck();
  await blink.check();
  await page.getByRole("checkbox", { name: "Fire Bolt" }).uncheck();
  await expect(page.getByText("Cantrips · 2/3 active")).toBeVisible();
  await page.getByTestId("hex-start-wave").click();
  await expect(page.getByRole("button", { name: "Blink Step", exact: true })).toBeVisible();
  await expect(page.getByTestId("hex-fireBolt")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Burning Hands", exact: true })).toHaveCount(0);
  await reachIntermission(page);
  const drink = page.getByRole("button", { name: "Drink potion · Fighter" });
  await drink.click();
  await expect(drink).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("Fighter drank");
  await page.getByTestId("hex-start-wave").click();
  await page.getByRole("button", { name: "Party details" }).click();
  const sheet = page.getByTestId("hex-character-sheet");
  await sheet.getByRole("button", { name: /Fighter/ }).click();
  await expect(sheet).toContainText("Healing Potion × 0");
});
