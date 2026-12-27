import { expect, test } from "@playwright/test";
import { boardLayout } from "../apps/frontend/src/lib/hex/board";
import { HexGrid } from "../apps/frontend/src/lib/hex/hex-grid";

test("Hex Tactics previews, cancels, moves, fights through victory and restarts", async ({
  page,
}) => {
  await page.goto("/?testMode=true&seed=1340");
  await page.getByTestId("hex-launch").click();
  const board = page.getByTestId("hex-board");
  const dialog = page.getByTestId("hex-dialog");
  const move = dialog.getByRole("button", { name: "Move", exact: true });
  await expect(move).toBeEnabled();
  const bounds = await board.boundingBox();
  if (!bounds) throw Error("Missing board");
  const grid = new HexGrid(),
    layout = boardLayout(grid);
  function position(column: number, row: number) {
    const tile = grid.cell(column, row);
    if (!tile) throw Error("Invalid destination");
    const { left, top } = layout.project(tile);
    return { x: left * bounds.width, y: top * bounds.height };
  }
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
  await expect(dialog).toContainText("2 AP");
  await board.click({ position: position(8, 7) });
  await expect(dialog).toContainText("Choose a red target");
  // Hold the transient labels while checking the instant enemy turn.
  await page.addStyleTag({ content: ".hex-impact {animation-play-state: paused}" });
  const end = dialog.getByRole("button", { name: "End Turn" });
  await page.getByTestId("hex-unit-1").click();
  const impacts = page.getByTestId("hex-impact");
  await expect(impacts).toHaveText(["HIT −9", "MISS"]);
  await expect(dialog.getByRole("heading", { name: "Mage" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Magic Bolt" })).toBeEnabled();
  await page.getByTestId("hex-unit-1").click();
  await expect(impacts.last()).toHaveText("CRIT! −16");
  await expect(page.getByTestId("hex-log")).toContainText("Mage · Magic Bolt → Imp");
  await end.click();
  await page.getByTestId("hex-unit-2").click();
  await expect(page.getByTestId("hex-log")).toContainText("Victory");
  await dialog.getByRole("button", { name: "Play again" }).click();
  await expect(impacts).toHaveCount(0);
  await expect(dialog).toContainText("Round 1");
  await expect(dialog).toContainText("3 AP");
  await expect(page.getByTestId("hex-unit-1")).toBeVisible();
  await end.click();
  await end.click();
  await expect(dialog).toContainText("Round 2");
});
