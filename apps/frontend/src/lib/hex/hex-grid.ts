import { rules } from "./config";
import type { Terrain } from "./cover";
export interface Axial {
  q: number;
  r: number;
}
export interface HexTile extends Axial {
  id: number;
  elevation?: number;
  crossings?: Map<number, Crossing>;
  blocked: boolean;
  terrain?: Terrain;
  solidEdges?: number[];
  occupant: number | null;
}
export type Crossing = "wall" | "ladder" | "ramp";
export function crossing(a: HexTile, b: HexTile): Crossing | undefined {
  if ((a.elevation ?? 0) === (b.elevation ?? 0)) return;
  return a.crossings?.get(b.id) ?? b.crossings?.get(a.id) ?? "wall";
}
export const directions = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;
export function distance(a: Axial, b: Axial) {
  const q = a.q - b.q,
    r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}
export function walkable(tile: HexTile) {
  return !tile.blocked && tile.occupant === null;
}

// Axial coordinates with staggered row bounds keep the footprint rectangular.
export class HexGrid {
  readonly tiles: HexTile[] = [];
  readonly width: number;
  readonly depth: number;
  constructor(
    readonly columns = rules.columns,
    readonly rows = rules.rows,
    readonly radius = rules.radius,
  ) {
    this.width = Math.sqrt(3) * radius * (columns + (rows > 1 ? 0.5 : 0));
    this.depth = radius * (1.5 * rows + 0.5);
    for (let r = 0; r < rows; r++)
      for (let col = 0; col < columns; col++) {
        this.tiles.push({
          q: col - Math.floor(r / 2),
          r,
          id: this.tiles.length,
          blocked: false,
          occupant: null,
        });
      }
  }
  at(q: number, r: number): HexTile | undefined {
    const col = q + Math.floor(r / 2);
    if (col < 0 || col >= this.columns || r < 0 || r >= this.rows) return;
    return this.tiles[r * this.columns + col];
  }
  cell(column: number, row: number) {
    return this.at(column - Math.floor(row / 2), row);
  }
  neighbors(tile: Axial) {
    const result: HexTile[] = [];
    for (const [q, r] of directions) {
      const next = this.at(tile.q + q, tile.r + r);
      if (next) result.push(next);
    }
    return result;
  }
  height(tile: HexTile) {
    return (tile.elevation ?? 0) * this.radius * 0.6;
  }
  world({ q, r }: Axial) {
    return {
      x: Math.sqrt(3) * this.radius * (q + r / 2 + 0.5) - this.width / 2,
      z: (r * 1.5 + 1) * this.radius - this.depth / 2,
    };
  }
  fromWorld(x: number, z: number) {
    const fr = ((z + this.depth / 2) / this.radius - 1) / 1.5;
    const fq = (x + this.width / 2) / (Math.sqrt(3) * this.radius) - 0.5 - fr / 2;
    const fs = -fq - fr;
    let q = Math.round(fq),
      r = Math.round(fr);
    const s = Math.round(fs),
      dq = Math.abs(q - fq),
      dr = Math.abs(r - fr),
      ds = Math.abs(s - fs);
    if (dq > dr && dq > ds) q = -r - s;
    else if (dr > ds) r = -q - s;
    return this.at(q, r);
  }
}
