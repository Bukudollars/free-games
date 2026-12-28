import type { Page } from "@playwright/test";
import { compactArena } from "../apps/frontend/src/lib/hex/config";
import { HexGrid } from "../apps/frontend/src/lib/hex/hex-grid";

// Use the same fixed small encounter as the scripted unit tests in this page only.
export async function openSkirmish(
  page: Page,
  seed: number,
  scenario?: "fighter" | "recovery" | "cleric" | "ranger",
) {
  await page.goto(`/?testMode=true&seed=${seed}`);
  await page.getByTestId("hex-launch").waitFor();
  await page.evaluate(async (scenario) => {
    const fixture = "/tests/hex-fixture.ts";
    const { installSkirmish } = await import(fixture);
    installSkirmish(scenario);
  }, scenario);
}

export async function launchBattle(page: Page, spell?: string) {
  await page.getByTestId("hex-launch").click();
  if (spell) {
    const wizard = spell === "Chromatic Orb" || spell === "Blink Step";
    await page
      .getByRole("region", { name: "Intermission" })
      .getByRole("button", { name: wizard ? "Wizard" : "Cleric", exact: true })
      .click();
    await page.getByRole("checkbox", { name: wizard ? "Burning Hands" : "Cure Wounds" }).uncheck();
    await page.getByRole("checkbox", { name: spell }).check();
  }
  await page.getByTestId("hex-start-wave").click();
}

export function skirmishGrid() {
  return new HexGrid(compactArena.columns, compactArena.rows);
}
