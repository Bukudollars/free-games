import { expect, test } from "@playwright/test";
import { launchBattle, openSkirmish } from "./hex-skirmish";

test("Pass keeps Shield Block for the next hit, then a block resumes the enemy turn", async ({
  page,
}) => {
  await openSkirmish(page, 52);
  await page.evaluate(async () => {
    const source = "/tests/hex-fixture.ts";
    const { installReactionEncounter } = await import(source);
    installReactionEncounter();
  });
  await launchBattle(page);
  const prompt = page.getByRole("dialog", { name: "Shield Block" });
  await expect(prompt).toContainText("3 incoming physical damage");
  await prompt.getByRole("button", { name: "Pass" }).press("Enter");
  await expect(prompt).toContainText("10/13 HP");
  await prompt.getByRole("button", { name: "Use Shield Block" }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.getByTestId("hex-log")).toContainText("Fighter · Shield Block");
  await expect(page.getByTestId("hex-turn")).toContainText("Wizard");
  await page.getByTestId("hex-party").click();
  const sheet = page.getByTestId("hex-character-sheet");
  await sheet.getByRole("button", { name: "Fighter", exact: true }).click();
  await expect(sheet).toContainText("Reaction · Spent");
});
