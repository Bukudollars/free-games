import { expect, it } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { formation } from "../src/lib/hex/encounters";
import { RestManager, restDefaults, scheduledRest } from "../src/lib/hex/rest-manager";
import { skirmishRules } from "./hex-fixture";

it("alternates rests independently of leveling and supports other intervals", () => {
  expect([1, 2, 3, 4, 99, 100].map((n) => scheduledRest(n, restDefaults))).toEqual([
    "short",
    "long",
    "short",
    "long",
    "short",
    "long",
  ]);
  expect(scheduledRest(3, { ...restDefaults, longRestWaveInterval: 3 })).toBe("long");
  expect(() => scheduledRest(0, restDefaults)).toThrow();
  expect(() => scheduledRest(1, { ...restDefaults, longRestWaveInterval: 0 })).toThrow();
});

it("rounds down, clamps, and applies one rest to the party only", () => {
  const game = new CombatManager(() => 0, skirmishRules());
  const [fighter, imp, , wizard, ranger, cleric] = game.units;
  fighter.hp = 1;
  fighter.potionCharges = 0;
  imp.hp = 1;
  Object.assign(wizard, { hp: 1, mp: 0, maxMP: 1 });
  ranger.hp--;
  Object.assign(cleric, { hp: 0, mp: 15, channelDivinityCharges: 0 });
  const rest = new RestManager();
  const summary = rest.resolve("short", 1, game.units, game.config);
  expect(summary.members).toHaveLength(4);
  expect(summary.members[0].hp).toEqual({ before: 1, after: 4, max: 13, gain: 3 });
  expect(fighter).toMatchObject({ hp: 4, mp: 0, potionCharges: 0 });
  expect(imp.hp).toBe(1);
  expect(wizard).toMatchObject({ hp: 2, mp: 1 });
  expect(ranger.hp).toBe(ranger.maxHP);
  expect(cleric).toMatchObject({ hp: 2, mp: 16, channelDivinityCharges: 1 });
  expect(rest.resolve("long", 1, game.units, game.config)).toBe(summary);
  expect(fighter.hp).toBe(4);
});

it("rejects invalid rates before changing any resource", () => {
  const config = skirmishRules();
  const game = new CombatManager(() => 0, config);
  game.units[0].hp = 1;
  config.rest.short.mp = Number.NaN;
  const rest = new RestManager();
  expect(() => rest.resolve("short", 1, game.units, config)).toThrow();
  expect(rest.summary).toBeUndefined();
  expect(game.units[0].hp).toBe(1);
});

it("carries resources through a victory and equipment changes without scheduled rests", () => {
  const config = skirmishRules();
  config.rest.enabled = false;
  config.waves[1] = formation(["imp", 1, 5]);
  const game = new CombatManager(() => 0.999, config);
  for (let i = 0; i < game.units.length && game.active.id !== 0; i++) game.execute({ type: "end" });
  const [fighter, imp, wizard, , cleric] = game.units;
  fighter.hp = 1;
  wizard.mp = 2;
  cleric.channelDivinityCharges = 0;
  game.execute({ type: "attack", tile: imp.tile });
  expect(game.result).toBe("Victory");
  expect(game.recovery).toBeUndefined();
  expect(game.prepareSet(0, 2)).toBe(true);
  const next = game.nextWave();
  expect(next?.units[0]).toMatchObject({ hp: 1, activeSet: 2 });
  expect(next?.units[3].mp).toBe(2);
  expect(next?.units[5].channelDivinityCharges).toBe(0);
});
