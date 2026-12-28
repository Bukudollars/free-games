import { expect, test } from "@playwright/test";
import { boardLayout } from "../apps/frontend/src/lib/hex/board";
import { launchBattle, openSkirmish, skirmishGrid } from "./hex-skirmish";

test("wheel and drag keep movement previews aligned without committing an action", async ({
  page,
}) => {
  await openSkirmish(page, 4480);
  await launchBattle(page);
  const board = page.getByTestId("hex-board");
  const fighter = page.getByTestId("hex-unit-0");
  const fit = page.getByRole("button", { name: "Fit battlefield" });
  const grid = skirmishGrid();
  const dest = grid.cell(1, 5);
  const rect = await board.boundingBox();
  if (!dest || !rect) throw Error("Missing board or tile");
  const pos = boardLayout(grid, undefined, rect).project(dest);
  const x = rect.x + pos.left * rect.width,
    y = rect.y + pos.top * rect.height;
  const dx = rect.width * 0.1,
    dy = rect.height * 0.1;
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -350);
  await expect(fit).toHaveText("165%");
  const before = await fighter.boundingBox();
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId("hex-action-move")).toHaveCount(0);
  await expect(fighter).toHaveAccessibleName(/3 of 3 AP/);
  const after = await fighter.boundingBox();
  if (!before || !after) throw Error("Missing fighter");
  expect(after.x - before.x).toBeCloseTo(dx, 0);
  expect(after.y - before.y).toBeCloseTo(dy, 0);
  await page.mouse.click(x + dx, y + dy);
  await expect(page.getByTestId("hex-action-move")).toContainText("1 AP");
  await fit.click();
  await expect(fit).toHaveText("100%");
  await page.getByTestId("hex-action-move").click();
  await expect(fighter).toHaveAccessibleName(/2 of 3 AP/);
  await board.press("+");
  await expect(fit).toHaveText("125%");
  await board.press("Shift+ArrowRight");
  await board.press("0");
  await expect(fit).toHaveText("100%");
});

test("touch pinch and zoom buttons work without selecting a tile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await openSkirmish(page, 4480);
  await launchBattle(page);
  const rect = await page.getByTestId("hex-board").boundingBox();
  if (!rect) throw Error("Missing board");
  const cdp = await page.context().newCDPSession(page);
  const points = (d: number) =>
    [-d, d].map((offset, id) => ({
      x: rect.x + rect.width / 2 + offset,
      y: rect.y + rect.height / 2,
      id,
    }));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(30) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(60) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const fit = page.getByRole("button", { name: "Fit battlefield" });
  await expect(fit).toHaveText("200%");
  await expect(page.getByRole("group", { name: "Tile actions" })).toHaveCount(0);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(fit).toHaveText("160%");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(fit).toHaveText("200%");
  await fit.click();
  await expect(fit).toHaveText("100%");
});

test("deselecting the initial Move allows camera-only drags and ignores movement clicks", async ({
  page,
}) => {
  await openSkirmish(page, 4480);
  await launchBattle(page);
  const id = (key: string) => page.getByTestId(`hex-${key}`);
  const board = id("board");
  const move = id("move");
  await expect(move).toHaveAttribute("aria-pressed", "true");
  await move.click();
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await expect(id("guidance")).toContainText("Zoom in to pan");
  const grid = skirmishGrid();
  const dest = grid.cell(1, 5);
  const rect = await board.boundingBox();
  if (!dest || !rect) throw Error("Missing board or tile");
  const pos = boardLayout(grid, undefined, rect).project(dest);
  const x = rect.x + pos.left * rect.width,
    y = rect.y + pos.top * rect.height;
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -350);
  await expect(id("guidance")).toContainText("Drag to pan");
  await page.mouse.click(x, y);
  await page.keyboard.down("Shift");
  await page.mouse.click(x, y);
  await page.keyboard.up("Shift");
  await expect(id("cursor")).toHaveCount(0);
  await expect(id("action-move")).toHaveCount(0);
  const before = await id("unit-0").boundingBox();
  await page.mouse.down();
  await page.mouse.move(x + 50, y, { steps: 5 });
  await page.mouse.up();
  const after = await id("unit-0").boundingBox();
  if (!before || !after) throw Error("Missing fighter");
  expect(after.x - before.x).toBeCloseTo(50, 0);
  await expect(id("unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await move.click();
  await expect(move).toHaveAttribute("aria-pressed", "true");
  await page.mouse.click(x + 50, y);
  await expect(id("action-move")).toHaveText(/1 AP/);
  await page.keyboard.press("1");
  await expect(move).toHaveAttribute("aria-pressed", "false");
  await expect(id("action-move")).toHaveCount(0);
  await expect(id("guidance")).toContainText("Drag to pan");
});

test("the battlefield fills the panel and the surrounding plaza ignores movement clicks", async ({
  page,
}) => {
  await page.goto("/?testMode=true&seed=4480");
  await launchBattle(page);
  const board = page.getByTestId("hex-board");
  const field = page.locator(".hex-field");
  for (const [width, height] of [
    [1280, 600],
    [360, 820],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => board.boundingBox()).toEqual(await field.boundingBox());
    await expect
      .poll(() =>
        board.evaluate(
          (canvas) =>
            canvas instanceof HTMLCanvasElement &&
            Math.abs(canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight) <
              0.02,
        ),
      )
      .toBe(true);
    await board.click({ position: { x: 3, y: 3 }, modifiers: ["Shift"] });
    await expect(page.getByTestId("hex-action-move")).toHaveCount(0);
    await expect(page.getByTestId("hex-unit-0")).toHaveAccessibleName(/3 of 3 AP/);
  }
});
