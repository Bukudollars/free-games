import { expect, it } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { rules } from "../src/lib/hex/config";
import { formation } from "../src/lib/hex/encounters";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import { replayEnemyMemory, serializeEnemyMemory } from "../src/lib/hex/enemy-memory";
import { seededRandom } from "../src/lib/hex/test-mode";

it("gives repeated monsters separate identities, tiles, rolls and mutable resources", () => {
  const config = structuredClone(rules);
  config.waves[1] = formation(["imp", 7, 5], ["imp", 8, 5], ["brute", 9, 5]);
  config.monsters.imp.classId = "wizard";
  const game = new CombatManager(seededRandom(1), config);
  const [, a, b, brute, wizard] = game.units;
  expect(a).toMatchObject({
    name: "Imp 1",
    monsterId: "imp",
    model: "imp",
    classId: "wizard",
    player: false,
    hp: 11,
    mp: 5,
    spellIds: [
      "fireBolt",
      "missile",
      "burningHands",
      "frostBolt",
      "shockingGrasp",
      "chromaticOrb",
      "blinkStep",
    ],
  });
  expect(b.name).toBe("Imp 2");
  expect(brute.name).toBe("Brute");
  expect(a.instanceKey).not.toBe(b.instanceKey);
  expect(a.instanceKey).not.toBe(wizard.instanceKey);
  expect(a.initiative).not.toBe(b.initiative);
  for (const u of [a, b]) {
    expect(u.tile.occupant).toBe(u.id);
    expect(game.turns.order).toContain(u);
  }
  a.attributes.intelligence = 20;
  a.spellIds.pop();
  a.hp = a.mp = a.potionCharges = 0;
  expect(b).toMatchObject({
    attributes: { intelligence: 8 },
    hp: 11,
    mp: 5,
    potionCharges: 1,
    spellIds: [
      "fireBolt",
      "missile",
      "burningHands",
      "frostBolt",
      "shockingGrasp",
      "chromaticOrb",
      "blinkStep",
    ],
  });
  expect(config.monsters.imp.attributes.intelligence).toBe(8);
  expect(wizard.knownSpellIds).toEqual([
    "fireBolt",
    "missile",
    "burningHands",
    "frostBolt",
    "shockingGrasp",
    "chromaticOrb",
    "blinkStep",
  ]);
});

it("uses class defaults and monster overrides through the ordinary AI and action validation", () => {
  const config = structuredClone(rules);
  config.waves[1] = formation(["brute", 1, 5], ["imp", 5, 5]);
  config.monsters.brute.classId = "fighter";
  Object.assign(config.monsters.imp, {
    classId: "wizard",
    maxMP: 3,
    speed: 4,
    spellIds: ["missile"],
    featIds: [],
  });
  const game = new CombatManager(() => 0, config);
  for (let i = 0; i < game.units.length && !game.active.monsterId; i++)
    game.execute({ type: "end" });
  const imp = game.active;
  expect(imp).toMatchObject({ monsterId: "imp", speed: 4, mp: 3, spellIds: ["missile"] });
  expect(game.execute({ type: "fireBolt", tile: game.units[0].tile })).toBeNull();
  expect(game.execute(enemyAction(game))).toMatchObject({ spellId: "missile", damage: 6 });
  expect(imp).toMatchObject({ mp: 0, ap: 1, attacks: 0 });
  expect(enemyAction(game).type).not.toBe("missile");
  game.execute({ type: "end" });
  for (let i = 0; i < game.units.length && game.active.monsterId !== "brute"; i++)
    game.execute({ type: "end" });
  const brute = game.active;
  expect(brute).toMatchObject({ player: false, featIds: ["power"], hp: 20 });
  brute.speed = 0;
  expect(enemyAction(game).type).toBe("power");
  expect(game.execute(enemyAction(game))).toMatchObject({ type: "attack" });
  expect(brute).toMatchObject({ ap: 1, attacks: 2 });
});

it("removes only the defeated copy and carries heroes across different wave lineups", () => {
  const config = structuredClone(rules);
  config.waves[1] = formation(["imp", 1, 5], ["imp", 3, 5]);
  config.waves[2] = formation(["brute", 9, 5], ["imp", 7, 5], ["imp", 8, 5]);
  const game = new CombatManager(() => 0.999, config);
  for (let i = 0; i < game.units.length && game.active.classId !== "fighter"; i++)
    game.execute({ type: "end" });
  const [, a, b] = game.units;
  expect(game.execute({ type: "attack", tile: a.tile })).toMatchObject({ dead: true });
  expect(a.tile.occupant).toBeNull();
  expect(game.result).toBeNull();
  expect(game.targets()).toContain(b);
  expect(game.execute({ type: "attack", tile: b.tile })).toMatchObject({ dead: true });
  expect(game.result).toBe("Victory");
  expect(game.prepareSet(4, 2)).toBe(true);
  const next = game.nextWave();
  expect(next?.units[3]).toMatchObject({ name: "Imp 2", hp: 17, level: 1, player: false });
  expect(next?.units[4]).toMatchObject({ name: "Wizard", level: 1, activeSet: 1 });
  expect(next?.units[5]).toMatchObject({ name: "Ranger", level: 1, activeSet: 2 });
  expect(next?.units[6]).toMatchObject({ name: "Cleric", level: 1 });
});

it("allows classless monsters to heal another copy and share no charges or mana", () => {
  const config = structuredClone(rules);
  config.waves[1] = formation(["imp", 7, 5], ["imp", 8, 5]);
  const imp = config.monsters.imp;
  imp.castingAttribute = "wisdom";
  imp.spellIds = ["heal"];
  imp.featIds = ["power"];
  imp.maxMP = 3;
  const game = new CombatManager(() => 0.5, config);
  for (let n = 0; n < game.units.length && game.active.player; n++) game.execute({ type: "end" });
  const [, caster, ally] = game.units;
  ally.hp = 3;
  caster.potionCharges = 0;
  caster.featIds.pop();
  expect(game.execute(enemyAction(game))).toMatchObject({
    type: "heal",
    actor: caster.id,
    target: ally.id,
    healing: 2,
  });
  expect(caster).toMatchObject({ mp: 0, ap: 2, attacks: 0 });
  expect(ally).toMatchObject({ mp: 3, hp: 5, featIds: ["power"], potionCharges: 1 });
  expect(imp.featIds).toEqual(["power"]);
});

it.each([
  [2, "Defeat"],
  [3, "Victory"],
  [11, "Victory"],
] as const)(
  "deploys two Imps and Brutes per wave with seed %i and handles second-wave %s",
  (seed, outcome) => {
    const first = new CombatManager(seededRandom(seed));
    for (const wave of [1, 2]) {
      const battle = wave === 1 ? first : first.nextWave();
      if (!battle) throw Error("Second wave unavailable");
      const enemies = battle.units.filter((u) => !u.player);
      expect(enemies.map((u) => u.name)).toEqual(["Imp 1", "Brute 1", "Imp 2", "Brute 2"]);
      expect(enemies.map((u) => u.hp)).toEqual(
        battle.wave === 1 ? [11, 20, 11, 20] : [17, 30, 17, 30],
      );
      for (const u of battle.units) {
        expect(u.tile).toMatchObject({ blocked: false, occupant: u.id });
        expect(battle.turns.order).toContain(u);
      }
      for (let n = 0; n < 160 && !battle.result; n++) {
        const type =
          battle.active.classId === "wizard"
            ? "fireBolt"
            : battle.active.classId === "cleric"
              ? "divine"
              : "attack";
        const target = battle.targets(type)[0];
        expect(
          battle.execute(
            !battle.active.player
              ? enemyAction(battle)
              : target
                ? { type, tile: target.tile }
                : { type: "end" },
          ),
        ).toBeTruthy();
      }
      const result = wave === 1 ? "Victory" : outcome;
      expect(battle.result).toBe(result);
      expect(serializeEnemyMemory(battle.units)).toBe("{}");
      replayEnemyMemory(battle.log, battle.units, battle.wave, battle.config);
      expect(serializeEnemyMemory(battle.units)).toBe("{}");
      expect(enemies.every((u) => u.hp === 0)).toBe(result === "Victory");
      const earnedLevel = wave === 2 && result === "Victory";
      expect(battle.didLevelUp).toBe(earnedLevel);
      for (const hero of battle.units.filter((u) => u.player))
        expect(hero.level).toBe(earnedLevel ? 2 : 1);
    }
  },
);

it("lets a monster override inherited spellcasting training without changing its class", () => {
  const config = structuredClone(rules);
  const imp = config.monsters.imp;
  imp.classId = "wizard";
  const caster = () => new CombatManager(seededRandom(1), config).units[1];
  expect(caster()).toMatchObject({
    spellcastingProficient: true,
    spellAttackBonus: 1,
    spellSaveDC: 9,
  });
  imp.spellcastingProficient = false;
  expect(caster()).toMatchObject({
    spellcastingProficient: false,
    spellAttackBonus: -1,
    spellSaveDC: 7,
  });
  expect(config.classes.wizard.spellcastingProficient).toBe(true);
});
