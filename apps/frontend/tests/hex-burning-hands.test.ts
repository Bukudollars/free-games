import { expect, it, vi } from "vitest";
import { seededRandom } from "../src/lib/arena-mode";
import { basicSave } from "../src/lib/hex/combat-calculator";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { typedDamage } from "../src/lib/hex/damage";
import { skirmishRules } from "./hex-fixture";

function setup() {
  const rules = skirmishRules();
  rules.blocked = [];
  rules.waves[1][1].cell = [3, 7];
  rules.waves[1][2].cell = [5, 7];
  rules.waves[1][0].cell = [4, 7];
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
  expect(wizard).toMatchObject({ ap: 1, mp: 15, attacks: 1 });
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
