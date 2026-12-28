import { expect, it, vi } from "vitest";
import { statsAtLevel } from "../src/lib/hex/character";
import { CombatManager } from "../src/lib/hex/combat-manager";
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
      ["aimed"],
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
