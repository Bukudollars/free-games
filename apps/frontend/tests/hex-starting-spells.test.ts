import { expect, it, vi } from "vitest";
import { seededRandom } from "../src/lib/arena-mode";
import { armorClass } from "../src/lib/hex/character";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { elements } from "../src/lib/hex/spells";
import { applyEffect } from "../src/lib/hex/status-effects";
import { skirmishRules } from "./hex-fixture";

function encounter(seed = 1, spell?: import("../src/lib/hex/spells").SpellId) {
  const rules = skirmishRules();
  rules.blocked = [];
  rules.waves[1][1].cell = seed === 1 ? [3, 7] : [4, 9];
  const random = vi.fn(seededRandom(seed));
  const game = new CombatManager(random, rules, 1, [], true);
  if (spell && rules.spells[spell].level) {
    expect(game.prepareSpell(game.active.id, seed === 1 ? "burningHands" : "cure", false)).toBe(
      true,
    );
    expect(game.prepareSpell(game.active.id, spell, true)).toBe(true);
  }
  game.beginBattle();
  const [fighter, imp, brute, wizard, ranger, cleric] = game.units;
  imp.hp = imp.maxHP = 100;
  random.mockClear().mockReturnValue(0.5);
  return { game, random, imp, brute, fighter, wizard, ranger, cleric, tile: imp.tile };
}
it.each([
  ["frostBolt", 1, 4, 2, 0, "cold"],
  ["shockingGrasp", 1, 6, 2, 0, "lightning"],
  ["guidingBolt", 15, 6, 3, 3, "radiant"],
  ["inflictWounds", 15, 10, 3, 3, "necrotic"],
] as const)(
  "%s uses spell attack, damage, and shared penalty",
  (type, seed, sides, count, mp, element) => {
    const { game, tile, imp, random } = encounter(seed, type);
    const actor = game.active;
    actor.mp = mp;
    const melee = type === "shockingGrasp" || type === "inflictWounds";
    expect(game.preview(imp, type).stats).toMatchObject({
      attackBonus: actor.spellAttackBonus,
      adjacentPenalty: melee ? 0 : 2,
      count,
      weaponDie: sides,
      damageBonus: 0,
    });
    expect(game.execute({ type, tile })).toMatchObject({ damage: count * (1 + sides / 2) });
    expect(actor).toMatchObject({ ap: 1, mp: 0, attacks: 1 });
    expect(game.log.at(-1)).toContain(element);
    expect(random).toHaveBeenCalledTimes(count + 1);
    if (type === "frostBolt" || type === "shockingGrasp") {
      expect(imp.effects[type]?.turns).toBe(1);
      if (type === "frostBolt") expect(imp.speed).toBe(5);
      while (game.active !== imp) game.execute({ type: "end" });
      game.execute({ type: "end" });
      expect(imp.effects[type]).toBeUndefined();
      expect(imp.speed).toBe(6);
    }
    if (type === "guidingBolt") {
      expect(game.preview(imp).stats?.attackBonus).toBe(actor.attackBonus + 2);
      random.mockReturnValue(0);
      game.execute({ type: "attack", tile });
      expect(imp.effects.guidingBolt).toBeUndefined();
    }
  },
);
it.each(elements)("requires a choice and resolves %s Orb against the chosen defense", (element) => {
  const { game, wizard, imp, random, tile } = encounter(1, "chromaticOrb");
  imp.defenses[element] = "vulnerable";
  expect(game.execute({ type: "chromaticOrb", tile })).toBeNull();
  expect(random).not.toHaveBeenCalled();
  expect(game.execute({ type: "chromaticOrb", tile, element })).toMatchObject({ damage: 30 });
  expect(wizard).toMatchObject({ ap: 1, mp: 15, attacks: 1 });
});
it("teleports without a route, respecting walls, occupancy and range", () => {
  const { game, wizard, brute, tile } = encounter(1, "blinkStep");
  const from = wizard.tile;
  const landing = game.grid.cell(4, 7);
  if (!landing) throw Error("Missing tile");
  for (const t of [tile, brute.tile, from])
    expect(game.execute({ type: "blinkStep", tile: t })).toBeNull();
  tile.terrain = { cover: "full", height: 2 };
  expect(game.execute({ type: "blinkStep", tile: landing })).toBeNull();
  tile.terrain = undefined;
  expect(game.execute({ type: "blinkStep", tile: landing })).toBeTruthy();
  expect(wizard).toMatchObject({ ap: 2, mp: 15, attacks: 0 });
  expect(from.occupant).toBeNull();
  expect(landing.occupant).toBe(wizard.id);
});
it("Sacred Flame scales, rolls a save and preserves attack count; Resistance is consumed on one save", () => {
  const { game, cleric, imp, tile, random } = encounter(15);
  cleric.mp = 0;
  cleric.attacks = 2;
  cleric.cantripDice = 3;
  imp.effects.resistance = { source: 0, value: 4 };
  expect(game.execute({ type: "sacredFlame", tile })).toMatchObject({ damage: 4 });
  expect(random).toHaveBeenCalledTimes(5);
  expect(imp.effects.resistance).toBeUndefined();
  expect(cleric).toMatchObject({ attacks: 2, ap: 1, mp: 0 });
});
it("validates the entire Bless group, charges once and adds a d4 on attacks", () => {
  const { game, cleric, wizard, ranger, fighter, imp, random } = encounter(15, "bless");
  const cast = { type: "bless", tile: fighter.tile } as const;
  for (const extra of [[fighter.tile], [imp.tile], [wizard.tile, ranger.tile, imp.tile]])
    expect(game.execute({ ...cast, extra })).toBeNull();
  expect(random).not.toHaveBeenCalled();
  expect(game.execute({ ...cast, extra: [wizard.tile, ranger.tile] })).toBeTruthy();
  expect(cleric).toMatchObject({ ap: 1, mp: 13, attacks: 0 });
  for (const u of [fighter, ranger, wizard]) expect(u.effects.bless?.turns).toBe(3);
  while (game.active !== ranger) game.execute({ type: "end" });
  expect(game.execute({ type: "attack", tile: imp.tile })).toBeTruthy();
  expect(game.log.at(-1)).toContain("+ 3 (Bless)");
});
it("applies Shield of Faith and Resistance to allies without healing, spending charges or advancing MAP", () => {
  const { game, cleric, wizard, fighter } = encounter(15, "shieldOfFaith");
  const ac = armorClass(fighter);
  expect(game.execute({ type: "shieldOfFaith", tile: fighter.tile })).toBeTruthy();
  expect(armorClass(fighter)).toBe(ac + 2);
  expect(game.execute({ type: "resistance", tile: wizard.tile })).toBeTruthy();
  expect(wizard.effects.resistance?.value).toBe(4);
  expect(cleric).toMatchObject({ ap: 1, mp: 14, attacks: 0, potionCharges: 1 });
  for (let n = 0; n < 3; n++) {
    while (game.active !== fighter) game.execute({ type: "end" });
    game.execute({ type: "end" });
  }
  expect(armorClass(fighter)).toBe(ac);
});

it("prevents duplicate slows and clears status modifiers on removal", () => {
  const { game, wizard, imp, tile } = encounter();
  game.execute({ type: "frostBolt", tile });
  expect(applyEffect(imp, wizard, "frostBolt", game.config)).toBe(false);
  expect(imp.effects.frostBolt).toMatchObject({ source: wizard.id, turns: 1, value: 1 });
  expect(imp.speed).toBe(5);
  game.turns.remove(imp);
  expect(imp.speed).toBe(6);
  expect(imp.effects).toEqual({});
});
