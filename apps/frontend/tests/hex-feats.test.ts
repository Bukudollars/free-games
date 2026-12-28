import { expect, it, vi } from "vitest";
import { statsAtLevel } from "../src/lib/hex/character";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { simulateCombat } from "../src/lib/hex/combat-runner";
import { rules } from "../src/lib/hex/config";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

it("grants the documented feats through leveling and leaves enemies without feats", () => {
  const game = new CombatManager(seededRandom(2));
  for (const level of [1, 2, 3]) {
    expect(game.units.map((u) => statsAtLevel(u.id, level, rules).featIds)).toEqual([
      ["power"],
      [],
      [],
      [],
      ["aimed", "huntedShot"],
      [],
      [],
      [],
    ]);
  }
});

it("does not infer Aimed Shot from a longbow or allow a mismatched weapon feat", () => {
  const config = skirmishRules();
  config.classes.ranger.featIds = ["power"];
  const random = vi.fn(seededRandom(2));
  const game = new CombatManager(random, config);
  random.mockClear();
  const tile = game.units[2].tile;
  expect(game.active.name).toBe("Ranger");
  expect(game.tileActions(tile).map((a) => a.type)).toEqual(["attack"]);
  for (const type of ["aimed", "power"] as const) {
    expect(game.execute({ type, tile })).toBeNull();
  }
  expect(game.active.ap).toBe(3);
  expect(random).not.toHaveBeenCalled();
});

it("reuses a configured melee feat for a different compatible class without changing the default loadout", () => {
  const config = skirmishRules();
  config.classes.cleric.featIds = ["power"];
  Object.assign(config.feats.power, {
    name: "Heavy Strike",
    ap: 1,
    extraWeaponDice: 2,
    attackSteps: 1,
  });
  const random = vi.fn(seededRandom(15));
  const game = new CombatManager(random, config);
  const cleric = game.active,
    imp = game.units[1];
  expect(cleric.name).toBe("Cleric");
  const tile = game.grid.neighbors(cleric.tile).find((t) => !t.blocked && t.occupant === null);
  if (!tile) throw Error("Missing adjacent tile");
  imp.tile.occupant = null;
  imp.tile = tile;
  tile.occupant = imp.id;
  expect(game.tileActions(tile)).toContainEqual(
    expect.objectContaining({ type: "power", cost: 1, label: "Heavy Strike" }),
  );
  expect(game.preview(imp, "power").stats).toMatchObject({ count: 3, min: 5, max: 20 });
  random.mockClear().mockReturnValue(0.5);
  expect(game.execute({ type: "power", tile })).toMatchObject({ damage: 14 });
  expect(random).toHaveBeenCalledTimes(4);
  expect(cleric).toMatchObject({ ap: 2, attacks: 1 });
  expect(game.log.join(" ")).toContain("Heavy Strike");
  expect(rules.classes.cleric.featIds).toEqual([]);
});

it("applies Dueling once with a shield or empty hand and excludes other weapon sets", () => {
  const config = structuredClone(rules);
  const fighter = config.classes.fighter;
  expect(statsAtLevel(0, 1, config)).toMatchObject({ damageBonus: 6, attackBonus: 6 });
  expect(statsAtLevel(0, 1, config, 2).damageBonus).toBe(4);
  delete fighter.equipment.shield;
  expect(statsAtLevel(0, 1, config).damageBonus).toBe(6);
  fighter.passiveFeatIds = [];
  expect(statsAtLevel(0, 1, config).damageBonus).toBe(4);
  config.classes.ranger.passiveFeatIds = ["dueling"];
  expect(statsAtLevel(4, 1, config).damageBonus).toBe(4);
  expect(statsAtLevel(4, 1, config, 2).damageBonus).toBe(4);
});

it("Hunt Prey spends only AP and rechecks range and hostility before replacing prey", () => {
  const config = skirmishRules();
  const random = vi.fn(seededRandom(2));
  const game = new CombatManager(random, config);
  const ranger = game.active;
  const first = game.units[2];
  const next = game.units[1];
  const hunt = (tile: typeof first.tile) => game.execute({ type: "huntPrey", tile });
  ranger.attacks = 1;
  random.mockClear();
  expect(hunt(first.tile)).toMatchObject({ type: "huntPrey", target: first.id });
  expect(hunt(game.units[0].tile)).toBeNull();
  config.classes.ranger.huntPrey = { ap: 1, range: 0 };
  expect(hunt(next.tile)).toBeNull();
  expect(ranger).toMatchObject({ ap: 2, mp: 0, attacks: 1, preyId: first.id });
  config.classes.ranger.huntPrey.range = 12;
  expect(hunt(next.tile)).toMatchObject({ target: next.id });
  expect(ranger.preyId).toBe(next.id);
  expect(random).not.toHaveBeenCalled();
});

it("Hunted Shot spends one AP for two sequential attacks and refreshes on the Ranger's next turn", () => {
  const random = vi.fn(seededRandom(2));
  const game = new CombatManager(random, skirmishRules());
  const ranger = game.active;
  const prey = game.units[2];
  const shot = { type: "huntedShot", tile: prey.tile } as const;
  random.mockClear();
  expect(game.execute(shot)).toBeNull();
  game.execute({ type: "huntPrey", tile: prey.tile });
  expect(game.execute({ ...shot, tile: game.units[1].tile })).toBeNull();
  expect(game.targets("huntedShot")).toEqual([prey]);
  const preview = game.preview(prey, "huntedShot");
  expect(preview.stats?.penalty).toBe(0);
  expect(preview.secondShot?.penalty).toBe(3);
  expect(random).not.toHaveBeenCalled();
  random.mockReturnValue(0);
  expect(simulateCombat(game, [shot])).toMatchObject([
    { type: "attack", damage: 0 },
    { type: "attack", damage: 0 },
  ]);
  expect(game.log.filter((line) => line.includes("Hunted Shot"))).toMatchObject([
    expect.stringContaining("− 0"),
    expect.stringContaining("− 3"),
  ]);
  expect(ranger).toMatchObject({ attacks: 2, ap: 1, huntedShotUsed: true });
  expect(game.execute(shot)).toBeNull();
  expect(game.targets("huntedShot")).toEqual([]);
  expect(random).toHaveBeenCalledTimes(2);
  do {
    game.execute({ type: "end" });
  } while (game.active !== ranger);
  expect(game.targets("huntedShot")).toEqual([prey]);
  game.execute({ type: "switch", set: 2 });
  expect(game.execute(shot)).toBeNull();
  expect(ranger.huntedShotUsed).toBe(false);
});

it("stops Hunted Shot on a lethal first shot", () => {
  const game = new CombatManager(seededRandom(2), skirmishRules());
  const prey = game.units[2];
  prey.hp = 1;
  game.execute({ type: "huntPrey", tile: prey.tile });
  game.active.attackBonus = 50;
  expect(simulateCombat(game, [{ type: "huntedShot", tile: prey.tile }])).toMatchObject([
    { type: "attack", dead: true },
  ]);
  expect(game.active).toMatchObject({ attacks: 1, ap: 1, huntedShotUsed: true, preyId: undefined });
});

it("rounds piercing resistance once across two Hunted Shot hits", () => {
  const random = vi.fn(seededRandom(2));
  const game = new CombatManager(random, skirmishRules());
  const prey = game.units[2];
  prey.defenses.piercing = "resistant";
  game.execute({ type: "huntPrey", tile: prey.tile });
  game.active.attackBonus = prey.ac - 8;
  random
    .mockReturnValueOnce(0.65)
    .mockReturnValueOnce(0)
    .mockReturnValueOnce(0.65)
    .mockReturnValueOnce(0);
  expect(simulateCombat(game, [{ type: "huntedShot", tile: prey.tile }])).toMatchObject([
    { damage: 2 },
    { damage: 3 },
  ]);
});

it("applies Archery once per ranged weapon roll and removes it when switching to melee", () => {
  const game = new CombatManager(seededRandom(2), skirmishRules());
  const ranger = game.active;
  const prey = game.units[2];
  expect(game.preview(prey).stats).toMatchObject({ attackBonus: 8, damageBonus: 4 });
  expect(game.preview(prey, "aimed").stats).toMatchObject({ attackBonus: 8, aimBonus: 2 });
  game.execute({ type: "huntPrey", tile: prey.tile });
  const shots = game.preview(prey, "huntedShot");
  expect(shots.stats?.attackBonus).toBe(8);
  expect(shots.secondShot?.attackBonus).toBe(8);
  expect(game.preview(prey, "fireBolt").stats?.attackBonus).toBe(6);
  game.execute({ type: "switch", set: 2 });
  expect(ranger).toMatchObject({ archeryBonus: 0, attackBonus: 6, damageBonus: 4 });
  game.execute({ type: "switch", set: 1 });
  expect(ranger).toMatchObject({ archeryBonus: 2, attackBonus: 8, damageBonus: 4 });
});

it("requires an explicit Archery grant for a longbow Fighter", () => {
  const config = skirmishRules();
  const fighter = config.classes.fighter;
  fighter.equipment = { weapon: "longbow" };
  const base = statsAtLevel(0, 1, config);
  fighter.passiveFeatIds = ["archery"];
  expect(statsAtLevel(0, 1, config)).toMatchObject({
    attackBonus: base.attackBonus + 2,
    damageBonus: base.damageBonus,
  });
});
