import { type Rules, rules } from "./config";
import type { Terrain } from "./cover";
export interface Axial {
  q: number;
  r: number;
}
export interface HexTile extends Axial {
  id: number;
  elevation: number;
  stairs?: { lower: number; upper: number; ramp?: boolean };
  crossings?: Map<number, Crossing>;
  blocked: boolean;
  terrain?: Terrain;
  solidEdges?: number[];
  occupant: number | null;
}
export type Crossing = "wall" | "ladder";
export function crossing(a: HexTile, b: HexTile): Crossing | undefined {
  // A stair is a channel, including on the side facing level ground.
  if (a.stairs || b.stairs) {
    const stair = a.stairs ?? b.stairs;
    const other = a.stairs ? b : a;
    return stair && (other.id === stair.lower || other.id === stair.upper) ? undefined : "wall";
  }
  if (a.elevation === b.elevation) return;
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
          elevation: 0,
          blocked: false,
          occupant: null,
        });
      }
  }
  applyRelief(relief: Rules["relief"]) {
    for (const [cell, level] of relief.levels) {
      const tile = this.cell(...cell);
      if (!Number.isSafeInteger(level) || level < 0)
        throw Error("Elevation must be a non-negative integer.");
      if (tile) tile.elevation = level;
    }
    for (const [bottom, step, top] of relief.stairs) {
      const lower = this.cell(...bottom),
        tile = this.cell(...step),
        upper = this.cell(...top);
      if (!tile || !lower || !upper) continue;
      if (
        tile.blocked ||
        lower.blocked ||
        upper.blocked ||
        tile.stairs ||
        lower.stairs ||
        upper.stairs ||
        distance(tile, lower) !== 1 ||
        distance(tile, upper) !== 1 ||
        lower.q + upper.q !== 2 * tile.q ||
        lower.r + upper.r !== 2 * tile.r ||
        upper.elevation !== lower.elevation + 1
      )
        throw Error("Stairs require opposite open landings one level apart.");
      tile.elevation = lower.elevation;
      tile.stairs = { lower: lower.id, upper: upper.id };
    }
    for (const [a, b, kind] of relief.edges) {
      const tile = this.cell(...a),
        next = this.cell(...b);
      if (!tile || !next) continue;
      if (
        distance(tile, next) !== 1 ||
        tile.stairs ||
        next.stairs ||
        tile.elevation === next.elevation
      )
        throw Error("A cliff edge must join adjacent, non-stair tiles at different levels.");
      tile.crossings ??= new Map();
      tile.crossings.set(next.id, kind);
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
    return tile.elevation * this.radius * Math.sqrt(3);
  }
  surfaceHeight(tile: HexTile) {
    return tile.stairs
      ? (this.height(tile) + this.height(this.tiles[tile.stairs.upper])) / 2
      : this.height(tile);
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
