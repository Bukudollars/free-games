import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { compactArena, rules } from "../src/lib/hex/config";
import { protection, sight, supercover } from "../src/lib/hex/cover";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import { HexGrid } from "../src/lib/hex/hex-grid";
import { seededRandom } from "../src/lib/hex/test-mode";

const low = compactArena.terrain["4,4"],
  rock = compactArena.terrain["3,4"],
  wall = compactArena.terrain["2,8"];
function lane() {
  const rng = vi.fn(seededRandom(2));
  const game = new CombatManager(rng, { ...rules, arenas: {} });
  rng.mockClear();
  const ranger = game.active,
    brute = game.units[2];
  const [start, near, middle, far, end] = game.grid.tiles;
  ranger.tile.occupant = null;
  brute.tile.occupant = null;
  ranger.tile = start;
  start.occupant = ranger.id;
  brute.tile = end;
  end.occupant = brute.id;
  return { game, ranger, brute, near, middle, far, rng };
}

it("includes both halves of boundary lines and all corner ties in either direction", () => {
  const grid = new HexGrid();
  const start = grid.tiles[0];
  const ids = (a: typeof start, b: typeof start) =>
    supercover(grid, a, b)
      .map((h) => h.tile.id)
      .sort((a, b) => a - b);
  expect(ids(start, grid.tiles[grid.columns + 1])).toEqual([0, 1, grid.columns, grid.columns + 1]);
  for (const tile of grid.tiles) expect(ids(start, tile)).toEqual(ids(tile, start));
});

it("combines directional terrain and living blockers without stacking, and previews without rolls", () => {
  const { game, brute, near, middle, far, rng } = lane();
  const preview = () => game.preview(brute);
  near.terrain = low;
  expect(preview().bonus).toBe(0);
  near.occupant = 0;
  expect(preview().bonus).toBe(2);
  near.occupant = null;
  middle.occupant = 1;
  expect(preview().bonus).toBe(2);
  middle.occupant = null;
  expect(preview().bonus).toBe(0);
  middle.terrain = low;
  far.terrain = low;
  expect(preview().stats).toMatchObject({ ac: 14, hit: 75, critical: 25 });
  expect(game.preview(brute, "aimed")).toMatchObject({
    ignored: true,
    bonus: 0,
    stats: { ac: 12, hit: 95, critical: 45 },
  });
  far.terrain = rock;
  expect(preview().bonus).toBe(4);
  expect(game.preview(brute, "aimed").bonus).toBe(4);
  expect(rng).not.toHaveBeenCalled();
  rng.mockReturnValue(0.25);
  expect(game.execute({ type: "attack", tile: brute.tile })).toMatchObject({ damage: 0 });
  expect(game.log.at(-1)).toContain("AC 16 (heavy cover +4)");
});

it("rejects full cover before spending or rolling and finds an unobstructed landing", () => {
  const { game, ranger, brute, middle, rng } = lane();
  middle.terrain = wall;
  middle.blocked = true;
  const source = game.grid.tiles[game.grid.columns];
  source.terrain = low;
  source.blocked = true;
  game.execute({ type: "cover", tile: source });
  expect(game.preview(brute).stats).toBeNull();
  for (const type of ["attack", "aimed"] as const)
    expect(game.execute({ type, tile: brute.tile })).toBeNull();
  expect(protection(ranger)).toBe(source);
  expect(ranger).toMatchObject({ ap: 2, attacks: 0 });
  expect(rng).not.toHaveBeenCalled();
  const plan = game.tileActions(brute.tile).find((a) => a.type === "approach");
  expect(plan?.cost).toBe(2);
  expect(game.preview(brute, "attack", plan?.path.at(-1)).stats).not.toBeNull();
});

it("blocks adjacent melee across solid edges for both players and AI", () => {
  const game = new CombatManager(seededRandom(4480));
  const fighter = game.active,
    imp = game.units[1];
  imp.tile.occupant = null;
  imp.tile = game.grid.neighbors(fighter.tile)[0];
  imp.tile.occupant = imp.id;
  fighter.tile.solidEdges = [imp.tile.id];
  expect(game.execute({ type: "power", tile: imp.tile })).toBeNull();
  game.execute({ type: "end" });
  expect(game.active).toBe(imp);
  expect(game.targets()).not.toContain(fighter);
  expect(enemyAction(game).type).not.toBe("attack");
});

it.each(["move", "attack", "turn", "destroy"])(
  "Take Cover upgrades only its source and ends on %s",
  (reason) => {
    const { game, ranger, brute, near } = lane();
    const attacker = game.units[3];
    near.blocked = true;
    near.terrain = rock;
    const cover = { type: "cover", tile: near } as const;
    expect(game.execute(cover)).toBeNull();
    near.terrain = low;
    expect(game.execute(cover)).toBeTruthy();
    expect(game.execute(cover)).toBeNull();
    expect(ranger.ap).toBe(2);
    ranger.hp--;
    expect(sight(game.grid, attacker, ranger, game.config, "aimed", brute.tile).bonus).toBe(4);
    expect(
      sight(game.grid, attacker, ranger, game.config, "attack", game.grid.tiles[game.grid.columns])
        .bonus,
    ).toBe(0);
    if (reason === "move") game.execute({ type: "move", tile: game.grid.tiles[game.grid.columns] });
    if (reason === "attack") game.execute({ type: "attack", tile: brute.tile });
    if (reason === "turn")
      for (let n = 0; n < game.units.length; n++) game.execute({ type: "end" });
    if (reason === "destroy") near.terrain = undefined;
    expect(protection(ranger)).toBeUndefined();
  },
);

it("uses the last enemy AP to shelter from an incoming shot instead of a low-odds swing", () => {
  const game = new CombatManager(seededRandom(4480), { ...rules, arenas: {} });
  game.execute({ type: "end" });
  const imp = game.active;
  const ranger = game.units[4];
  const fighter = game.units[0];
  for (const [actor, column] of [
    [imp, 4],
    [fighter, 5],
    [ranger, 0],
  ] as const) {
    actor.tile.occupant = null;
    actor.tile = game.grid.tiles[column];
    actor.tile.occupant = actor.id;
  }
  const source = game.grid.tiles[3];
  source.blocked = true;
  source.terrain = low;
  imp.ap = 1;
  imp.attacks = 2;
  expect(enemyAction(game)).toEqual({ type: "cover", tile: source });
  game.execute(enemyAction(game));
  expect(sight(game.grid, ranger, imp, game.config, "aimed").bonus).toBe(4);
});

it("rechecks Hunt Prey sight on confirmation and clears the mark on defeat", () => {
  const { game, ranger, brute, middle, rng } = lane();
  const command = { type: "huntPrey", tile: brute.tile } as const;
  expect(game.huntPlan(brute.tile)?.cost).toBe(1);
  middle.terrain = wall;
  expect(game.execute(command)).toBeNull();
  expect(ranger.ap).toBe(3);
  middle.terrain = undefined;
  expect(game.execute(command)).toBeTruthy();
  expect(ranger.preyId).toBe(brute.id);
  brute.hp = 1;
  rng.mockReturnValue(0.99);
  game.execute({ type: "attack", tile: brute.tile });
  expect(brute.hp).toBe(0);
  expect(ranger.preyId).toBeUndefined();
});

it("shifts cover one stage per level before Aimed Shot and full-cover checks", () => {
  const { game, ranger, brute, middle, rng } = lane();
  brute.tile.elevation = 1;
  expect(game.preview(brute)).toMatchObject({ cover: "partial", bonus: 2 });
  expect(game.preview(brute, "aimed")).toMatchObject({ cover: "partial", ignored: true, bonus: 0 });
  middle.terrain = low;
  expect(game.preview(brute, "aimed")).toMatchObject({ cover: "heavy", ignored: false, bonus: 4 });
  expect(sight(game.grid, brute, ranger, game.config).cover).toBe("none");
  brute.tile.elevation = 2;
  expect(game.preview(brute)).toMatchObject({ cover: "full", stats: null });
  expect(game.targets()).not.toContain(brute);
  expect(game.execute({ type: "attack", tile: brute.tile })).toBeNull();
  expect(rng).not.toHaveBeenCalled();
  middle.terrain = undefined;
  expect(game.preview(brute)).toMatchObject({ cover: "heavy", bonus: 4 });
  brute.tile.elevation = 4;
  expect(game.preview(brute).cover).toBe("full");
});

it("downgrades even full cover from the proposed and actual high ground", () => {
  const { game, ranger, brute, middle, near } = lane();
  middle.terrain = wall;
  near.elevation = 1;
  expect(game.preview(brute).cover).toBe("full");
  expect(game.preview(brute, "attack", near)).toMatchObject({ cover: "heavy", bonus: 4 });
  expect(game.targets("attack", near)).toContain(brute);
  ranger.tile.elevation = 2;
  expect(game.preview(brute)).toMatchObject({ cover: "partial", bonus: 2 });
  ranger.tile.elevation = 4;
  expect(game.preview(brute)).toMatchObject({ cover: "none", bonus: 0 });
  ranger.tile.elevation = 1;
  expect(game.execute({ type: "attack", tile: brute.tile })).toBeTruthy();
  expect(game.log.some((entry) => entry.includes("heavy cover +4"))).toBe(true);
});
