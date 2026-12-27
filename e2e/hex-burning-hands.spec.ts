import { expect, test } from "@playwright/test";
import { launchBattle, openSkirmish } from "./hex-skirmish";

test("Burning Hands previews a cone, cancels and moves before resolving one cast", async ({
  page,
}) => {
  await openSkirmish(page, 1);
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  await id("burningHands").click();
  await id("unit-1").click();
  await expect(id("cone-preview")).toContainText("3d6 fire · DEX save DC 14");
  const action = id("action-approach-burningHands");
  await expect(action).toContainText("3 AP");
  await page.keyboard.press("Escape");
  await expect(id("unit-3")).toHaveAccessibleName(/3 of 3 AP/);
  await expect(page.getByRole("meter", { name: "Wizard mana" })).toHaveAttribute("value", "18");
  await id("unit-1").click();
  await action.press("Enter");
  await expect(id("log")).toContainText("Wizard · Burning Hands · 3d6");
  await expect(id("log")).toContainText("Imp · DEX save");
  await expect(id("log")).toContainText("−3 MP");
});
