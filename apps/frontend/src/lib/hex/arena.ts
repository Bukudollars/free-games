import type { Rules } from "./config";
import type { Terrain } from "./cover";
import type { Wave } from "./encounters";
import { crossing, HexGrid, type HexTile } from "./hex-grid";
import { seededRandom } from "./test-mode";

export type ArenaConfig = Partial<
  Record<
    Wave,
    {
      seed: number;
      border: number;
      elevationDensity?: number;
      maxRamps?: number;
      obstacles: { count: number; terrain: Terrain }[];
    }
  >
>;

// The authored terrace has isolated ledges. A removal is safe if all
// former exits still reach each other without using the candidate.
function preservesPaths(grid: HexGrid, candidate: HexTile) {
  const exits = (tile: HexTile) =>
    grid
      .neighbors(tile)
      .filter((next) => next !== candidate && !next.blocked && crossing(tile, next) !== "wall");
  const targets = new Set(exits(candidate));
  const reached = new Set([...targets].slice(0, 1));
  for (const tile of reached) {
    targets.delete(tile);
    if (!targets.size) return true;
    for (const next of exits(tile)) reached.add(next);
  }
  return targets.size === 0;
}

export function generateArena(config: Rules, wave: Wave) {
  const { columns, rows, radius, blocked, relief } = config;
  const grid = new HexGrid(columns, rows, radius);
  for (const [column, row] of blocked) {
    const tile = grid.cell(column, row);
    if (tile) {
      tile.blocked = true;
      tile.terrain = config.terrain[`${column},${row}`];
    }
  }
  grid.applyRelief(relief);
  const settings = config.arenas[wave];
  if (!settings) return grid;

  const { seed, border, obstacles, elevationDensity = 0, maxRamps = 0 } = settings;
  if (!Number.isInteger(seed) || seed !== seed >>> 0 || !Number.isSafeInteger(border) || border < 0)
    throw Error(`Invalid arena seed or border for wave ${wave}.`);
  if (!Number.isFinite(elevationDensity) || elevationDensity < 0 || elevationDensity > 1)
    throw Error("Arena elevation density must be between 0 and 1.");
  if (!Number.isSafeInteger(maxRamps) || maxRamps < 0)
    throw Error("Arena ramp limit must be a non-negative integer.");
  const random = seededRandom(seed);
  const reserved = new Set(config.waves[wave].map(({ cell }) => grid.cell(...cell)));
  for (const stairs of relief.stairs) for (const cell of stairs) reserved.add(grid.cell(...cell));
  for (const [a, b] of relief.edges) {
    reserved.add(grid.cell(...a));
    reserved.add(grid.cell(...b));
  }
  const candidates = grid.tiles.filter((tile) => {
    const x = tile.id % columns,
      y = tile.r;
    const dx = Math.min(x, columns - 1 - x),
      dy = Math.min(y, rows - 1 - y);
    return !tile.blocked && !reserved.has(tile) && dx + dy > 0 && Math.min(dx, dy) < border;
  });
  for (const { count, terrain } of obstacles) {
    if (!Number.isSafeInteger(count) || count < 0) throw Error("Invalid arena obstacle count.");
    for (let placed = 0; placed < count; ) {
      if (!candidates.length) throw Error(`Cannot fit arena obstacles for wave ${wave}.`);
      const index = Math.floor(random() * candidates.length);
      const [tile] = candidates.splice(index, 1);
      if (!preservesPaths(grid, tile)) continue;
      tile.blocked = true;
      tile.terrain = terrain;
      placed++;
    }
  }
  if (elevationDensity) {
    const flat = candidates.filter((t) => !t.elevation && !t.stairs && !t.blocked);
    const raised = raiseTerraces(grid, flat, Math.round(flat.length * elevationDensity), random);
    if (maxRamps) addRamps(grid, raised, new Set(flat), maxRamps);
  }
  return grid;
}

// Grow short connected patches, restarting at a random cell every four tiles.
function raiseTerraces(grid: HexGrid, flat: HexTile[], count: number, random: () => number) {
  const available = new Set(flat);
  const raised = new Set<HexTile>();
  const frontier = new Set<HexTile>();
  for (let i = 0; i < count; i++) {
    if (i % 4 === 0) frontier.clear();
    const pool = frontier.size ? frontier : available;
    const tile = [...pool][Math.floor(random() * pool.size)];
    available.delete(tile);
    frontier.delete(tile);
    raised.add(tile);
    for (const next of grid.neighbors(tile)) if (available.has(next)) frontier.add(next);
  }

  // Remember only formerly open edges. Never turn an authored cliff into a ladder.
  const drops: [HexTile, HexTile][] = [];
  for (const tile of raised) {
    for (const next of grid.neighbors(tile)) {
      if (!next.blocked && !raised.has(next) && !crossing(tile, next)) drops.push([tile, next]);
    }
  }
  for (const tile of raised) tile.elevation = 1;

  // Join each newly separated region once, using the existing ladder movement rules.
  const visited = new Set<HexTile>();
  for (const start of grid.tiles) {
    if (start.blocked || visited.has(start)) continue;
    const region = new Set([start]);
    for (;;) {
      for (const tile of region) {
        if (visited.has(tile)) continue;
        visited.add(tile);
        for (const next of grid.neighbors(tile)) {
          if (!next.blocked && crossing(tile, next) !== "wall") region.add(next);
        }
      }
      const bridge = drops.find(([a, b]) => region.has(a) !== region.has(b));
      if (!bridge) break;
      const [high, low] = bridge;
      high.crossings ??= new Map();
      high.crossings.set(low.id, "ladder");
      region.add(high);
      region.add(low);
    }
  }
  return raised;
}

// Visit terrace tops in seeded growth order. Each ramp uses a straight run
// of three cells and the same two-way movement channel as authored stairs.
function addRamps(grid: HexGrid, raised: Set<HexTile>, available: Set<HexTile>, limit: number) {
  for (const high of raised) {
    for (const step of grid.neighbors(high)) {
      if (!available.has(step) || step.elevation !== 0) continue;
      const low = grid.at(2 * step.q - high.q, 2 * step.r - high.r);
      if (!low || !available.has(low) || low.elevation !== 0) continue;
      if (grid.neighbors(step).some((next) => crossing(step, next) === "ladder")) continue;
      if (!preservesPaths(grid, step)) continue;
      step.stairs = { lower: low.id, upper: high.id, ramp: true };
      available.delete(low);
      available.delete(step);
      if (--limit === 0) return;
      break;
    }
  }
}
