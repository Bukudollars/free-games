import { expect, it, vi } from "vitest";
import { basicSave } from "../src/lib/hex/combat-calculator";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { typedDamage } from "../src/lib/hex/damage";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

function setup(rangerInCone = false) {
  const rules = skirmishRules();
  rules.blocked = [];
  rules.waves[1][1].cell = [3, 7];
  rules.waves[1][2].cell = [5, 7];
  rules.waves[1][rangerInCone ? 4 : 0].cell = [4, 7];
  const random = vi.fn(seededRandom(1));
  const game = new CombatManager(random, rules);
  const [fighter, imp, brute, wizard] = game.units;
  expect(game.active).toBe(wizard);
  random.mockClear().mockReturnValue(0.5);
  return {
    game,
    random,
    fighter,
    imp,
    brute,
    wizard,
    cast: { type: "burningHands", tile: imp.tile } as const,
  };
}
it("uses one shared roll and independent saves, includes allies, pays once and preserves MAP", () => {
  const { game, random, fighter, imp, brute, wizard, cast } = setup();
  wizard.attacks = 1;
  const area = game.burningHands(imp.tile);
  expect(area.victims.map((u) => u.id).sort()).toEqual([0, 1, 2]);
  expect(area.tiles).not.toContain(wizard.tile);
  expect(random).not.toHaveBeenCalled();
  imp.defenses.fire = "immune";
  brute.defenses.fire = "vulnerable";
  fighter.defenses.fire = "resistant";
  const event = game.execute(cast);
  expect(event).toMatchObject({ cone: area.tiles, damage: 0, critical: false });
  expect(imp.hp).toBe(imp.maxHP);
  expect(brute.hp).toBe(0);
  expect(brute.tile.occupant).toBeNull();
  // 12 fire, halved by the successful save, then by resistance.
  expect(fighter.hp).toBe(fighter.maxHP - 3);
  expect(random).toHaveBeenCalledTimes(6);
  expect(wizard).toMatchObject({ ap: 1, mp: 7, attacks: 1 });
  expect(game.execute(cast)).toBeNull();
});
it("blocks flames behind solid terrain and rejects illegal casts before payment", () => {
  const { game, imp, brute, fighter, wizard, cast, random } = setup();
  fighter.tile.terrain = { cover: "full", height: 2 };
  expect(game.burningHands(imp.tile).victims).toEqual([imp]);
  expect(game.execute({ ...cast, tile: brute.tile })).toBeNull();
  wizard.mp = 2;
  expect(game.execute(cast)).toBeNull();
  expect(wizard.ap).toBe(3);
  expect(random).not.toHaveBeenCalled();
});
it("applies natural save shifts, halves down and resolves typed defenses after saves", () => {
  const rules = skirmishRules();
  expect(
    [1, 10, 14, 20].map((roll) => basicSave(() => (roll - 1) / 20, 0, 14, 9, rules).damage),
  ).toEqual([18, 9, 4, 0]);
  expect(typedDamage(9, "cold", { cold: "resistant" })).toBe(4);
  expect(typedDamage(9, "lightning", { fire: "immune" })).toBe(9);
  const { game, imp, random } = setup();
  imp.defenses.fire = "immune";
  random.mockReturnValueOnce(0.99);
  expect(game.execute({ type: "fireBolt", tile: imp.tile })).toMatchObject({ damage: 0 });
  expect(imp.hp).toBe(imp.maxHP);
});

it("aims from a fixed center through empty ground and rejects unaffordable or occupied centers", () => {
  const { game, wizard, imp, random } = setup();
  const aim = game.grid.cell(6, 7);
  const center = game.grid.cell(2, 6);
  if (!aim || !center) throw Error("Missing tile");
  expect(game.coneCenters().get(wizard.tile)).toBe(2);
  expect(game.conePlan(imp.tile, aim)).toBeUndefined();
  expect(game.conePlan(wizard.tile, wizard.tile)).toBeUndefined();
  expect(game.conePlan(center, imp.tile)).toMatchObject({ cost: 3, mp: 3 });
  wizard.ap = 2;
  expect(game.conePlan(center, imp.tile)).toBeUndefined();
  const plan = game.conePlan(wizard.tile, aim);
  expect(plan).toMatchObject({ cost: 2, path: [] });
  expect(random).not.toHaveBeenCalled();
  if (!plan) throw Error("Missing plan");
  expect(game.execute(plan.commands[0])).toMatchObject({ type: "attack", direction: aim });
  expect(wizard).toMatchObject({ ap: 0, mp: 7 });
});

it("adds Ranger DEX proficiency and Resistance to the same Burning Hands save", () => {
  const { game, random, cast } = setup(true);
  const ranger = game.units[4];
  ranger.effects.resistance = { source: 5, value: 4 };
  // 3d6 rolls 2 each. A 7 on the d20 plus 4 DEX, 2 proficiency and 2 magic beats DC 14.
  random.mockReturnValue(0.31);
  expect(game.execute(cast)).toBeTruthy();
  expect(ranger.hp).toBe(ranger.maxHP - 3);
  expect(ranger.effects.resistance).toBeUndefined();
  expect(game.log.join("\n")).toContain("Ranger · DEX save d20 (7) + 8 (includes +2 proficiency)");
});
