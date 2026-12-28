import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { buildHotbar, type SlotId } from "../src/lib/hex/hotbar";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

function setup(seed: number) {
  const random = vi.fn(seededRandom(seed));
  const game = new CombatManager(random, skirmishRules());
  const slot = (id: SlotId) => buildHotbar(game).find((s) => s.id === id);
  random.mockClear();
  return { game, actor: game.active, random, slot };
}
it.each([
  [
    4480,
    "fighter",
    ["move", "attack", "power", "switch", "raiseShield", "cover", "potion", "secondWind"],
  ],
  [
    1,
    "wizard",
    [
      "move",
      "attack",
      "fireBolt",
      "missile",
      "burningHands",
      "frostBolt",
      "shockingGrasp",
      "cover",
      "potion",
    ],
  ],
  [2, "ranger", ["move", "attack", "aimed", "huntedShot", "huntPrey", "switch", "cover", "potion"]],
  [
    15,
    "cleric",
    [
      "move",
      "attack",
      "divine",
      "heal",
      "cure",
      "sacredFlame",
      "resistance",
      "switch",
      "raiseShield",
      "cover",
      "potion",
    ],
  ],
] as const)(
  "derives the seeded %i %s bar from the current loadout without side effects",
  (seed, role, ids) => {
    const { game, actor, random, slot } = setup(seed);
    expect(actor.classId).toBe(role);
    const { ap, mp, attacks, potionCharges } = actor;
    expect(buildHotbar(game).map((s) => s.id)).toEqual(ids);
    for (const id of actor.spellIds) {
      const { mp, ap, range } = game.config.spells[id];
      expect(slot(id)).toMatchObject({ ap, mp, range });
    }
    for (const id of actor.featIds) expect(slot(id)?.ap).toBe(game.config.feats[id].ap);
    expect(slot("move")?.ap).toBe(game.config.moveCost);
    expect(slot("attack")).toMatchObject({ label: actor.mainHand, ap: game.config.attackCost });
    expect(slot("potion")).toMatchObject({ ap: 1, count: 1, reason: "Already at full HP" });
    expect(random).not.toHaveBeenCalled();
    expect(actor).toMatchObject({ ap, mp, attacks, potionCharges });
  },
);
it("distinguishes an affordable approach from an unreachable feat and an AP shortage", () => {
  const { game, actor, slot } = setup(4480);
  expect(slot("attack")?.targets?.get(game.units[1].tile)).toBe(3);
  expect(slot("power")?.reason).toBeTruthy();
  expect(slot("cover")?.reason).toMatch(/crate/);
  game.execute({ type: "raiseShield" });
  expect(slot("raiseShield")?.reason).toMatch(/Shield already raised/);
  game.execute({ type: "switch", set: 2 });
  expect(slot("raiseShield")).toBeUndefined();
  expect(slot("attack")?.label).toBe("Greatsword");
  expect(slot("power")?.reason).toMatch(/Needs 2 AP/);
  expect(actor.ap).toBe(1);
});
it("refreshes incompatibility, potion charges and approach choices from live state", () => {
  const { game, actor, slot } = setup(2);
  expect(slot("aimed")?.targets?.get(game.units[2].tile)).toBe(2);
  game.execute({ type: "switch", set: 2 });
  expect(slot("aimed")?.reason).toMatch(/ranged weapon/);
  actor.hp--;
  expect(slot("potion")?.reason).toBeUndefined();
  game.execute({ type: "potion" });
  expect(slot("potion")).toMatchObject({ count: 0, reason: "Empty · Refills on long rest" });
  expect(actor.ap).toBe(1);
});
it("shows mana and target restrictions and uses customized spell costs", () => {
  const { game, actor, slot } = setup(15);
  expect(slot("heal")?.reason).toMatch(/full HP/);
  actor.hp--;
  game.config.spells.heal.mp = 5;
  actor.mp = 4;
  expect(slot("heal")).toMatchObject({ mp: 5, reason: "Needs 5 MP · 4 left" });
  expect(slot("cure")?.targets?.has(actor.tile)).toBe(true);
  actor.ap = 1;
  expect(slot("cure")?.reason).toMatch(/Needs 2 AP/);
});

it("requires the Second Wind feat even for a wounded Fighter", () => {
  const config = skirmishRules();
  config.classes.fighter.selfFeatIds = [];
  const game = new CombatManager(seededRandom(4480), config);
  expect(game.active.classId).toBe("fighter");
  game.active.hp--;
  expect(game.active.secondWindCharges).toBe(0);
  expect(buildHotbar(game).some((slot) => slot.id === "secondWind")).toBe(false);
  expect(game.execute({ type: "secondWind" })).toBeNull();
});

it("previews Second Wind without rolling and spends one charge independently of attacks and potions", () => {
  const { game, actor, random, slot } = setup(4480);
  const wind = { type: "secondWind" } as const;
  expect(slot("secondWind")).toMatchObject({ ap: 1, count: 1, reason: "Already at full HP" });
  expect(game.execute(wind)).toBeNull();
  Object.assign(actor, { hp: 1, level: 3, attacks: 2, reactionAvailable: false });
  expect(game.tileActions(actor.tile).find((a) => a.type === "secondWind")).toMatchObject({
    cost: 1,
    commands: [wind],
  });
  expect(slot("secondWind")?.reason).toBeUndefined();
  expect(random).not.toHaveBeenCalled();
  random.mockReturnValueOnce(0.5);
  expect(game.execute(wind)).toMatchObject({ type: "heal", target: actor.id, healing: 9 });
  expect(actor).toMatchObject({
    ap: 2,
    hp: 10,
    attacks: 2,
    reactionAvailable: false,
    potionCharges: 1,
    secondWindCharges: 0,
  });
  expect(game.execute(wind)).toBeNull();
  expect(slot("secondWind")).toMatchObject({ count: 0, reason: "Spent · Rest to recharge" });
  expect(random).toHaveBeenCalledTimes(1);
});

it("requires a living Fighter and enough AP, caps healing and ends the turn on the last AP", () => {
  const { game, actor, random } = setup(4480);
  const wind = { type: "secondWind" } as const;
  actor.hp = 0;
  expect(game.execute(wind)).toBeNull();
  actor.hp = actor.maxHP - 1;
  actor.ap = 0;
  expect(game.execute(wind)).toBeNull();
  expect(random).not.toHaveBeenCalled();
  actor.ap = 1;
  expect(game.execute(wind)).toMatchObject({ healing: 1 });
  expect(actor.hp).toBe(actor.maxHP);
  expect(game.active).not.toBe(actor);
  game.active.hp--;
  expect(game.execute(wind)).toBeNull();
  expect(random).toHaveBeenCalledTimes(1);
});
