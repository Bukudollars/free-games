import { expect, test } from "@playwright/test";
import { boardLayout } from "../apps/frontend/src/lib/hex/board";
import { HexGrid } from "../apps/frontend/src/lib/hex/hex-grid";
import { launchBattle, openSkirmish } from "./hex-skirmish";

test("Burning Hands previews a cone, cancels and moves before resolving one cast", async ({
  page,
}) => {
  await openSkirmish(page, 1);
  const id = (name: string) => page.getByTestId(`hex-${name}`);
  await launchBattle(page);
  const grid = new HexGrid();
  const board = id("board");
  const rect = await board.boundingBox();
  if (!rect) throw Error("Missing board");
  const clickHex = async (col: number, row: number) => {
    const tile = grid.cell(col, row);
    if (!tile) throw Error("Missing hex");
    const { left, top } = boardLayout(grid).project(tile);
    await board.click({ position: { x: left * rect.width, y: top * rect.height } });
  };
  await id("burningHands").click();
  await id("unit-1").click();
  await expect(id("cone-center")).toHaveCount(0);
  await clickHex(6, 8);
  await expect(id("cone-center")).toBeVisible();
  await clickHex(5, 8);
  await expect(id("cone-preview")).toHaveCount(0);
  await id("unit-1").click();
  await expect(id("cone-preview")).toContainText("3d6 fire · DEX save DC 14");
  const action = id("action-approach-burningHands");
  await expect(action).toContainText("3 AP");
  await page.keyboard.press("Escape");
  await expect(id("unit-3")).toHaveAccessibleName(/3 of 3 AP/);
  await expect(page.getByRole("meter", { name: "Wizard mana" })).toHaveAttribute("value", "10");
  await id("unit-1").click();
  await expect(action).toContainText("Move 4");
  await page.keyboard.press("Backspace");
  await expect(id("cone-center")).toHaveCount(0);
  await id("burningHands").click();
  await clickHex(6, 8);
  await clickHex(9, 8);
  await expect(id("cone-preview")).toContainText("Imp");
  await action.press("Enter");
  await expect(id("log")).toContainText("Wizard moved 4 hexes");
  await expect(id("log")).toContainText("Wizard · Burning Hands · 3d6");
  await expect(id("log")).toContainText("Imp · DEX save");
  await expect(id("log")).toContainText("−3 MP");
});
