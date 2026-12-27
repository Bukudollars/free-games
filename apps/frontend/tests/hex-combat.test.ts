import { expect, it, vi } from "vitest";
import { seededRandom } from "../src/lib/arena-mode";
import { AnimationController } from "../src/lib/hex/animation-controller";
import { boardLayout } from "../src/lib/hex/board";
import { modifier, party, statsAtLevel } from "../src/lib/hex/character";
import { calculateAttack } from "../src/lib/hex/combat-calculator";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import { distance, HexGrid, walkable } from "../src/lib/hex/hex-grid";

it("round trips each axial center through world and pointer coordinates", () => {
  const grid = new HexGrid(9, 7, 1.25),
    layout = boardLayout(grid);
  for (const tile of grid.tiles) {
    const { x, z } = grid.world(tile),
      { left, top } = layout.project(tile);
    expect(grid.fromWorld(x, z)).toBe(tile);
    expect(layout.pick(left, top)).toBe(tile);
  }
  const center = grid.tiles[31];
  expect(grid.neighbors(center)).toHaveLength(6);
  for (const neighbor of grid.neighbors(center)) expect(distance(center, neighbor)).toBe(1);
  expect(grid.fromWorld(100, 100)).toBeUndefined();
});

it("matches A* to bounded movement costs and rejects illegal actions without spending AP", () => {
  const game = new CombatManager(seededRandom(1337)),
    knight = game.active;
  for (const [tile, cost] of game.reachable()) {
    const path = game.paths.path(knight.tile, tile);
    expect(path).toHaveLength(cost);
    expect(path?.every(walkable)).toBe(true);
    expect(cost).toBeLessThanOrEqual(6);
  }
  for (const tile of [game.units[1].tile, game.grid.tiles[51], game.grid.tiles[143]]) {
    expect(game.execute({ type: "move", tile })).toBeNull();
    expect(game.execute({ type: "attack", tile })).toBeNull();
  }
  expect(knight.ap).toBe(3);
});

it("applies degree thresholds, natural shifts, minimum and doubled damage", () => {
  const game = new CombatManager(() => 0);
  const [hero, imp] = game.units;
  expect(modifier(9)).toBe(-1);
  const attack = (roll: number, ac: number) =>
    calculateAttack(
      { ...hero, damageBonus: -10 },
      { ...imp, ac },
      game.config,
      () => (roll - 0.5) / 20,
    );
  expect(attack(10, 26).degree).toBe("Critical failure");
  expect(attack(10, 17).degree).toBe("Failure");
  expect(attack(10, 16)).toMatchObject({ degree: "Success", damage: 1 });
  expect(attack(10, 6)).toMatchObject({ degree: "Critical success", damage: 2 });
  expect(attack(20, 27).degree).toBe("Success");
  expect(attack(1, 7).degree).toBe("Failure");
});

it("alternates attacks, exhausts AP and resets penalties next turn", () => {
  const game = new CombatManager(seededRandom(4480));
  const [hero, imp] = game.units;
  imp.hp = 100;
  imp.tile.occupant = null;
  imp.tile = game.grid.neighbors(hero.tile)[0];
  imp.tile.occupant = imp.id;
  for (const penalty of [0, 5, 10]) {
    expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
      alternate: penalty === 5,
    });
    expect(game.log.some((line) => line.includes(`− ${penalty} =`))).toBe(true);
  }
  expect(game.active).toBe(imp);
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  expect(game.active).toMatchObject({ id: 0, attacks: 0, ap: 3 });
});

it.each([
  [1337, "Defeat"],
  [4480, "Victory"],
] as const)("resolves seed %i through %s and releases defeated tiles", (seed, result) => {
  const game = new CombatManager(seededRandom(seed));
  const initial = game.units.map(({ attackBonus, ac, speed, damageBonus }) => ({
    attackBonus,
    ac,
    speed,
    damageBonus,
  }));
  expect(game.nextWave()).toBeNull();
  for (const id of [79, 92])
    expect(game.execute({ type: "move", tile: game.grid.tiles[id] })).toBeTruthy();
  for (let n = 0; n < game.units.length * game.config.actions * 8 && !game.result; n++) {
    const target = game.targets()[0];
    expect(
      game.execute(
        !game.active.player
          ? enemyAction(game)
          : target && result === "Victory"
            ? { type: "attack", tile: target.tile }
            : { type: "end" },
      ),
    ).toBeTruthy();
  }
  expect(game.result).toBe(result);
  const next = game.nextWave();
  if (result === "Defeat") {
    expect(next).toBeNull();
    expect(game.units.every((u) => u.level === 1)).toBe(true);
  } else {
    expect(next).toBeTruthy();
    if (!next) throw Error("Second wave unavailable");
    expect(game.units.map((u) => u.level)).toEqual([2, 1, 1, 2, 2, 2]);
    expect(game.units.map((u) => u.maxHP)).toEqual([48, 11, 20, 26, 34, 31]);
    expect(game.execute({ type: "end" })).toBeNull();
    expect(game.log.filter((line) => line.includes("reached level 2"))).toHaveLength(4);
    expect(next.wave).toBe(2);
    expect(next.turns.round).toBe(1);
    expect(next.log.slice(0, game.log.length)).toEqual(game.log);
    for (const unit of next.units) {
      const base = initial[unit.id];
      const bonus = unit.player ? 1 : 0;
      expect(unit).toMatchObject({
        speed: base.speed,
        attackBonus: base.attackBonus + bonus,
        damageBonus: base.damageBonus + bonus,
        ac: base.ac + (unit.primary === "dexterity" ? bonus : 0),
      });
      if (unit.player) expect(unit.attributes[unit.primary]).toBe(20);
      expect(unit.attributes).not.toBe(game.units[unit.id].attributes);
      expect(unit.level).toBe(unit.player ? 2 : 1);
      if (unit.player) expect(unit.maxHP).toBe(game.units[unit.id].maxHP);
      expect(unit.tile.occupant).toBe(unit.id);
      expect(unit.tile.blocked).toBe(false);
      expect(unit.hp).toBe(unit.maxHP);
      expect(unit.ap).toBe(unit === next.active ? 3 : 0);
      expect(unit.attacks).toBe(0);
    }
    for (let n = 0; n < 100 && !next.result; n++) {
      const target = next.targets()[0];
      next.execute(
        !next.active.player
          ? enemyAction(next)
          : target
            ? { type: "attack", tile: target.tile }
            : { type: "end" },
      );
    }
    expect(next.result).toBe("Victory");
    expect(next.units.map((u) => u.level)).toEqual([3, 1, 1, 3, 3, 3]);
    expect(next.units.filter((u) => u.player).map((u) => u.maxHP)).toEqual([58, 32, 43, 39]);
    for (const hero of next.units.filter((u) => u.player)) {
      expect(hero.attributes.constitution).toBe(party[hero.id].attributes.constitution + 2);
      expect(hero.attributes[hero.primary]).toBe(20);
      expect(hero.attackBonus).toBe(7);
    }
    expect(next.nextWave()).toBeNull();
  }
  expect(game.turns.order).toEqual(expect.arrayContaining(game.units.filter((u) => u.hp)));
  for (const unit of game.units.filter((u) => !u.hp)) {
    expect(game.turns.order).not.toContain(unit);
    expect(unit.tile.occupant).not.toBe(unit.id);
  }
  expect(game.execute({ type: "end" })).toBeNull();
});

it("lets the Mage attack at range without targeting allies or distant enemies", () => {
  const game = new CombatManager(seededRandom(4480));
  const [knight, imp, brute, mage] = game.units;
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  expect(game.active).toBe(mage);
  expect(mage).toMatchObject({ attackBonus: 6, damageBonus: 4, range: 6, ap: 3 });
  expect(game.targets()).toEqual([imp]);
  for (const unit of [brute, knight])
    expect(game.execute({ type: "attack", tile: unit.tile })).toBeNull();
  expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
    actor: mage.id,
    target: imp.id,
  });
  expect(mage.ap).toBe(2);
});

it("uses Dexterity and rejects Ranger shots beyond eight hexes", () => {
  const game = new CombatManager(() => 0);
  const [knight, imp, brute, , ranger] = game.units;
  expect(game.active).toBe(ranger);
  expect(ranger).toMatchObject({ attackBonus: 6, damageBonus: 4, range: 8, ap: 3, ac: 15 });
  expect(game.targets()).toContain(brute);
  expect(game.execute({ type: "attack", tile: knight.tile })).toBeNull();
  imp.tile.occupant = null;
  imp.tile = game.grid.tiles[143];
  imp.tile.occupant = imp.id;
  expect(game.execute({ type: "attack", tile: imp.tile })).toBeNull();
  expect(game.execute({ type: "attack", tile: brute.tile })).toMatchObject({
    actor: ranger.id,
    target: brute.id,
  });
  expect(ranger.ap).toBe(2);
});

it("uses Wisdom for Holy Light and alternates casts across movement", () => {
  const game = new CombatManager(seededRandom(15));
  const [, imp, brute, , , cleric] = game.units;
  expect(game.active).toBe(cleric);
  expect(cleric).toMatchObject({ range: 6, attackBonus: 6, damageBonus: 4, hp: 24, hpPerLevel: 7 });
  expect(game.targets()).toEqual([imp]);
  expect(game.execute({ type: "attack", tile: brute.tile })).toBeNull();
  expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
    alternate: false,
    damage: 16,
  });
  expect(game.execute({ type: "move", tile: game.grid.tiles[78] })).toBeTruthy();
  expect(game.execute({ type: "attack", tile: brute.tile })).toMatchObject({ alternate: true });
  expect(cleric.ap).toBe(0);
});

it("samples Suzie's embedded animation groups for consecutive Holy Light attacks", () => {
  const play = vi.fn();
  const controller = new AnimationController(play);
  controller.ranged("radiant", 0.25, false);
  controller.ranged("radiant", 0.75, true);
  expect(play.mock.calls).toEqual([
    ["SpellCast", 0.25],
    ["Blessing", 0.75],
  ]);
});

it("caps attribute growth and keeps a new run independent of upgraded heroes", () => {
  const game = new CombatManager(seededRandom(4480));
  const ranger = game.units[4];
  const capped = statsAtLevel(ranger.id, 10, game.config);
  expect(capped.attributes.dexterity).toBe(20);
  expect(capped.attributes.constitution).toBe(20);
  expect(capped.gain).toBeNull();
  expect(ranger.attributes.dexterity).toBe(18);
  expect(ranger.attributes).not.toBe(party[4].attributes);
  const next = new CombatManager(
    seededRandom(4480),
    game.config,
    2,
    game.units.map((u) => ({ ...u, level: 2 })),
  );
  expect(next.units[4].initiative).toBe(ranger.initiative + 1);
  expect(next.units[4].ac).toBe(ranger.ac + 1);
  expect(next.units[1].level).toBe(1);
});
