import { expect, it } from "vitest";
import { armorClass, modifier, statsAtLevel } from "../src/lib/hex/character";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { rules } from "../src/lib/hex/config";
import { buildHotbar } from "../src/lib/hex/hotbar";
import { seededRandom } from "../src/lib/hex/test-mode";

it("resolves starting weapons and supplies independently of spell attacks", () => {
  const hero = (id: number) => statsAtLevel(id, 1, rules);
  expect(hero(0).equipment).toMatchObject({
    weapon: { name: "Longsword" },
    armor: { name: "Chain Mail" },
    shield: { ac: 2 },
    gear: ["Handaxe × 2", "Explorer’s Pack"],
  });
  expect(hero(3)).toMatchObject({
    mainHand: "Quarterstaff",
    attack: "melee",
    weaponDie: 6,
    weaponDice: 1,
    equipment: {
      weapon: { name: "Quarterstaff", die: 6 },
      gear: ["Spellbook", "Scholar’s Pack"],
    },
  });
  expect(hero(4)).toMatchObject({
    attackName: "Longbow Shot",
    range: 8,
    equipment: {
      armor: { name: "Leather Armor" },
      gear: ["Quiver with 20 arrows", "Shortsword × 2", "Explorer’s Pack"],
      weapon: { damageType: "piercing" },
    },
  });
  expect(hero(5).equipment).toMatchObject({ weapon: { name: "Mace" }, gear: ["Holy Symbol"] });
});

it("derives attacks and defenses from shared items without granting feats", () => {
  const config = structuredClone(rules);
  const fighter = config.classes.fighter;
  fighter.attributes.dexterity = 8;
  expect(statsAtLevel(0, 1, config).ac).toBe(18);
  fighter.attributes.dexterity = 18;
  fighter.equipment = { weapon: "longbow", armor: "scaleMail" };
  config.equipment.weapons.longbow.die = 6;
  config.equipment.weapons.longbow.range = 7;
  expect(statsAtLevel(0, 2, config)).toMatchObject({
    attack: "shot",
    attackBonus: 6,
    weaponDie: 6,
    range: 7,
    featIds: ["power"],
    ac: 16,
  });
  expect(statsAtLevel(4, 1, config)).toMatchObject({ weaponDie: 6, range: 7, ac: 15 });
  expect(statsAtLevel(4, 1, rules).weaponDie).toBe(8);
});

it("keeps class shield training independent of feats and active equipment", () => {
  const config = structuredClone(rules);
  config.classes.fighter.passiveFeatIds = [];
  expect(statsAtLevel(0, 1, config).equipment?.shield).toBeDefined();
  expect(config.classes.wizard.shieldProficient).toBe(false);
  expect(config.classes.ranger.shieldProficient).toBe(true);
  expect(statsAtLevel(4, 1, config).equipment?.shield).toBeUndefined();
  config.classes.ranger.equipment = { weapon: "shortsword", shield: "shield" };
  expect(statsAtLevel(4, 1, config).equipment?.shield).toBeDefined();
});

it("removes Raise Shield immediately when the active shield is lost", () => {
  const game = new CombatManager(seededRandom(4480));
  const fighter = game.active;
  if (!fighter.equipment?.shield) throw Error("Expected a shield");
  expect(game.canRaiseShield).toBe(true);
  fighter.equipment.shield = undefined;
  expect(buildHotbar(game).some((slot) => slot.id === "raiseShield")).toBe(false);
  expect(game.canRaiseShield).toBe(false);
  expect(game.execute({ type: "raiseShield" })).toBeNull();
  expect(fighter.ap).toBe(3);
});

it.each([false, true])(
  "offers Raise Shield only for an equipped shield (Wizard trained: %s)",
  (trained) => {
    const config = structuredClone(rules);
    delete config.classes.fighter.equipment.shield;
    config.classes.wizard.equipment.shield = "shield";
    config.classes.wizard.shieldProficient = trained;
    const game = new CombatManager(seededRandom(4480), config);
    const wizard = game.units[3];
    expect(!!wizard.equipment?.shield).toBe(trained);
    expect(wizard.ac).toBe(trained ? 13 : 11);
    for (let i = 0; i < game.units.length; i++) {
      const actor = game.active;
      const eligible = (trained && actor.classId === "wizard") || actor.classId === "cleric";
      expect(buildHotbar(game).some((slot) => slot.id === "raiseShield")).toBe(eligible);
      expect(game.canRaiseShield).toBe(eligible);
      expect(game.tileActions(actor.tile).some((a) => a.type === "raiseShield")).toBe(eligible);
      const before = armorClass(actor);
      const result = game.execute({ type: "raiseShield" });
      expect(result).toEqual(eligible ? { type: "raiseShield" } : null);
      expect(actor.ap).toBe(eligible ? 2 : 3);
      expect(armorClass(actor)).toBe(before + (eligible ? 2 : 0));
      game.execute({ type: "end" });
    }
  },
);

it("checks each class against every weapon independently of level and damage", () => {
  const config = structuredClone(rules);
  const simple = ["mace", "quarterstaff", "crossbow"];
  const all = Object.keys(config.equipment.weapons) as Array<keyof typeof config.equipment.weapons>;
  for (const [id, classId, trained] of [
    [0, "fighter", all],
    [3, "wizard", ["quarterstaff", "crossbow"]],
    [4, "ranger", all],
    [5, "cleric", simple],
  ] as const) {
    const definition = config.classes[classId];
    for (const weapon of all) {
      definition.equipment = { weapon };
      const profile = statsAtLevel(id, 9, config);
      const proficient = trained.some((item) => item === weapon);
      expect(profile.equipment?.weaponProficient).toBe(proficient);
      const power = modifier(profile.attributes[profile.equipment?.attribute ?? "strength"]);
      expect(profile.attackBonus).toBe(
        power + (proficient ? 4 : 0) + (classId === "ranger" && profile.attack === "shot" ? 2 : 0),
      );
      expect(profile.damageBonus).toBe(power + (profile.duelingActive ? 2 : 0));
    }
  }
});

it("uses the attacking hand's training when the other weapon is proficient", () => {
  const config = structuredClone(rules);
  config.classes.cleric.equipment = { weapon: "longsword", offHand: "mace" };
  const cleric = statsAtLevel(5, 1, config);
  expect(cleric.equipment).toMatchObject({ weaponProficient: false, offHandProficient: true });
  expect(cleric).toMatchObject({ attackBonus: 2, damageBonus: 2, spellAttackBonus: 5 });
});

it("equips only trained armor categories and falls back to unarmored AC", () => {
  const config = structuredClone(rules);
  for (const [id, classId, allowed] of [
    [0, "fighter", 3],
    [4, "ranger", 2],
    [5, "cleric", 2],
    [3, "wizard", 0],
  ] as const) {
    const kit = config.classes[classId].equipment;
    delete kit.armor;
    const unarmored = statsAtLevel(id, 1, config);
    for (const [index, armor] of (["leather", "scaleMail", "chainMail"] as const).entries()) {
      kit.armor = armor;
      const hero = statsAtLevel(id, 1, config);
      expect(hero.equipment?.armor).toEqual(
        index < allowed ? config.equipment.armor[armor] : undefined,
      );
      if (index >= allowed) expect(hero.ac).toBe(unarmored.ac);
    }
  }
});
