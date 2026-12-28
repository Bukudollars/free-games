import type { Character } from "./character";
import type { Ability } from "./combat-calculator";
import type { Rules } from "./config";
import { isFeat } from "./feats";
import { type Axial, distance, type HexGrid, type HexTile } from "./hex-grid";

const stages = ["none", "partial", "heavy", "full"] as const;
export type Cover = (typeof stages)[number];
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

// In axial coordinates 2*dot >= 3*abs(determinant) bounds a 60-degree cone.
export function coneTiles(grid: HexGrid, from: HexTile, aim: HexTile, range: number) {
  const x = aim.q - from.q,
    y = aim.r - from.r;
  return grid.tiles.filter((tile) => {
    if (tile === from || aim === from || distance(from, tile) > range) return false;
    const q = tile.q - from.q,
      r = tile.r - from.r;
    return (
      (2 * x + y) * q + (2 * y + x) * r >= 3 * Math.abs(x * r - y * q) &&
      !barrier(supercover(grid, from, tile))
    );
  });
}

export function visible(grid: HexGrid, from: HexTile, to: HexTile) {
  return !barrier(supercover(grid, from, to));
}
function barrier(hits: ReturnType<typeof supercover>) {
  return hits.find(
    ({ tile, entry, exit }) =>
      tile.terrain?.cover === "full" ||
      tile.solidEdges?.some((id) =>
        hits.some((other) => other.tile.id === id && other.entry <= exit && other.exit >= entry),
      ),
  )?.tile;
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
  const wall = barrier(hits);
  if (wall) {
    cover = "full";
    source = wall;
  } else {
    for (const { tile } of hits) {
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
  }
  // Shift the strongest base cover once, using the proposed attack position.
  if (attacker.player !== target.player) {
    const stage = stages.indexOf(cover) + to.elevation - from.elevation;
    cover = stages[Math.max(0, Math.min(stages.length - 1, stage))];
    if (cover === "none") source = undefined;
  }
  const feat = isFeat(ability) ? config.feats[ability] : undefined;
  const ignored = cover === "partial" && !!feat?.ignoresPartialCover;
  const melee =
    ability === "shockingGrasp" ||
    ability === "inflictWounds" ||
    (ability === "attack" ? attacker.attack === "melee" : feat?.weapon === "melee");
  const bonus =
    ignored || melee || cover === "none" || cover === "full" ? 0 : config.coverBonus[cover];
  return { cover, source, bonus, ignored };
}
