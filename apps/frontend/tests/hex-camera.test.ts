import { expect, it } from "vitest";
import { boardLayout, changeView, fullBoard, maxZoom } from "../src/lib/hex/board";
import { HexGrid } from "../src/lib/hex/hex-grid";

it("keeps the pointer anchored when zooming and moves the same ground point during a pinch", () => {
  const grid = new HexGrid(9, 7, 1.25);
  const tile = grid.tiles[22];
  const { left: x, top: y } = boardLayout(grid).project(tile);
  const view = changeView(fullBoard, 2, { x, y });
  expect(boardLayout(grid, view).pick(x, y)).toBe(tile);
  const after = changeView(view, 1.5, { x, y }, { x: 0.6, y: 0.4 });
  const layout = boardLayout(grid, after);
  expect(layout.project(tile).left).toBeCloseTo(0.6);
  expect(layout.project(tile).top).toBeCloseTo(0.4);
  expect(layout.pick(0.6, 0.4)).toBe(tile);
  for (const t of grid.tiles) {
    const pos = layout.project(t);
    expect(layout.pick(pos.left, pos.top)).toBe(t);
  }
});

it("keeps the viewport inside the board and restores full bounds when zooming out", () => {
  const view = changeView(fullBoard, 10);
  expect(view.zoom).toBe(maxZoom);
  const corner = changeView(view, 1, { x: 0, y: 1 }, { x: 10, y: -10 });
  expect(corner).toEqual({ zoom: maxZoom, left: 0, top: 1 - 1 / maxZoom });
  expect(changeView(corner, 0.1)).toEqual(fullBoard);
});

it.each([
  { width: 360, height: 820 },
  { width: 1360, height: 380 },
])(
  "fills a $width × $height panel without stretching or picking the surrounding plaza",
  (viewport) => {
    const grid = new HexGrid();
    const layout = boardLayout(grid, fullBoard, viewport);
    expect(layout.width / layout.height).toBeCloseTo(viewport.width / viewport.height);
    expect(layout.pick(0.01, 0.01)).toBeUndefined();
    expect(layout.pick(0.99, 0.99)).toBeUndefined();
    for (const tile of grid.tiles) {
      const { left, top } = layout.project(tile);
      expect(left * viewport.width).toBeLessThan(viewport.width - 44);
      expect(left).toBeGreaterThan(0);
      expect(top).toBeGreaterThan(0);
      expect(top).toBeLessThan(1);
      expect(layout.pick(left, top)).toBe(tile);
    }
  },
);
