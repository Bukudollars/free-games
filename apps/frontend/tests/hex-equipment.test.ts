import { expect, it } from "vitest";
import { armorClass, statsAtLevel } from "../src/lib/hex/character";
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

it.each([false, true])(
  "requires an equipped shield and Shield Proficiency (Wizard trained: %s)",
  (trained) => {
    const config = structuredClone(rules);
    delete config.classes.fighter.equipment.shield;
    config.classes.wizard.equipment.shield = "shield";
    if (trained) config.classes.wizard.passiveFeatIds = ["shieldProficiency"];
    const game = new CombatManager(seededRandom(4480), config);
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
