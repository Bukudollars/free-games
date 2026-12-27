import type { Character } from "./character";
import type { Ability } from "./combat-calculator";
import type { Rules } from "./config";
import { isFeat } from "./feats";
import { type Axial, distance, type HexGrid, type HexTile } from "./hex-grid";

export type Cover = "none" | "partial" | "heavy" | "full";
export interface Terrain {
  cover: Cover;
  height: number;
  fireOver?: boolean;
  shelter?: boolean;
  destructible?: boolean;
}

export function eligible(tile: HexTile) {
  return tile.terrain?.cover === "partial" && tile.terrain.shelter;
}
export function protection(unit: Character) {
  const state = unit.shelter;
  return state &&
    unit.hp &&
    state.position === unit.tile &&
    state.source.terrain === state.terrain &&
    eligible(state.source)
    ? state.source
    : undefined;
}

// A pointy hex is the intersection of three closed strips in axial space.
// Clip the segment against each strip, retaining edge and vertex ties.
function axes({ q, r }: Axial) {
  return [2 * q + r, q + 2 * r, q - r];
}
export function supercover(grid: HexGrid, from: HexTile, to: HexTile) {
  const a = axes(from),
    b = axes(to);
  const hits: { tile: HexTile; entry: number; exit: number }[] = [];
  for (const tile of grid.tiles) {
    const center = axes(tile);
    let entry = 0,
      exit = 1;
    for (let i = 0; i < 3; i++) {
      const d = b[i] - a[i],
        c = center[i] - a[i];
      if (!d) {
        if (Math.abs(c) > 1) {
          exit = -1;
          break;
        }
        continue;
      }
      const lo = (c - 1) / d,
        hi = (c + 1) / d;
      entry = Math.max(entry, Math.min(lo, hi));
      exit = Math.min(exit, Math.max(lo, hi));
    }
    if (entry <= exit) hits.push({ tile, entry, exit });
  }
  return hits.sort((x, y) => x.entry - y.entry || x.tile.id - y.tile.id);
}

export function sight(
  grid: HexGrid,
  attacker: Character,
  target: Character,
  config: Rules,
  ability: Ability = "attack",
  from = attacker.tile,
) {
  const to = target.tile;
  const hits = supercover(grid, from, to);
  const protectedBy = protection(target);
  let cover: Cover = "none";
  let source: HexTile | undefined;
  for (const { tile, entry, exit } of hits) {
    if (
      tile.solidEdges?.some((id) =>
        hits.some((other) => other.tile.id === id && other.entry <= exit && other.exit >= entry),
      ) ||
      tile.terrain?.cover === "full"
    ) {
      return { cover: "full" as const, source: tile, bonus: 0, ignored: false };
    }
    if (tile === from || tile === to) continue;
    const terrain = tile.terrain;
    const low = terrain?.cover === "partial" && !(terrain.fireOver && distance(from, tile) === 1);
    if (terrain?.cover === "heavy" || (low && tile === protectedBy)) {
      cover = "heavy";
      source = tile;
    } else if (
      cover === "none" &&
      (low || (tile.occupant !== null && tile.occupant !== attacker.id))
    ) {
      cover = "partial";
      source = tile;
    }
  }
  const feat = isFeat(ability) ? config.feats[ability] : undefined;
  const ignored = cover === "partial" && !!feat?.ignoresPartialCover;
  const melee = ability === "attack" ? attacker.attack === "melee" : feat?.weapon === "melee";
  const bonus = ignored || melee || cover === "none" ? 0 : config.coverBonus[cover];
  return { cover, source, bonus, ignored };
}
