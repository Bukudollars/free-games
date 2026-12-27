import type { Ability } from "./combat-calculator";
import type { HexGrid, HexTile } from "./hex-grid";
export type Mode = "move" | Ability | null;
export interface Highlights {
  selected?: HexTile;
  moves: Map<HexTile, number>;
  targets: HexTile[];
  healing?: boolean;
  dimMoves?: boolean;
  hover?: HexTile;
  path: HexTile[];
}

// A fixed orthographic view lets both the DOM labels and pointer use the
// exact same ground-plane projection as Babylon, at any render resolution.
export function boardLayout(grid: HexGrid) {
  const width = grid.width + grid.radius * 1.2;
  const height = (grid.depth + grid.radius * 1.7) * 0.84;
  const center = grid.radius * 0.36;
  const elevation = Math.sqrt(1 - 0.84 ** 2);
  return {
    width,
    height,
    center,
    elevation,
    project(tile: HexTile) {
      const { x, z } = grid.world(tile);
      return { left: 0.5 + x / width, top: 0.5 - (z * 0.84 - center * elevation) / height };
    },
    pick(left: number, top: number) {
      return grid.fromWorld(
        (left - 0.5) * width,
        ((0.5 - top) * height + center * elevation) / 0.84,
      );
    },
  };
}
