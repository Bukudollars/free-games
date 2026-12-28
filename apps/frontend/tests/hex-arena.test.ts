import { expect, it } from "vitest";
import { generateArena } from "../src/lib/hex/arena";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { rules } from "../src/lib/hex/config";
import { Pathfinder } from "../src/lib/hex/pathfinder";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

it("replays each wave independently of combat rolls and previous boards", () => {
  const config = structuredClone(rules);
  const first = generateArena(config, 1);
  const second = generateArena(config, 2);
  expect(first.tiles).not.toEqual(second.tiles);
  for (const wave of [1, 2] as const) {
    const grid = generateArena(config, wave);
    expect(grid.tiles).toEqual((wave === 1 ? first : second).tiles);
    expect(grid.tiles.filter((t) => t.blocked)).toHaveLength(config.blocked.length + 15);
    for (const spawn of config.waves[wave]) expect(grid.cell(...spawn.cell)?.blocked).toBe(false);
  }
  const random = seededRandom(42);
  new CombatManager(random, config);
  config.arenas[1] = {
    seed: 99,
    border: 4,
    obstacles: [{ count: 3, terrain: { cover: "heavy", height: 1.05 } }],
  };
  const replay = seededRandom(42);
  const game = new CombatManager(replay, config);
  expect(game.grid.tiles.filter((t) => t.blocked)).toHaveLength(config.blocked.length + 3);
  expect(random()).toBe(replay());
  expect(generateArena(config, 2).tiles).toEqual(second.tiles);
});

it("protects deployment and rejects a placement that would sever a corridor", () => {
  const config = skirmishRules();
  config.columns = 3;
  config.rows = 3;
  config.blocked = [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 2],
    [1, 2],
    [2, 2],
  ];
  config.waves[1][0].cell = [0, 1];
  config.waves[1][1].cell = [2, 1];
  config.arenas[1] = {
    seed: 1,
    border: 2,
    obstacles: [{ count: 1, terrain: { cover: "heavy", height: 1 } }],
  };
  expect(() => generateArena(config, 1)).toThrow("Cannot fit");
});

it("scales wave one terraces without moving cover or changing wave two", () => {
  const config = structuredClone(rules);
  const settings = config.arenas[1];
  if (!settings) throw Error("Missing first wave arena");
  const first = generateArena(config, 1);
  const second = generateArena(config, 2);
  settings.elevationDensity = 0;
  const baseline = generateArena(config, 1);
  settings.elevationDensity = 1;
  const dense = generateArena(config, 1);
  const added = (grid: typeof first) =>
    grid.tiles.filter((tile) => tile.elevation > baseline.tiles[tile.id].elevation);
  expect(added(first).length).toBeGreaterThan(0);
  expect(added(first)).toHaveLength(Math.round(added(dense).length * 0.12));
  expect(generateArena(config, 2).tiles).toEqual(second.tiles);
  for (const grid of [first, dense]) {
    expect(grid.tiles.map((t) => t.terrain)).toEqual(baseline.tiles.map((t) => t.terrain));
    for (const { cell } of config.waves[1]) {
      expect(grid.cell(...cell)?.elevation).toBe(baseline.cell(...cell)?.elevation);
    }
    const start = grid.tiles[0];
    const reachable = new Pathfinder(grid).reachable(start, grid.tiles.length);
    for (const tile of added(grid)) expect(reachable.has(tile)).toBe(true);
  }
});

it.each([-0.01, 1.01, NaN])("rejects invalid elevation density %s", (elevationDensity) => {
  const config = skirmishRules();
  config.arenas[1] = { seed: 1, border: 2, obstacles: [], elevationDensity };
  expect(() => generateArena(config, 1)).toThrow("density");
});

it("generates reversible ramps with two opposite landings and no ladder cost", () => {
  const config = structuredClone(rules);
  const settings = config.arenas[1];
  if (!settings) throw Error("Missing first wave arena");
  const grid = generateArena(config, 1);
  const ramps = grid.tiles.filter((t) => t.stairs?.ramp);
  expect(ramps).toHaveLength(4);
  const paths = new Pathfinder(grid);
  for (const ramp of ramps) {
    if (!ramp.stairs) throw Error("Missing ramp");
    const low = grid.tiles[ramp.stairs.lower],
      high = grid.tiles[ramp.stairs.upper];
    expect(low.q + high.q).toBe(2 * ramp.q);
    expect(low.r + high.r).toBe(2 * ramp.r);
    expect(high.elevation).toBe(low.elevation + 1);
    expect(grid.surfaceHeight(ramp)).toBe((grid.height(low) + grid.height(high)) / 2);
    expect(new Set(paths.reachable(ramp, 1, 0).keys())).toEqual(new Set([low, high]));
    expect(paths.routes(low, 2, 0).get(high)).toEqual([ramp, high]);
    expect(paths.routes(high, 2, 0).get(low)).toEqual([ramp, low]);
    const height = grid.surfaceHeight(ramp);
    const routes = paths.routes(ramp, 2, 0);
    delete ramp.stairs.ramp;
    expect(grid.surfaceHeight(ramp)).toBe(height);
    expect(paths.routes(ramp, 2, 0)).toEqual(routes);
  }
  settings.maxRamps = 1;
  expect(generateArena(config, 1).tiles.filter((t) => t.stairs?.ramp)).toHaveLength(1);
  settings.maxRamps = 0;
  const plain = generateArena(config, 1);
  expect(plain.tiles.some((t) => t.stairs?.ramp)).toBe(false);
  expect(plain.tiles.map((t) => t.elevation)).toEqual(grid.tiles.map((t) => t.elevation));
  settings.maxRamps = -1;
  expect(() => generateArena(config, 1)).toThrow("ramp limit");
});
