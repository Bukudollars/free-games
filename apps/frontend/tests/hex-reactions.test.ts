import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { formation } from "../src/lib/hex/encounters";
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
  expect(move.next(true).value).toMatchObject({ type: "attack", damage: 8, dead: true });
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
