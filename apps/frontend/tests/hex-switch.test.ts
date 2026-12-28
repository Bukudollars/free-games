import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

it("previews without mutation and switches shield, dice and reach without resetting attacks", () => {
  const rng = vi.fn(seededRandom(4480));
  const game = new CombatManager(rng);
  const hero = game.active;
  hero.attacks = 1;
  game.execute({ type: "raiseShield" });
  rng.mockClear();
  expect(game.switchPreview(hero.id, 2)?.profile).toMatchObject({
    weaponDice: 2,
    weaponDie: 6,
    ac: 16,
    raisedShieldBonus: 0,
  });
  expect(hero).toMatchObject({ ap: 2, ac: 18, raisedShieldBonus: 2 });
  game.execute({ type: "switch", set: 2 });
  expect(hero).toMatchObject({ ap: 1, ac: 16, raisedShieldBonus: 0, attacks: 1 });
  expect(game.canRaiseShield).toBe(false);
  expect(game.preview(game.units[1], "power").stats).toMatchObject({ count: 3, penalty: 5 });
  game.execute({ type: "switch", set: 1 });
  expect(hero).toMatchObject({ ap: 0, ac: 18, raisedShieldBonus: 0, attacks: 1 });
  expect(game.active).not.toBe(hero);
  expect(rng).not.toHaveBeenCalled();
});
it("rejects incompatible, unavailable, out-of-turn, redundant and unaffordable changes", () => {
  const config = skirmishRules();
  const game = new CombatManager(seededRandom(4480), config);
  const hero = game.active;
  expect(game.switchPreview(4, 2)).toBeNull();
  expect(game.prepareSet(4, 2)).toBe(false);
  expect(game.execute({ type: "switch", set: 1 })).toBeNull();
  const kit = config.classes.fighter.equipment;
  kit.secondary = { weapon: "greatsword", shield: "shield" };
  expect(game.execute({ type: "switch", set: 2 })).toBeNull();
  delete kit.secondary;
  expect(game.execute({ type: "switch", set: 2 })).toBeNull();
  expect(hero.ap).toBe(3);
  kit.secondary = { weapon: "greatsword" };
  hero.ap = 0;
  expect(game.execute({ type: "switch", set: 2 })).toBeNull();
  expect(hero.activeSet).toBe(1);
});
it("preserves resources and learned spells in melee and ranged sets", () => {
  for (const seed of [1, 15]) {
    const config = skirmishRules();
    // An optional second weapon must not change known spells.
    config.classes.wizard.equipment.secondary = { weapon: "mace" };
    const game = new CombatManager(seededRandom(seed), config);
    const hero = game.active;
    const { hp, mp, spellIds, channelDivinityCharges } = hero;
    game.execute({ type: "switch", set: 2 });
    expect(hero).toMatchObject({ hp, mp, spellIds, channelDivinityCharges, ap: 2, activeSet: 2 });
    if (hero.classId === "wizard") {
      expect(hero).toMatchObject({
        attack: "melee",
        weaponDie: 6,
        attackBonus: -1,
        spellAttackBonus: 6,
        spellSaveDC: 14,
        damageBonus: -1,
      });
      const target = game.targets("fireBolt")[0];
      expect(game.execute({ type: "fireBolt", tile: target.tile })).toMatchObject({
        spellId: "fireBolt",
      });
    } else expect(hero).toMatchObject({ attack: "shot", range: 8, ac: 14 });
  }
});
it("preserves ranged penalties, cover and sets through turns and wave preparation", () => {
  const game = new CombatManager(seededRandom(2));
  const hero = game.active;
  game.execute({ type: "cover", tile: game.coverSources()[0] });
  const shelter = hero.shelter;
  expect(shelter).toBeDefined();
  game.execute({ type: "switch", set: 2 });
  expect(hero.shelter).toBe(shelter);
  expect(hero).toMatchObject({ range: 1, attack: "melee", damageBonus: 4 });
  expect(game.targets("aimed")).toEqual([]);
  for (let i = 0; i < game.units.length; i++) game.execute({ type: "end" });
  expect(game.active.activeSet).toBe(2);
  game.result = "Victory";
  expect(game.prepareSet(0, 2)).toBe(true);
  expect(game.units[0].ap).toBe(0);
  const next = game.nextWave();
  expect(next?.units[4].range).toBe(1);
  expect(next?.units[0].ac).toBe(16);
});

it.each(["armor", "shield"])("rejects untrained %s during preparation and combat", (item) => {
  const config = skirmishRules();
  const kit = config.classes.wizard.equipment;
  kit.secondary = { weapon: "mace" };
  if (item === "shield") kit.secondary.shield = "shield";
  else kit.armor = "leather";
  const game = new CombatManager(seededRandom(1), config, 1, [], true);
  const wizard = game.active;
  expect(wizard.classId).toBe("wizard");
  expect(game.prepareSet(wizard.id, 2)).toBe(false);
  game.beginBattle();
  expect(game.switchPreview(wizard.id, 2)).toBeNull();
  expect(game.execute({ type: "switch", set: 2 })).toBeNull();
  expect(wizard).toMatchObject({ activeSet: 1, ac: 11, ap: 3 });
  expect(wizard.equipment?.shield).toBeUndefined();
  expect(game.canRaiseShield).toBe(false);
});
