import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { simulateCombat } from "../src/lib/hex/combat-runner";
import { formation } from "../src/lib/hex/encounters";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import { distance } from "../src/lib/hex/hex-grid";
import { canReact } from "../src/lib/hex/reactions";
import { applyEffect } from "../src/lib/hex/status-effects";
import { skirmishRules } from "./hex-fixture";

function encounter(roll = 0.8, last = false) {
  const config = skirmishRules();
  config.waves[1] = last ? formation(["imp", 1, 5]) : formation(["imp", 1, 5], ["brute", 10, 4]);
  const random = vi.fn(() => roll);
  const game = new CombatManager(random, config);
  const [fighter, imp] = game.units;
  while (game.active !== imp) game.execute({ type: "end" });
  random.mockClear();
  const attack = { type: "attack", tile: fighter.tile } as const;
  const leave = { type: "move", tile: game.grid.tiles[60] } as const;
  return { fighter, imp, game, random, attack, leave };
}

it("requires each learned reaction feat independently of equipment", () => {
  const { fighter } = encounter();
  expect(fighter.reactionFeatIds).toEqual(["reactiveStrike", "shieldBlock"]);
  fighter.reactionFeatIds = ["shieldBlock"];
  expect(canReact(fighter, "reactiveStrike")).toBe(false);
  expect(canReact(fighter, "shieldBlock")).toBe(true);
  fighter.reactionFeatIds = ["reactiveStrike"];
  expect(canReact(fighter, "reactiveStrike")).toBe(true);
  expect(canReact(fighter, "shieldBlock")).toBe(false);
});

it("holds damage until an answer and spends a single shared reaction without AP", () => {
  const { fighter, game, random, attack, leave } = encounter();
  const step = game.resolve(attack);
  expect(step.next().value).toMatchObject({ type: "reaction", id: "shieldBlock", damage: 7 });
  expect(fighter.hp).toBe(13);
  expect(game.execute(attack)).toBeNull();
  expect(random).toHaveBeenCalledTimes(2);
  expect(step.next(true).value).toMatchObject({ type: "attack", absorbed: true, damage: 0 });
  expect(fighter).toMatchObject({ hp: 13, ap: 0, reactionAvailable: false });
  const ask = vi.fn(() => true);
  game.execute(leave, ask);
  expect(ask).not.toHaveBeenCalled();
  while (game.active !== fighter) game.execute({ type: "end" });
  expect(fighter.reactionAvailable).toBe(true);
});

it("passing preserves the reaction, incoming damage and seeded roll stream", () => {
  const { fighter, game, random, attack, leave } = encounter();
  const pass = vi.fn(() => false);
  expect(game.execute(attack, pass)).toMatchObject({ damage: 7 });
  expect(fighter.hp).toBe(6);
  game.execute(leave, pass);
  expect(pass).toHaveBeenCalledTimes(2);
  expect(random).toHaveBeenCalledTimes(2);
  expect(fighter.reactionAvailable).toBe(true);
});

it("Reactive Strike ignores MAP, stops a defeated mover and starts the next turn once", () => {
  const { fighter, imp, game, leave } = encounter(0.45);
  fighter.attacks = 2;
  imp.hp = 1;
  const start = imp.tile;
  const next = game.turns.order[game.turns.order.indexOf(imp) + 1];
  const move = game.resolve(leave);
  expect(move.next().value).toMatchObject({ id: "reactiveStrike" });
  expect(imp.tile).toBe(start);
  expect(move.next(true).value).toMatchObject({ type: "attack", damage: 10, dead: true });
  expect(move.next(false).done).toBe(true);
  expect(start.occupant).toBeNull();
  expect(leave.tile.occupant).toBeNull();
  expect(game.active).toBe(next);
  expect(next.ap).toBe(3);
  expect(fighter).toMatchObject({ attacks: 2, ap: 0, reactionAvailable: false });
});

it("resolves a lethal reaction against the last foe as a victory and resets on rest", () => {
  const { game, leave, fighter } = encounter(0.99, true);
  game.execute(leave, () => true);
  expect(game.result).toBe("Victory");
  expect(game.recovery?.type).toBe("short");
  expect(fighter.reactionAvailable).toBe(true);
});

it("spends a missed strike and resumes the path without another movement charge", () => {
  const { game, leave, fighter, imp } = encounter(0);
  game.execute(leave, () => true);
  expect(imp.tile).toBe(leave.tile);
  expect(imp.ap).toBe(2);
  expect(imp.hp).toBe(imp.maxHP);
  expect(fighter.reactionAvailable).toBe(false);
});

it("checks active shield, physical damage and Shocking Grasp suppression", () => {
  const ask = vi.fn(() => true);
  const { game, fighter, attack, leave, imp } = encounter();
  if (!fighter.equipment) throw Error("Missing loadout");
  fighter.equipment.shield = undefined;
  game.execute(attack, ask);
  applyEffect(fighter, imp, "shockingGrasp", game.config);
  game.execute(leave, ask);
  expect(ask).not.toHaveBeenCalled();
  const other = encounter();
  other.imp.spellIds = ["fireBolt"];
  other.imp.spellAttackBonus = 8;
  expect(other.game.execute({ type: "fireBolt", tile: other.fighter.tile }, ask)).toMatchObject({
    type: "attack",
  });
  expect(ask).not.toHaveBeenCalled();
});

it("checks each step, including a path that starts and ends out of reach", () => {
  const { game, imp, fighter } = encounter(0);
  imp.tile.occupant = null;
  imp.tile = game.grid.tiles[48];
  imp.tile.occupant = imp.id;
  const destination = game.grid.tiles[52];
  for (const tile of game.grid.tiles.slice(51, 53)) {
    tile.blocked = false;
    tile.terrain = undefined;
  }
  const sequence = game.resolve({ type: "move", tile: destination });
  expect(sequence.next().value).toMatchObject({ type: "move" });
  expect(sequence.next(false).value).toMatchObject({ type: "reaction", id: "reactiveStrike" });
  expect(imp.tile.occupant).toBe(imp.id);
  expect(sequence.next(false).done).toBe(true);
  expect(imp.tile).toBe(destination);
  expect(fighter.reactionAvailable).toBe(true);
});

it("never offers a reaction for a preview, invalid move, or a move within reach", () => {
  const { game, imp, fighter, random } = encounter();
  const ask = vi.fn(() => true);
  game.reachable();
  expect(game.execute({ type: "move", tile: fighter.tile }, ask)).toBeNull();
  const tile = game.grid
    .neighbors(imp.tile)
    .find((t) => game.grid.neighbors(fighter.tile).includes(t) && !t.blocked);
  if (!tile) throw Error("Missing adjacent tile");
  expect(game.execute({ type: "move", tile }, ask)).toMatchObject({ type: "move" });
  expect(ask).not.toHaveBeenCalled();
  expect(random).not.toHaveBeenCalled();
});

it("an Imp leaves the Fighter for two swings against the Wizard, risking a reaction", () => {
  const { game, imp, fighter, random } = encounter(0);
  const wizard = game.units[3];
  wizard.tile.occupant = null;
  wizard.tile = game.grid.tiles[96];
  wizard.tile.occupant = wizard.id;
  const move = enemyAction(game);
  expect(move.type).toBe("move");
  expect(random).not.toHaveBeenCalled();
  const prompt = vi.fn(() => true);
  game.execute(move, prompt);
  expect(prompt).toHaveBeenCalledWith(
    expect.objectContaining({
      id: "reactiveStrike",
      reactor: fighter,
      opponent: imp,
      hit: 75,
      critical: 25,
    }),
  );
  expect(fighter.reactionAvailable).toBe(false);
  expect(imp.ap).toBe(2);
  expect(enemyAction(game)).toEqual({ type: "attack", tile: wizard.tile });
});

it("does not abandon a legal attack when movement would consume the last AP", () => {
  const { game, imp, attack } = encounter();
  imp.ap = 1;
  expect(enemyAction(game)).toEqual(attack);
});

it("weighs extra swings using only visible armor and the equipped shield", () => {
  const { game, imp, fighter, attack } = encounter();
  const wizard = game.units[3];
  wizard.tile.occupant = null;
  wizard.tile = game.grid.tiles[96];
  wizard.tile.occupant = wizard.id;
  imp.speed = 1;
  const gear = fighter.equipment;
  if (!gear) throw new Error("Expected fighter equipment");
  const { armor, shields } = game.config.equipment;
  gear.armor = armor.scaleMail;
  gear.shield = undefined;
  fighter.ac = 30;
  wizard.ac = 10;
  expect(enemyAction(game)).toEqual(attack);
  fighter.raisedShieldBonus = 2;
  applyEffect(fighter, fighter, "shieldOfFaith", game.config);
  expect(enemyAction(game)).toEqual(attack);
  gear.shield = shields.shield;
  expect(enemyAction(game).type).toBe("move");
  gear.shield = undefined;
  gear.armor = armor.chainMail;
  expect(enemyAction(game).type).toBe("move");
});

it.each([1, 2, 3, 4, 7, 8])(
  "uses the current INT score of %i to decide whether to leave reach",
  (score) => {
    const { game, imp, attack, random } = encounter();
    imp.attributes.intelligence = score;
    if (score < 8) {
      expect(enemyAction(game)).toEqual(attack);
      imp.featIds = ["power"];
      expect(enemyAction(game)).toEqual({ ...attack, type: "power" });
    } else {
      expect(enemyAction(game).type).toBe("move");
    }
    expect(random).not.toHaveBeenCalled();
  },
);

it.each([4, 7])("INT %i remembers only its last four attacks across turns", (score) => {
  const { game, imp, attack, fighter } = encounter(0);
  imp.attributes.intelligence = score;
  for (let i = 0; i < 3; i++) {
    expect(enemyAction(game)).toEqual(attack);
    game.execute(attack);
  }
  while (game.active !== imp) game.execute({ type: "end" });
  expect(enemyAction(game)).toEqual(attack);
  imp.range = 5;
  expect(enemyAction(game)).toMatchObject({ type: "attack" });
  expect(enemyAction(game)).not.toEqual(attack);
  imp.range = 1;
  game.execute(attack);
  expect(enemyAction(game).type).toBe("move");
  imp.speed = 0;
  expect(enemyAction(game)).toEqual(attack);
  imp.speed = 6;
  imp.attackBonus = 100;
  game.execute(attack);
  expect(imp.memory?.recent).toHaveLength(4);
  expect(imp.memory?.recent?.at(-1)).toMatchObject({ target: fighter.id, hit: true });
  expect(enemyAction(game)).toEqual(attack);
});

it("counts misses separately for each target and ignores memory at INT 3", () => {
  const { game, imp } = encounter();
  imp.range = 5;
  const [first, second] = game
    .targets()
    .sort((a, b) => distance(imp.tile, a.tile) - distance(imp.tile, b.tile));
  const attack = { type: "attack", tile: first.tile };
  imp.attributes.intelligence = 4;
  const miss = { target: first.id, hit: false, round: game.turns.round };
  const recent = [
    miss,
    miss,
    { target: second.id, hit: false, round: game.turns.round },
    { ...miss, hit: true },
  ];
  imp.memory = { focus: first.id, recent };
  expect(enemyAction(game)).toEqual(attack);
  recent[3] = miss;
  expect(enemyAction(game)).toEqual({ type: "attack", tile: second.tile });
  imp.attributes.intelligence = 3;
  expect(enemyAction(game)).toEqual(attack);
});

it("runs an enemy turn with a shield decision and stops at player input", () => {
  const { game, imp, fighter } = encounter();
  imp.ap = 1;
  const decide = vi.fn(() => true);
  const events = simulateCombat(game, [], decide);
  expect(decide).toHaveBeenCalledWith(expect.objectContaining({ id: "shieldBlock" }));
  expect(events[0]).toMatchObject({ type: "attack", absorbed: true });
  expect(fighter.hp).toBe(13);
  expect(game.active.player).toBe(true);
});

it("discards queued commands once control passes to another player", () => {
  const game = new CombatManager(() => 0.8, skirmishRules());
  simulateCombat(game);
  const actor = game.active;
  const commands = [{ type: "end" }, { type: "end" }] as const;
  const expected = new CombatManager(() => 0.8, skirmishRules());
  simulateCombat(expected);
  expect(simulateCombat(game, commands)).toEqual(simulateCombat(expected, [{ type: "end" }]));
  expect(game.active).not.toBe(actor);
  expect(game.active.id).toBe(expected.active.id);
});
