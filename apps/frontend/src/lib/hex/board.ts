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
export function boardLayout(grid: HexGrid, view = fullBoard) {
  const width = grid.width + grid.radius * 1.2;
  const height = (grid.depth + grid.radius * 1.7) * 0.84;
  const center = grid.radius * 0.36;
  const elevation = Math.sqrt(1 - 0.84 ** 2);
  const left = (view.left - 0.5) * width;
  const top = (0.5 - view.top) * height;
  const w = width / view.zoom;
  const h = height / view.zoom;
  return {
    width,
    height,
    center,
    elevation,
    bounds: { orthoLeft: left, orthoRight: left + w, orthoTop: top, orthoBottom: top - h },
    project(tile: HexTile) {
      const { x, z } = grid.world(tile);
      return { left: (x - left) / w, top: (top - z * 0.84 + center * elevation) / h };
    },
    pick(x: number, y: number) {
      return grid.fromWorld(left + x * w, (top - y * h + center * elevation) / 0.84);
    },
  };
}
