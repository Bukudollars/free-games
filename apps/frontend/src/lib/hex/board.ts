import type { Ability } from "./combat-calculator";
import type { HexGrid, HexTile } from "./hex-grid";
export type Mode = "move" | "huntPrey" | Ability | null;
export interface Highlights {
  selected?: HexTile;
  moves: Map<HexTile, number>;
  targets: HexTile[];
  healing?: boolean;
  dimMoves?: boolean;
  hover?: HexTile;
  path: HexTile[];
}

export const fullBoard = { zoom: 1, left: 0, top: 0 };
export type BoardView = typeof fullBoard;
export const maxZoom = 4;
export type Point = { x: number; y: number };
const middle = { x: 0.5, y: 0.5 };

// The origin is a fraction of the full board. Keep the world point under
// the gesture's start at its new screen position, including during a pinch.
export function changeView(view: BoardView, scale: number, start = middle, end = start) {
  const zoom = Math.max(1, Math.min(maxZoom, view.zoom * scale));
  const bound = (n: number) => Math.max(0, Math.min(1 - 1 / zoom, n));
  return {
    zoom,
    left: bound(view.left + start.x / view.zoom - end.x / zoom),
    top: bound(view.top + start.y / view.zoom - end.y / zoom),
  };
}

// Babylon, labels and picking share the same orthographic bounds.
export function boardLayout(
  grid: HexGrid,
  view = fullBoard,
  viewport?: { width: number; height: number },
) {
  const heights = [...new Set(grid.tiles.map((tile) => grid.surfaceHeight(tile)))].sort(
    (a, b) => b - a,
  );
  // Keep the centers of the next row visible behind a one-level cliff.
  const depthScale = 0.91;
  const fitWidth = grid.width + grid.radius * 1.2;
  const fitHeight = (grid.depth + grid.radius * 1.7) * depthScale;
  // Leave the right-hand controls over the plaza, outside the fitted grid.
  const gutter = viewport ? Math.min(44, viewport.width * 0.2) : 0;
  const scale = viewport
    ? Math.min((viewport.width - gutter) / fitWidth, viewport.height / fitHeight)
    : 1;
  const width = viewport ? viewport.width / scale : fitWidth;
  const height = viewport ? viewport.height / scale : fitHeight;
  const center = grid.radius * 0.36;
  const elevation = Math.sqrt(1 - depthScale ** 2);
  const w = width / view.zoom;
  const h = height / view.zoom;
  // At extreme aspect ratios a zoomed viewport could otherwise show only paving.
  const limit = (value: number, extent: number) =>
    Math.max(-extent / 2, Math.min(extent / 2, value));
  const left = limit((view.left - 0.5) * width + w / 2, fitWidth) - w / 2 + gutter / (2 * scale);
  const top = limit((0.5 - view.top) * height - h / 2, fitHeight) + h / 2;
  return {
    width,
    height,
    center,
    depthScale,
    elevation,
    bounds: { orthoLeft: left, orthoRight: left + w, orthoTop: top, orthoBottom: top - h },
    project(tile: HexTile) {
      const { x, z } = grid.world(tile);
      return {
        left: (x - left) / w,
        top: (top - z * depthScale + (center - grid.surfaceHeight(tile)) * elevation) / h,
      };
    },
    pick(x: number, y: number) {
      for (const level of heights) {
        const tile = grid.fromWorld(
          left + x * w,
          (top - y * h + (center - level) * elevation) / depthScale,
        );
        if (tile && grid.surfaceHeight(tile) === level) return tile;
      }
    },
  };
}
