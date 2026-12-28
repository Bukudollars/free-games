import { expect, it, vi } from "vitest";
import { boardLayout } from "../src/lib/hex/board";
import { modifier, savingThrowBonus, statsAtLevel } from "../src/lib/hex/character";
import { calculateAttack } from "../src/lib/hex/combat-calculator";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { formation } from "../src/lib/hex/encounters";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import { distance, HexGrid, walkable } from "../src/lib/hex/hex-grid";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

it("derives the four level-one profiles from their class sheets", () => {
  const game = new CombatManager(() => 0);
  const heroes = game.units.filter((u) => u.player);
  expect(heroes).toMatchObject([
    {
      name: "Fighter",
      maxHP: 13,
      ac: 18,
      initiativeBonus: 3,
      attackBonus: 6,
      damageBonus: 6,
      weaponDie: 8,
      range: 1,
      maxMP: 0,
    },
    {
      name: "Wizard",
      maxHP: 7,
      ac: 11,
      initiativeBonus: 1,
      attackBonus: 1,
      damageBonus: -1,
      weaponDie: 6,
      weaponDice: 1,
      range: 1,
      maxMP: 10,
      spellAttackBonus: 6,
      spellSaveDC: 14,
    },
    {
      name: "Ranger",
      maxHP: 12,
      ac: 15,
      initiativeBonus: 4,
      attackBonus: 8,
      damageBonus: 4,
      weaponDie: 8,
      range: 8,
      maxMP: 0,
    },
    {
      name: "Cleric",
      maxHP: 10,
      ac: 16,
      initiativeBonus: 0,
      attackBonus: 4,
      damageBonus: 2,
      weaponDie: 6,
      range: 1,
      maxMP: 9,
      spellAttackBonus: 5,
      spellSaveDC: 13,
    },
  ]);
  for (const hero of heroes) {
    expect(hero).toMatchObject({
      proficiencyBonus: 2,
      maxAP: 3,
      speed: 6,
      initiative: 1 + hero.initiativeBonus,
      hp: hero.maxHP,
      mp: hero.maxMP,
    });
    if (!hero.maxMP) {
      expect(hero.spellAttackBonus).toBeUndefined();
      expect(hero.spellSaveDC).toBeUndefined();
    }
  }
  expect(statsAtLevel(heroes[2].id, 2, game.config)).toMatchObject({
    initiativeBonus: 5,
    ac: 16,
    attackBonus: 9,
  });
  expect(statsAtLevel(heroes[3].id, 2, game.config)).toMatchObject({
    spellAttackBonus: 6,
    spellSaveDC: 14,
    attackBonus: 4,
  });
});

it("round trips each axial center through world and pointer coordinates", () => {
  const grid = new HexGrid(9, 7, 1.25),
    layout = boardLayout(grid);
  for (const tile of grid.tiles) {
    const { x, z } = grid.world(tile),
      { left, top } = layout.project(tile);
    expect(grid.fromWorld(x, z)).toBe(tile);
    expect(layout.pick(left, top)).toBe(tile);
  }
  const center = grid.tiles[31];
  expect(grid.neighbors(center)).toHaveLength(6);
  for (const neighbor of grid.neighbors(center)) expect(distance(center, neighbor)).toBe(1);
  expect(grid.fromWorld(100, 100)).toBeUndefined();
});

it("matches A* to bounded movement costs and rejects illegal actions without spending AP", () => {
  const game = new CombatManager(seededRandom(1337)),
    fighter = game.active;
  for (const [tile, cost] of game.reachable()) {
    const path = game.paths.path(fighter.tile, tile);
    expect(path).toHaveLength(cost);
    expect(path?.every(walkable)).toBe(true);
    expect(cost).toBeLessThanOrEqual(6);
  }
  for (const tile of [game.units[1].tile, game.grid.tiles[8 * game.grid.columns + 7]]) {
    expect(game.execute({ type: "move", tile })).toBeNull();
    expect(game.execute({ type: "attack", tile })).toBeNull();
  }
  expect(fighter.ap).toBe(3);
});

it("validates a three-AP route before moving and keeps the blue range to one AP", () => {
  const game = new CombatManager(seededRandom(1337));
  const actor = game.active;
  const start = actor.tile;
  const tile = game.grid.tiles[game.grid.tiles.length - 1];
  expect(game.reachable(1).has(tile)).toBe(false);
  actor.ap = 2;
  expect(game.tileActions(tile)).toEqual([]);
  expect(game.execute({ type: "move", tile })).toBeNull();
  expect(actor.tile).toBe(start);
  expect(actor.ap).toBe(2);
  actor.ap = 3;
  const move = game.tileActions(tile).find((option) => option.type === "move");
  expect(move?.cost).toBe(3);
  expect(move?.commands).toEqual([{ type: "move", tile }]);
  expect(game.execute({ type: "move", tile })).toMatchObject({ type: "move", path: move?.path });
  expect(actor.tile).toBe(tile);
  expect(actor.ap).toBe(0);
  expect(game.active).not.toBe(actor);
});

it("applies degree thresholds, natural shifts, minimum and doubled damage", () => {
  const game = new CombatManager(() => 0);
  const [hero, imp] = game.units;
  expect(modifier(9)).toBe(-1);
  const attack = (roll: number, ac: number) =>
    calculateAttack(
      { ...hero, damageBonus: -10 },
      { ...imp, ac },
      game.config,
      () => (roll - 0.5) / 20,
    );
  expect(attack(10, 26).degree).toBe("Critical failure");
  expect(attack(10, 17).degree).toBe("Failure");
  expect(attack(10, 16)).toMatchObject({ degree: "Success", damage: 1 });
  expect(attack(10, 6)).toMatchObject({ degree: "Critical success", damage: 2 });
  expect(attack(20, 27).degree).toBe("Success");
  expect(attack(1, 7).degree).toBe("Failure");
});

it("alternates attacks, exhausts AP and resets penalties next turn", () => {
  const game = new CombatManager(seededRandom(4480));
  const [hero, imp] = game.units;
  imp.hp = 100;
  imp.tile.occupant = null;
  imp.tile = game.grid.neighbors(hero.tile)[0];
  imp.tile.occupant = imp.id;
  for (const penalty of [0, 5, 10]) {
    expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
      alternate: penalty === 5,
    });
    expect(game.log.some((line) => line.includes(`− ${penalty} =`))).toBe(true);
  }
  expect(game.active).toBe(imp);
  for (const _ of game.units.slice(1)) game.execute({ type: "end" });
  expect(game.active).toMatchObject({ id: 0, attacks: 0, ap: 3 });
});

it.each([
  [1337, "Defeat"],
  [4480, "Victory"],
] as const)("resolves seed %i through %s and releases defeated tiles", (seed, result) => {
  const game = new CombatManager(seededRandom(seed), skirmishRules());
  expect(game.units.map((u) => u.maxHP)).toEqual([13, 11, 20, 7, 12, 10]);
  const initial = game.units.map(({ attackBonus, ac, speed, damageBonus, attributes }) => ({
    attributes,
    attackBonus,
    ac,
    speed,
    damageBonus,
  }));
  expect(game.nextWave()).toBeNull();
  for (const id of [79, 92])
    expect(game.execute({ type: "move", tile: game.grid.tiles[id] })).toBeTruthy();
  for (let n = 0; n < game.units.length * game.config.actions * 8 && !game.result; n++) {
    const type = game.active.classId === "wizard" ? "fireBolt" : "attack";
    const target = game.targets(type)[0];
    expect(
      game.execute(
        !game.active.player
          ? enemyAction(game)
          : target && result === "Victory"
            ? { type, tile: target.tile }
            : { type: "end" },
      ),
    ).toBeTruthy();
  }
  expect(game.result).toBe(result);
  const next = game.nextWave();
  if (result === "Defeat") {
    expect(next).toBeNull();
    expect(game.units.every((u) => u.level === 1)).toBe(true);
  } else {
    expect(next).toBeTruthy();
    if (!next) throw Error("Second wave unavailable");
    expect(game.units.map((u) => u.level)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(game.units.map((u) => u.maxHP)).toEqual([13, 11, 20, 7, 12, 10]);
    expect(game.execute({ type: "end" })).toBeNull();
    expect(game.log.filter((line) => line.includes("reached level"))).toHaveLength(0);
    expect(next.wave).toBe(2);
    expect(next.turns.round).toBe(1);
    expect(next.log.slice(0, game.log.length)).toEqual(game.log);
    for (const unit of next.units) {
      const base = initial[unit.id];
      expect(unit).toMatchObject(base);
      expect(unit.attributes).not.toBe(game.units[unit.id].attributes);
      expect(unit.level).toBe(1);
      if (unit.player) expect(unit.maxHP).toBe(game.units[unit.id].maxHP);
      expect(unit.tile.occupant).toBe(unit.id);
      expect(unit.tile.blocked).toBe(false);
      expect(unit.hp).toBe(unit.player ? game.units[unit.id].hp : unit.maxHP);
      expect(unit.ap).toBe(unit === next.active ? 3 : 0);
      expect(unit.attacks).toBe(0);
    }
    for (let n = 0; n < 100 && !next.result; n++) {
      const type = next.active.classId === "wizard" ? "fireBolt" : "attack";
      const target = next.targets(type)[0];
      next.execute(
        !next.active.player
          ? enemyAction(next)
          : target
            ? { type, tile: target.tile }
            : { type: "end" },
      );
    }
    expect(next.result).toBe("Victory");
    expect(next.units.map((u) => u.level)).toEqual([2, 1, 1, 2, 2, 2]);
    expect(next.log.filter((line) => line.includes("reached level 2"))).toHaveLength(4);
    expect(next.units.filter((u) => u.player).map((u) => u.maxHP)).toEqual([22, 12, 20, 17]);
    for (const unit of next.units.filter((u) => u.player)) {
      const base = initial[unit.id];
      expect(unit.hp).toBe(unit.maxHP);
      expect(unit.mp).toBe(unit.maxMP);
      const bonus = !unit.castingAttribute ? 1 : 0;
      expect(unit).toMatchObject({
        speed: base.speed,
        attackBonus: base.attackBonus + bonus,
        damageBonus: base.damageBonus + bonus,
        ac: base.ac + (unit.primary === "dexterity" ? bonus : 0),
      });

      expect(unit.attributes[unit.primary]).toBe(base.attributes[unit.primary] + 2);
    }
    expect(next.nextWave()).toBeNull();
  }
  // Rest can restore HP to a fallen ally without returning them to the finished battle.
  const fallen = game.units.filter((u) => game.messages.includes(`${u.name} defeated.`));
  expect(game.turns.order).toEqual(
    expect.arrayContaining(game.units.filter((u) => !fallen.includes(u))),
  );
  for (const unit of fallen) {
    expect(game.turns.order).not.toContain(unit);
    expect(unit.tile.occupant).not.toBe(unit.id);
  }
  expect(game.execute({ type: "end" })).toBeNull();
});

it("lets the Wizard attack at range without targeting allies or distant enemies", () => {
  const game = new CombatManager(seededRandom(4480));
  const [fighter, imp, brute, wizard] = game.units;
  game.execute({ type: "end" });
  game.execute({ type: "end" });
  expect(game.active).toBe(wizard);
  expect(wizard).toMatchObject({ mainHand: "Quarterstaff", spellAttackBonus: 6, ap: 3 });
  expect(game.switchPreview(wizard.id, 2)).toBeNull();
  expect(game.targets()).toEqual([]);
  expect(game.targets("fireBolt")).toEqual([imp]);
  for (const unit of [brute, fighter])
    expect(game.execute({ type: "fireBolt", tile: unit.tile })).toBeNull();
  expect(game.execute({ type: "fireBolt", tile: imp.tile })).toMatchObject({
    actor: wizard.id,
    target: imp.id,
    spellId: "fireBolt",
  });
  expect(wizard.ap).toBe(1);
});

it("uses Dexterity and rejects Ranger shots beyond eight hexes", () => {
  const game = new CombatManager(() => 0);
  const [fighter, imp, brute, , ranger] = game.units;
  expect(game.active).toBe(ranger);
  expect(ranger).toMatchObject({ attackBonus: 8, damageBonus: 4, range: 8, ap: 3, ac: 15 });
  expect(game.targets()).toContain(brute);
  expect(game.execute({ type: "attack", tile: fighter.tile })).toBeNull();
  imp.tile.occupant = null;
  imp.tile = game.grid.tiles[game.grid.tiles.length - 1];
  imp.tile.occupant = imp.id;
  expect(game.execute({ type: "attack", tile: imp.tile })).toBeNull();
  expect(game.execute({ type: "attack", tile: brute.tile })).toMatchObject({
    actor: ranger.id,
    target: brute.id,
  });
  expect(ranger.ap).toBe(2);
});

it("uses Wisdom for Divine Bolt and alternates casts across movement", () => {
  const game = new CombatManager(seededRandom(15), skirmishRules());
  const [, imp, brute, , , cleric] = game.units;
  expect(game.active).toBe(cleric);
  expect(cleric).toMatchObject({
    range: 1,
    attackBonus: 4,
    damageBonus: 2,
    weaponDie: 6,
    spellAttackBonus: 5,
    knownSpellIds: [
      "divine",
      "heal",
      "cure",
      "sacredFlame",
      "resistance",
      "guidingBolt",
      "bless",
      "shieldOfFaith",
      "inflictWounds",
    ],
  });
  cleric.mp = 0;
  expect(game.targets()).toEqual([]);
  expect(game.targets("divine")).toEqual([imp]);
  expect(game.preview(imp, "divine").stats).toMatchObject({ attackBonus: 5, min: 2, max: 12 });
  expect(game.execute({ type: "divine", tile: brute.tile })).toBeNull();
  expect(game.execute({ type: "divine", tile: imp.tile })).toMatchObject({
    alternate: false,
    spellId: "divine",
    damage: 8,
  });
  expect(cleric).toMatchObject({ ap: 1, mp: 0, attacks: 1 });
  expect(game.execute({ type: "move", tile: game.grid.tiles[78] })).toBeTruthy();
  expect(cleric.ap).toBe(0);
  for (let i = 0; i < game.units.length && game.active !== cleric; i++)
    game.execute({ type: "end" });
  expect(game.execute({ type: "divine", tile: brute.tile })).toMatchObject({ alternate: true });
  expect(cleric.ap).toBe(1);
});

it("caps attribute growth and keeps a new run independent of upgraded heroes", () => {
  const game = new CombatManager(seededRandom(4480));
  const ranger = game.units[4];
  const capped = statsAtLevel(ranger.id, 10, game.config);
  expect(capped.attributes.dexterity).toBe(20);
  expect(capped.attributes.constitution).toBe(20);
  expect(capped.gain).toBeNull();
  expect(ranger.attributes.dexterity).toBe(18);
  expect(ranger.attributes).not.toBe(game.config.classes.ranger.attributes);
  const next = new CombatManager(
    seededRandom(4480),
    game.config,
    2,
    game.units.map((u) => ({ ...u, level: 2 })),
  );
  expect(next.units[4].initiative).toBe(ranger.initiative + 1);
  expect(next.units[4].ac).toBe(ranger.ac + 1);
  expect(next.units[1].level).toBe(1);
});

it("reserves every move and the attack before offering an approach", () => {
  const game = new CombatManager(seededRandom(4480), skirmishRules());
  const fighter = game.active;
  const imp = game.units[1];
  const [plan] = game.tileActions(imp.tile);
  expect(plan.cost).toBe(3);
  expect(plan.commands.map((c) => c.type)).toEqual(["move", "move", "attack"]);
  expect(fighter.ap).toBe(3);
  expect(game.tileActions(fighter.tile).map((a) => a.type)).toEqual(["raiseShield"]);
  expect(game.tileActions(game.grid.tiles.find((t) => t.blocked) as typeof fighter.tile)).toEqual(
    [],
  );
  fighter.ap = 2;
  expect(game.tileActions(imp.tile)).toEqual([]);
  fighter.ap = 3;
  for (const command of plan.commands) expect(game.execute(command)).toBeTruthy();
  expect(fighter.ap).toBe(0);
  expect(fighter.attacks).toBe(1);
  expect(distance(fighter.tile, imp.tile)).toBe(1);
  expect(game.active).toBe(imp);
});

it("offers a precise landing and attack only with enough AP", () => {
  const game = new CombatManager(seededRandom(4480));
  const fighter = game.active;
  const imp = game.units[1];
  const [first, landing] = game.tileActions(imp.tile)[0].commands;
  if (landing.type !== "move") throw Error("Expected two moves");
  game.execute(first);
  expect(game.tileActions(landing.tile).map((a) => [a.type, a.cost])).toEqual([
    ["move", 1],
    ["approach", 2],
  ]);
  fighter.ap = 1;
  expect(game.tileActions(landing.tile).map((a) => a.type)).toEqual(["move"]);
  expect(game.tileActions(imp.tile)).toEqual([]);
  fighter.ap = 2;
  game.execute(landing);
  expect(game.tileActions(imp.tile)).toMatchObject([{ type: "attack", cost: 1, path: [] }]);
});

it("Raise Shield turns an exact hit into a miss until the defender's next turn", () => {
  const game = new CombatManager(seededRandom(4480));
  const fighter = game.active;
  const imp = game.units[1];
  const roll = () => (fighter.ac - imp.attackBonus - 1) / 20;
  const strike = () => calculateAttack(imp, fighter, game.config, roll).degree;
  expect(strike()).toBe("Success");
  fighter.attacks = 1;
  expect(game.execute({ type: "raiseShield" })).toEqual({ type: "raiseShield" });
  expect(game.execute({ type: "raiseShield" })).toBeNull();
  expect(fighter).toMatchObject({ ap: 2, attacks: 1, raisedShieldBonus: 2 });
  expect(game.tileActions(fighter.tile)).toEqual([]);
  for (let i = 0; i < game.units.length; i++) {
    expect(strike()).toBe("Failure");
    game.execute({ type: "end" });
  }
  expect(game.active).toBe(fighter);
  expect(strike()).toBe("Success");
  expect(game.canRaiseShield).toBe(true);
});

it("requires the full defense cost and advances on the last AP", () => {
  const game = new CombatManager(seededRandom(4480));
  const actor = game.active;
  actor.ap = 0;
  expect(game.execute({ type: "raiseShield" })).toBeNull();
  actor.ap = 1;
  game.execute({ type: "raiseShield" });
  expect(actor).toMatchObject({ ap: 0, raisedShieldBonus: 2 });
  expect(game.active).not.toBe(actor);
});

it("equips the Cleric and uses Strength for mace strikes", () => {
  const random = vi.fn(seededRandom(15));
  const game = new CombatManager(random, skirmishRules());
  const cleric = game.active;
  expect(cleric).toMatchObject({
    attributes: {
      strength: 14,
      dexterity: 10,
      constitution: 14,
      intelligence: 10,
      wisdom: 16,
      charisma: 12,
    },
    hp: 10,
    mp: 9,
    ac: 16,
    spellSaveDC: 13,
    attackBonus: 4,
    channelDivinityCharges: 1,
  });
  const imp = game.units[1];
  expect(game.execute({ type: "attack", tile: imp.tile })).toBeNull();
  imp.tile.occupant = null;
  const adjacent = game.grid.neighbors(cleric.tile).find((t) => !t.blocked && t.occupant === null);
  if (!adjacent) throw Error("No adjacent tile");
  imp.tile = adjacent;
  imp.tile.occupant = imp.id;
  random.mockReturnValue(0.5);
  expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
    damage: 6,
    spellId: undefined,
  });
  expect(cleric).toMatchObject({ ap: 2, attacks: 1, mp: 9 });
});

it("rolls 2d4+2 only on confirmed drinks and preserves a spent charge across wave entry", () => {
  const random = vi.fn(seededRandom(4480));
  const game = new CombatManager(random);
  random.mockClear().mockReturnValue(0.5);
  const fighter = game.active;
  const drink = { type: "potion" } as const;
  expect(game.execute(drink)).toBeNull();
  fighter.hp -= 12;
  expect(game.potionHealingLimit).toBe(10);
  fighter.ap = 0;
  expect(game.execute(drink)).toBeNull();
  fighter.ap = 1;
  fighter.attacks = 1;
  expect(random).not.toHaveBeenCalled();
  expect(game.execute(drink)).toEqual(drink);
  expect(random).toHaveBeenCalledTimes(2);
  random.mockReturnValue(0);
  expect(fighter).toMatchObject({ hp: fighter.maxHP - 4, potionCharges: 0, ap: 0, attacks: 1 });
  const imp = game.active;
  imp.hp = 1;
  expect(enemyAction(game)).toEqual(drink);
  game.execute(drink);
  expect(imp.hp).toBe(5);
  for (let i = 1; i < game.units.length; i++) game.execute({ type: "end" });
  expect(game.active).toBe(fighter);
  expect(game.execute(drink)).toBeNull();
  game.result = "Victory";
  expect(game.nextWave()?.units[0].potionCharges).toBe(0);
});

it("caps potion healing at missing HP", () => {
  const game = new CombatManager(seededRandom(4480));
  game.active.hp--;
  expect(game.potionHealingLimit).toBe(1);
  game.execute({ type: "potion" });
  expect(game.active.hp).toBe(game.active.maxHP);
});

it.each([0, 0.5, 0.99])(
  "resolves Power Attack with one attack roll and two penalty steps (%s)",
  (value) => {
    const seed = seededRandom(4480);
    const rng = vi.fn(seed);
    const game = new CombatManager(rng);
    const [hero, imp] = game.units;
    expect(game.execute({ type: "power", tile: imp.tile })).toBeNull();
    imp.hp = 100;
    imp.tile.occupant = null;
    imp.tile = game.grid.neighbors(hero.tile)[0];
    imp.tile.occupant = imp.id;
    rng.mockClear().mockReturnValue(value);
    const hit = value !== 0;
    const damage = hit
      ? (2 * (value === 0.5 ? 5 : 8) + hero.damageBonus) * (value === 0.99 ? 2 : 1)
      : 0;
    expect(game.execute({ type: "power", tile: imp.tile })).toMatchObject({
      type: "attack",
      damage,
    });
    expect(rng).toHaveBeenCalledTimes(hit ? 3 : 1);
    expect(hero).toMatchObject({ ap: 1, attacks: 2 });
    expect(game.execute({ type: "power", tile: imp.tile })).toBeNull();
    game.execute({ type: "attack", tile: imp.tile });
    expect(game.log.join(" ")).toContain("− 10 =");
  },
);

it("plans Power Attack from an enemy or a chosen landing and reserves the full cost", () => {
  const game = new CombatManager(seededRandom(10), skirmishRules());
  while (!game.active.player) game.execute(enemyAction(game));
  const fighter = game.active;
  const brute = game.units[2];
  const landing = game.approach(brute, 1)?.at(-1);
  if (!landing) throw Error("Missing approach");
  for (const tile of [brute.tile, landing]) {
    const option = game.tileActions(tile).find((a) => a.type === "approach-power");
    expect(option?.cost).toBe(3);
    expect(option?.commands.map((c) => c.type)).toEqual(["move", "power"]);
    expect(option?.target).toBe(brute);
    if (tile === landing) expect(option?.path.at(-1)).toBe(tile);
    fighter.ap = 2;
    expect(game.tileActions(tile).some((a) => a.type === "approach-power")).toBe(false);
    expect(game.tileActions(tile).some((a) => a.type === "approach")).toBe(true);
    fighter.ap = 3;
  }
  const plan = game.tileActions(brute.tile).find((a) => a.type === "approach-power");
  if (!plan) throw Error("Missing approach");
  for (const command of plan.commands) expect(game.execute(command)).toBeTruthy();
  expect(fighter).toMatchObject({ ap: 0, attacks: 2 });
  expect(distance(fighter.tile, brute.tile)).toBe(1);
});

it("Aimed Shot turns a near miss into a hit without changing longbow damage or later accuracy", () => {
  const random = vi.fn(seededRandom(2));
  const game = new CombatManager(random);
  const ranger = game.active;
  const brute = game.units[2];
  const tile = brute.tile;
  random.mockReturnValue(0.05);
  expect(calculateAttack(ranger, brute, game.config, random).degree).toBe("Failure");
  expect(game.execute({ type: "aimed", tile })).toMatchObject({
    type: "attack",
    damage: 1 + ranger.damageBonus,
  });
  expect(ranger).toMatchObject({ ap: 1, attacks: 1 });
  expect(game.execute({ type: "aimed", tile })).toBeNull();
  expect(game.tileActions(tile).map((a) => a.type)).toEqual(["attack"]);
  expect(calculateAttack(ranger, brute, game.config, random)).toMatchObject({
    penalty: 5,
    aimBonus: 0,
  });
});

it("reserves movement before Aimed Shot and rejects non-Rangers", () => {
  const game = new CombatManager(seededRandom(2));
  const target = game.units[1];
  game.active.range = 4;
  expect(game.execute({ type: "aimed", tile: target.tile })).toBeNull();
  const plan = game.tileActions(target.tile).find((a) => a.type === "approach-aimed");
  expect(plan?.cost).toBe(3);
  expect(plan?.commands.map((c) => c.type)).toEqual(["move", "aimed"]);
  game.active.ap = 2;
  expect(game.tileActions(target.tile).some((a) => a.type === "approach-aimed")).toBe(false);
  const other = new CombatManager(seededRandom(4480));
  expect(other.tileActions(other.units[1].tile).some((a) => a.type.includes("aimed"))).toBe(false);
});

it("uses configured class templates and keeps runtime attributes and grants independent", () => {
  const config = skirmishRules();
  const template = config.classes.cleric;
  template.baseHP = 12;
  template.hpPerLevel = 7;
  template.channelDivinityCharges = 2;
  template.castingAttribute = "charisma";
  const game = new CombatManager(seededRandom(15), config);
  const cleric = game.active;
  expect(cleric).toMatchObject({
    classId: "cleric",
    hp: 14,
    channelDivinityCharges: 2,
    spellAttackBonus: 3,
    mp: 7,
  });
  expect(statsAtLevel(cleric.id, 2, config).maxHP).toBe(23);
  cleric.attributes.wisdom = 8;
  cleric.spellIds.pop();
  cleric.featIds.push("power");
  expect(template.attributes.wisdom).toBe(16);
  expect(template.spellIds).toContain("cure");
  expect(template.featIds).toEqual([]);
});

it("advances proficiency independently of bolt dice for staff attacks and both casters", () => {
  const game = new CombatManager(seededRandom(1), skirmishRules());
  const [fighter, imp, , wizard, ranger, cleric] = game.units;
  for (let level = 1; level <= 20; level++) {
    const proficiencyBonus = 2 + Math.floor((level - 1) / 4);
    const dice = level >= 17 ? 5 : level >= 11 ? 4 : level >= 5 ? 3 : 2;
    for (const hero of [fighter, ranger, wizard, cleric]) {
      const profile = statsAtLevel(hero.id, level, game.config);
      expect(profile.proficiencyBonus).toBe(proficiencyBonus);
      expect(profile.proficiencyGain).toEqual(
        [5, 9, 13, 17].includes(level)
          ? { before: proficiencyBonus - 1, after: proficiencyBonus }
          : null,
      );
      if (hero === fighter || hero === ranger) {
        expect(profile.attackBonus).toBe(
          proficiencyBonus +
            modifier(profile.attributes[profile.primary]) +
            (hero === ranger ? 2 : 0),
        );
        continue;
      }
      Object.assign(hero, profile);
      const spellBonus = proficiencyBonus + modifier(profile.attributes[profile.primary]);
      expect(hero).toMatchObject({ spellAttackBonus: spellBonus, spellSaveDC: 8 + spellBonus });
      const ability = hero === wizard ? "fireBolt" : "divine";
      const cast = calculateAttack(hero, imp, game.config, () => 0.999, ability);
      expect(cast.dice).toHaveLength(dice);
      expect(cast.damage).toBe(12 * dice);
    }
    expect(wizard).toMatchObject({ attackBonus: proficiencyBonus - 1, weaponDice: 1 });
    expect(game.preview(imp, "fireBolt").stats).toMatchObject({ min: dice, max: 6 * dice });
  }
});

it("applies level 5 proficiency on victory and carries it through switching and wave entry", () => {
  const config = skirmishRules();
  config.wavesPerLevel = 1;
  config.waves[1] = formation(["imp", 1, 5]);
  const previous = new CombatManager(() => 0.999, config).units;
  for (const hero of previous.filter((unit) => unit.player)) hero.level = 4;
  const game = new CombatManager(() => 0.999, config, 1, previous);
  for (let i = 0; i < game.units.length && game.active.id !== 0; i++) game.execute({ type: "end" });
  const [fighter, imp, wizard] = game.units;
  const { attackBonus, damageBonus, ac } = fighter;
  expect(wizard.spellSaveDC).toBe(15);
  game.execute({ type: "attack", tile: imp.tile });
  expect(game.result).toBe("Victory");
  expect(fighter).toMatchObject({
    level: 5,
    proficiencyBonus: 3,
    attackBonus: attackBonus + 1,
    damageBonus,
    ac,
  });
  expect(wizard.spellSaveDC).toBe(16);
  expect(game.log.filter((line) => line.includes("Proficiency +2 → +3"))).toHaveLength(4);
  expect(game.prepareSet(0, 2)).toBe(true);
  expect(game.nextWave()?.units[0]).toMatchObject({
    activeSet: 2,
    level: 5,
    proficiencyBonus: 3,
    attackBonus: attackBonus + 1,
  });
});

it("adds level proficiency once to trained saves only", () => {
  const config = skirmishRules();
  for (const level of [1, 5, 9, 13, 17, 20]) {
    for (const [id, trained] of [
      [0, ["strength", "constitution"]],
      [1, []],
      [3, ["intelligence", "wisdom"]],
      [4, ["strength", "dexterity"]],
      [5, ["wisdom", "charisma"]],
    ] as const) {
      const unit = statsAtLevel(id, level, config);
      expect(unit.saveProficiencies).toEqual(trained);
      for (const key of Object.keys(unit.attributes) as Array<keyof typeof unit.attributes>) {
        expect(savingThrowBonus(unit, key)).toBe(
          modifier(unit.attributes[key]) +
            (trained.some((stat) => stat === key) ? unit.proficiencyBonus : 0),
        );
      }
    }
  }
});

it("applies spellcasting training to spell attacks and DCs independently of other proficiencies", () => {
  const config = skirmishRules();
  for (const id of [0, 4]) {
    expect(statsAtLevel(id, 1, config)).toMatchObject({
      spellcastingProficient: false,
      spellAttackBonus: undefined,
      spellSaveDC: undefined,
    });
  }
  for (const [id, classId] of [
    [3, "wizard"],
    [5, "cleric"],
  ] as const) {
    const trained = statsAtLevel(id, 9, config);
    expect(trained.spellcastingProficient).toBe(true);
    config.classes[classId].spellcastingProficient = false;
    const untrained = statsAtLevel(id, 9, config);
    expect(untrained).toMatchObject({
      spellAttackBonus: 5,
      spellSaveDC: 13,
      attackBonus: trained.attackBonus,
      maxMP: trained.maxMP,
      spellIds: trained.spellIds,
      saveProficiencies: trained.saveProficiencies,
    });
    expect(trained).toMatchObject({ spellAttackBonus: 9, spellSaveDC: 17 });
  }
});

it("keeps the casting modifier for healing and excludes proficiency from spell damage", () => {
  const config = skirmishRules();
  config.classes.cleric.spellcastingProficient = false;
  const game = new CombatManager(seededRandom(15), config);
  const fighter = game.units[0];
  fighter.hp = 1;
  expect(game.healingPreview("heal", fighter).bonus).toBe(3);
  expect(game.preview(game.units[1], "divine").stats).toMatchObject({
    attackBonus: 3,
    damageBonus: 0,
  });
});

it("fits the expanded battlefield and connects each open flank to the party", () => {
  const game = new CombatManager(seededRandom(4480));
  const { grid } = game;
  expect(grid).toMatchObject({ columns: 20, rows: 20 });
  expect(grid.tiles).toHaveLength(400);
  const layout = boardLayout(grid);
  for (const tile of grid.tiles) {
    const { left, top } = layout.project(tile);
    expect(layout.pick(left, top)).toBe(tile);
    expect(left > 0 && left < 1 && top > 0 && top < 1).toBe(true);
  }
  const last = grid.tiles.length - 1;
  for (const corner of [0, grid.columns - 1, last - grid.columns + 1, last]) {
    const tile = grid.tiles[corner];
    expect(game.paths.path(game.active.tile, tile)?.at(-1)).toBe(tile);
  }
});

it.each(["wall", "ladder"] as const)("resolves a %s in either direction", (kind) => {
  const config = skirmishRules();
  config.relief.levels.push([[3, 5], 1]);
  config.relief.edges.push([[3, 5], [2, 5], kind]);
  const game = new CombatManager(seededRandom(1337), config);
  const actor = game.active,
    start = actor.tile;
  const high = game.grid.cell(3, 5);
  if (!high) throw Error("Missing terrace");
  const layout = boardLayout(game.grid);
  const spot = layout.project(high);
  expect(layout.pick(spot.left, spot.top)).toBe(high);
  expect(game.paths.path(high, start, 0, (t) => t === start)).toBeNull(); // occupied
  actor.ap = 1;
  expect(game.reachable().has(high)).toBe(false);
  expect(game.execute({ type: "move", tile: high })).toBeNull();
  expect(actor.ap).toBe(1);
  actor.ap = 3;
  const cost = kind === "ladder" ? 2 : 1;
  if (kind === "wall") {
    expect(game.paths.path(start, high)).toBeNull();
    expect(game.execute({ type: "move", tile: high })).toBeNull();
    expect(actor.ap).toBe(3);
    return;
  }
  expect(game.tileActions(high)).toContainEqual(expect.objectContaining({ type: "move", cost }));
  expect(game.execute({ type: "move", tile: high })).toBeTruthy();
  expect(actor.ap).toBe(3 - cost);
  expect(actor.tile).toBe(high);
  actor.ap = 3;
  expect(game.execute({ type: "move", tile: start })).toBeTruthy();
  expect(actor.ap).toBe(3 - cost);
});

it("charges one ladder AP for a two-level cliff in either direction", () => {
  const config = skirmishRules();
  config.relief.levels.push([[3, 5], 2]);
  config.relief.edges.push([[2, 5], [3, 5], "ladder"]);
  const game = new CombatManager(seededRandom(1337), config);
  const start = game.active.tile,
    summit = game.grid.cell(3, 5);
  if (!summit) throw Error("Missing summit");
  expect(game.grid.height(summit)).toBeCloseTo(2 * Math.sqrt(3) * game.grid.radius);
  for (const tile of [summit, start]) {
    game.active.ap = 3;
    expect(game.reachable(1).has(tile)).toBe(false);
    expect(game.movePath(tile)).toEqual([tile]);
    expect(game.tileActions(tile)).toContainEqual(
      expect.objectContaining({ type: "move", cost: 2 }),
    );
    expect(game.execute({ type: "move", tile })).toBeTruthy();
    expect(game.active.ap).toBe(1);
    expect(game.active.tile).toBe(tile);
  }
});

it("budgets each ladder and prefers a cheaper ramp detour", () => {
  const config = skirmishRules();
  config.relief.levels.push([[3, 5], 1], [[3, 6], 2]);
  config.relief.edges.push([[2, 5], [3, 5], "ladder"], [[3, 5], [3, 6], "ladder"]);
  const game = new CombatManager(seededRandom(1337), config);
  const actor = game.active;
  const destination = game.grid.cell(3, 6);
  if (!destination) throw Error("Missing upper landing");
  actor.ap = 2;
  expect(game.reachable().has(destination)).toBe(false);
  expect(game.execute({ type: "move", tile: destination })).toBeNull();
  actor.ap = 3;
  expect(game.tileActions(destination)).toContainEqual(
    expect.objectContaining({ type: "move", cost: 3 }),
  );
  expect(game.execute({ type: "move", tile: destination })).toBeTruthy();
  expect(actor.ap).toBe(0);
  config.relief.levels[1][1] = 1;
  config.relief.edges.pop();
  config.relief.stairs.push([
    [1, 6],
    [2, 6],
    [3, 6],
  ]);
  const detour = new CombatManager(seededRandom(1337), config);
  const landing = detour.grid.cell(3, 6);
  if (!landing) throw Error("Missing upper landing");
  expect(detour.tileActions(landing)).toContainEqual(
    expect.objectContaining({ type: "move", cost: 1 }),
  );
});

it("uses a full stair hex with exactly two reversible approaches", () => {
  const config = skirmishRules();
  config.blocked = [];
  config.relief.levels.push([[4, 5], 1]);
  config.relief.stairs.push([
    [2, 5],
    [3, 5],
    [4, 5],
  ]);
  const game = new CombatManager(seededRandom(1337), config);
  const start = game.active.tile;
  const step = game.grid.cell(3, 5),
    upper = game.grid.cell(4, 5);
  if (!step || !upper) throw Error("Missing stairs");
  expect(game.movePath(upper)).toEqual([step, upper]);
  expect(game.execute({ type: "move", tile: step })).toBeTruthy();
  expect(game.active.ap).toBe(2);
  expect(step.elevation).toBe(0);
  expect(new Set(game.paths.reachable(step, 1).keys())).toEqual(new Set([start, upper]));
  for (const side of game.grid.neighbors(step)) {
    if (side === upper || side === start) continue;
    expect(game.paths.path(step, side)?.length).not.toBe(1);
  }
  expect(game.execute({ type: "move", tile: upper })).toBeTruthy();
  expect(game.movePath(start)).toEqual([step, start]);
  for (const side of game.grid.neighbors(step)) {
    if (side === upper || side === start) continue;
    expect(game.paths.reachable(side, 1).has(step)).toBe(false);
  }
});

it.each([-1, 0.5])("rejects invalid elevation %s", (level) => {
  const config = skirmishRules();
  config.relief.levels.push([[0, 0], level]);
  expect(() => new CombatManager(seededRandom(1337), config)).toThrow(/Elevation/);
});
