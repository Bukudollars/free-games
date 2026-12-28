import { expect, type Page, test } from "@playwright/test";
import { boardLayout } from "../apps/frontend/src/lib/hex/board";
import { HexGrid } from "../apps/frontend/src/lib/hex/hex-grid";
import { launchBattle, openSkirmish } from "./hex-skirmish";

async function launch(page: Page, seed: number, scenario?: "cleric") {
  await openSkirmish(page, seed, scenario);
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  await launchBattle(page);
  await expect(id("unit-4")).toBeVisible();
  const sheet = id("character-sheet");
  const member = (name: string) => sheet.getByRole("button", { name, exact: true });
  return { id, sheet, member, party: id("party"), close: member("Close party details") };
}

test("Party inspection preserves a pending aimed shot, turn and collapsed sidebar", async ({
  page,
}) => {
  const { id, sheet, member, party, close } = await launch(page, 2);
  await page.getByRole("button", { name: "Hide sidebar" }).click();
  await id("aimed").click();
  await id("unit-2").click();
  await id("action-aimed").focus();
  const odds = await id("odds").innerText();
  const before = await id("log").textContent();
  await party.press("Enter");
  await expect(member("Ranger")).toHaveAttribute("aria-pressed", "true");
  await expect(sheet).toContainText("Aimed Shot");
  await expect(sheet).toContainText("Flurry");
  await expect(sheet).toContainText("Archery");
  await expect(sheet).toContainText("Longbow");
  await member("Fighter").press("Space");
  await expect(sheet).toContainText("Power Attack");
  await expect(sheet).toContainText("Proficiency increases to +3 at level 5.");
  const feats = sheet
    .locator("section:has(> h4)")
    .filter({ has: page.getByRole("heading", { name: "Feats", exact: true }) });
  for (const name of ["Dueling", "Reactive Strike", "Shield Block", "Second Wind"])
    await expect(feats).toContainText(name);
  await expect(feats).not.toContainText("Shield Proficiency");
  const proficiencies = sheet.getByRole("region", { name: "Proficiencies" });
  await expect(proficiencies).toContainText("Simple, Martial");
  await expect(proficiencies.locator("dt:text-is('Spellcasting') + dd")).toHaveText("None");
  await expect(proficiencies).toContainText("STR +6, CON +5");
  await expect(proficiencies).toContainText("light, medium, heavy");
  await expect(proficiencies).toContainText("Proficient");
  await expect(proficiencies).not.toContainText("Raise Shield");
  await expect(sheet).toContainText("Raise Shield");
  await expect(sheet).toContainText("Chain Mail");
  await expect(sheet).toContainText("Weapon proficiency +2");
  await member("Cleric").click();
  await expect(proficiencies).toContainText("WIS · Proficient");
  await expect(sheet).toContainText("Scale Mail");
  await expect(sheet).toContainText("Cure Wounds");
  await expect(sheet).toContainText("Channel Divinity 1/1");
  await member("Wizard").click();
  await expect(proficiencies).toContainText("Quarterstaff, Light Crossbow");
  await expect(proficiencies).toContainText("INT · Proficient");
  await expect(proficiencies).toContainText("Not proficient");
  await expect(proficiencies).toContainText("None");
  await expect(sheet).toContainText("Magic Missile");
  await expect(sheet).toContainText("Quarterstaff");
  await expect(sheet).toContainText("10/10");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(party).toBeFocused();
  await expect(id("turn")).toContainText("Ranger");
  await expect(id("unit-4")).toHaveAccessibleName(/3 of 3 AP/);
  await expect(id("log")).toBeHidden();
  expect(await id("log").textContent()).toBe(before);
  await expect(id("odds")).toHaveText(odds, { useInnerText: true });
  await id("action-aimed").click();
  await expect(id("unit-4")).toHaveAccessibleName(/1 of 3 AP/);
  await party.click();
  await expect(member("Wizard")).toHaveAttribute("aria-pressed", "true");
  await member("Ranger").click();
  await expect(sheet).toContainText("1/3");
  await expect(sheet).toContainText("Attacks this turn 1");
  await close.click();
  await expect(page.getByRole("button", { name: "Show sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "End Turn" }).click();
  await expect(id("turn")).not.toContainText("Ranger");
});

test("Party details refresh after healing and fit small embedded and fullscreen layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { id, sheet, member, party, close } = await launch(page, 27, "cleric");
  await id("healing-word").click();
  await party.click();
  await expect(sheet).toContainText("2/10");
  await expect(sheet).toContainText("9/9");
  await page.keyboard.press("PageDown");
  await expect
    .poll(() =>
      sheet.getByRole("region", { name: "Cleric character sheet" }).evaluate((el) => el.scrollTop),
    )
    .toBeGreaterThan(0);
  await close.click();
  await expect(id("healing-word")).toHaveAttribute("aria-pressed", "true");
  await id("unit-5").click();
  await id("action-heal").click();
  await expect(id("unit-5")).toHaveAccessibleName(/6 HP, 2 of 3 AP/);
  const fullscreen = page.getByTestId("game-fullscreen");
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await fullscreen.click();
    await expect(id("dialog")).toHaveAttribute("data-fullscreen", "true");
    await party.click();
    await expect(sheet).toContainText("6/10");
    await expect(sheet).toContainText("6/9");
    await expect(sheet).toContainText("2/3");

    await expect(close).toBeInViewport();
    await expect(member("Cleric")).toBeInViewport();
    await expect
      .poll(() =>
        sheet
          .getByRole("region", { name: "Cleric character sheet" })
          .evaluate((el) => el.scrollWidth === el.clientWidth),
      )
      .toBe(true);
    await member("Wizard").click();
    await expect(sheet).toContainText("Fire Bolt");
    await member("Cleric").click();
    await page.keyboard.press("Escape");
    await expect(party).toBeFocused();
    await expect(id("dialog")).toHaveAttribute("data-fullscreen", "true");
    await fullscreen.click();
    await expect(id("dialog")).toHaveAttribute("data-fullscreen", "false");
  }
  await expect(id("stats")).toBeVisible();
  await expect(id("turn")).toContainText("Cleric");
});

test("Opening the party sheet keeps the selected movement route", async ({ page }) => {
  const { id, party, member, close } = await launch(page, 4480);
  const grid = new HexGrid();
  const tile = grid.cell(7, 6);
  const bounds = await id("board").boundingBox();
  if (!tile || !bounds) throw Error("Missing movement tile");
  const pos = boardLayout(grid).project(tile);
  await id("board").click({ position: { x: pos.left * bounds.width, y: pos.top * bounds.height } });
  await expect(id("action-move")).toBeVisible();
  await party.click();
  await member("Wizard").click();
  await close.click();
  await expect(id("unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  await id("action-move").click();
  await expect(id("unit-0")).toHaveAccessibleName(/2 of 3 AP/);
  await expect(id("log")).toContainText("Fighter moved 6 hexes");
});

test("party portraits share character blocks and respect live switch costs", async ({ page }) => {
  await openSkirmish(page, 2);
  await page.getByTestId("hex-launch").click();
  const prep = page.getByRole("region", { name: "Intermission" });
  await prep.getByRole("button", { name: "Wizard", exact: true }).click();
  await expect(prep.getByRole("checkbox", { name: "Fire Bolt" })).toBeChecked();
  await prep.getByRole("button", { name: "Ranger", exact: true }).click();
  await expect(prep.getByRole("button", { name: "Weapon sets · Free" })).toBeEnabled();
  await page.getByTestId("hex-start-wave").click();
  await page.getByTestId("hex-party").click();
  const sheet = page.getByTestId("hex-character-sheet");
  for (const name of ["Stats", "Feats", "Spells", "Equipment"])
    await expect(sheet.getByRole("heading", { name, exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Fighter", exact: true }).click();
  await expect(sheet.getByRole("button", { name: "Weapon sets · 1 AP" })).toBeDisabled();
  await sheet.getByRole("button", { name: "Ranger", exact: true }).click();
  await sheet.getByRole("button", { name: "Weapon sets · 1 AP" }).click();
  await page.getByTestId("hex-set-2").click();
  await expect(page.getByTestId("hex-unit-4")).toHaveAccessibleName(/2 of 3 AP/);
});

test("Hunt Prey previews and marks the confirmed enemy", async ({ page }) => {
  const { id } = await launch(page, 2);
  await expect(id("huntedShot")).toHaveAttribute("aria-disabled", "true");
  await id("huntPrey").click();
  await id("unit-2").click();
  await expect(id("unit-2")).not.toContainText("Prey");
  await id("action-huntPrey").click();
  await expect(id("unit-2")).toHaveAccessibleName(/hunted by Ranger/);
  await expect(id("unit-2")).toContainText("Prey");
  await id("huntedShot").click();
  await id("unit-2").click();
  await expect(id("odds")).toContainText("Shot 2");
  await expect(id("odds")).toContainText("MAP −3");
  await id("action-huntedShot").click();
  await expect(id("unit-4")).toHaveAccessibleName(/1 of 3 AP/);
  await expect(id("huntedShot")).toHaveAttribute("aria-disabled", "true");
});
