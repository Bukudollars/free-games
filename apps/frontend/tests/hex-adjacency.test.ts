import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

function encounter(seed = 2) {
  const random = vi.fn(seededRandom(seed));
  const game = new CombatManager(random, skirmishRules());
  random.mockClear();
  const actor = game.active,
    imp = game.units[1],
    brute = game.units[2];
  function place(id: number, index: number) {
    const unit = game.units[id];
    unit.tile.occupant = null;
    unit.tile = game.grid.tiles[index];
    unit.tile.occupant = id;
  }
  place(actor.id, 0);
  place(imp.id, 12);
  place(brute.id, 4);
  return { game, actor, imp, brute, random, place };
}

it("applies one penalty for any number of threats and ignores allies, dead enemies and solid barriers", () => {
  const { game, actor, imp, brute, place, random } = encounter();
  const stats = () => game.preview(brute).stats;
  expect(stats()).toMatchObject({ adjacentPenalty: 2, modifier: 4 });
  place(brute.id, 1);
  expect(stats()?.modifier).toBe(4);
  place(brute.id, 4);
  place(0, 1);
  imp.tile.solidEdges = [actor.tile.id];
  expect(stats()?.modifier).toBe(6);
  imp.tile.solidEdges = [];
  actor.tile.solidEdges = [imp.tile.id];
  expect(stats()?.modifier).toBe(6);
  actor.tile.solidEdges = [];
  imp.hp = 0;
  expect(stats()?.modifier).toBe(6);
  imp.hp = 1;
  place(imp.id, 24);
  expect(stats()?.modifier).toBe(6);
  expect(random).not.toHaveBeenCalled();
});

it("uses the firing hex for move previews and checks again after movement", () => {
  const { game, actor, brute, random } = encounter();
  const landing = game.grid.tiles[2];
  const plan = game.tileActions(landing).find((a) => a.target === brute && a.ability === "attack");
  expect(plan?.cost).toBe(2);
  expect(game.preview(brute, "attack", landing).stats?.modifier).toBe(6);
  expect(game.preview(brute).stats?.modifier).toBe(4);
  expect(actor.ap).toBe(3);
  random.mockReturnValue(0.26); // 6 + 6 hits exactly after moving away.
  for (const action of plan?.commands ?? []) game.execute(action);
  expect(actor.tile).toBe(landing);
  expect(brute.hp).toBeLessThan(brute.maxHP);
  expect(game.log.at(-1)).toContain("= 12 vs AC 12");
  expect(game.preview(brute, "attack", game.grid.tiles[0]).stats?.modifier).toBe(-1);
});

it("combines Aimed Shot, multiple attacks and adjacency independently of cover", () => {
  const { game, actor, brute, random } = encounter();
  game.grid.tiles[2].terrain = game.config.terrain["4,4"];
  expect(game.preview(brute).stats).toMatchObject({ modifier: 4, ac: 14 });
  expect(game.preview(brute, "aimed").stats).toMatchObject({ aimBonus: 2, modifier: 6, ac: 12 });
  actor.attacks = 1;
  expect(game.preview(brute).stats?.modifier).toBe(-1);
  expect(game.preview(brute, "aimed").stats).toMatchObject({
    penalty: 5,
    adjacentPenalty: 2,
    modifier: 1,
    ac: 12,
  });
  game.grid.tiles[2].terrain = game.config.terrain["3,4"];
  expect(game.preview(brute, "aimed").stats?.ac).toBe(16);
  random.mockReturnValue(0.66); // 14 + 1 misses by one.
  game.execute({ type: "aimed", tile: brute.tile });
  expect(game.log.at(-1)).toContain("− 5 − 2 (adjacent hostile) = 15 vs AC 16");
  expect(actor).toMatchObject({ ap: 1, attacks: 2 });
  expect(random).toHaveBeenCalledTimes(1);
});

it("checks the chosen weapon or spell even after switching sets", () => {
  const { game, actor, brute, imp } = encounter(15);
  game.config.adjacentRangedPenalty = 3;
  expect(game.preview(imp).stats).toMatchObject({ adjacentPenalty: 0, modifier: 4 });
  expect(game.preview(brute, "divine").stats).toMatchObject({ adjacentPenalty: 3, modifier: 2 });
  game.execute({ type: "switch", set: 2 });
  expect(game.preview(brute).stats).toMatchObject({ modifier: -1, adjacentPenalty: 3 });
  expect(actor).toMatchObject({ mp: 9, ap: 2, attacks: 0, spellSaveDC: 13 });
});

it("penalizes Fire Bolt but preserves auto hits, damage, costs and save DC", () => {
  const { game, brute, actor } = encounter(1);
  expect(game.preview(brute, "fireBolt").stats).toMatchObject({ modifier: 4, min: 2, max: 12 });
  expect(game.preview(brute, "missile").stats).toMatchObject({ hit: 100, adjacentPenalty: 0 });
  expect(game.preview(brute).stats).toMatchObject({ modifier: 1, adjacentPenalty: 0 });
  game.execute(game.focusedMissiles(brute));
  expect(actor).toMatchObject({ mp: 7, ap: 1, attacks: 0, spellSaveDC: 14 });
});

it("combines a Wizard staff strike and Fire Bolt without changing equipment", () => {
  const { game, actor, imp, brute, random } = encounter(1);
  random.mockReturnValue(0.5);
  expect(game.preview(imp).stats).toMatchObject({
    weaponDie: 6,
    count: 1,
    attackBonus: 1,
    damageBonus: -1,
  });
  expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
    type: "attack",
    spellId: undefined,
  });
  expect(actor).toMatchObject({ ap: 2, attacks: 1 });
  expect(game.preview(brute, "fireBolt").stats).toMatchObject({
    count: 2,
    attackBonus: 6,
    penalty: 5,
    adjacentPenalty: 2,
  });
  expect(game.execute({ type: "fireBolt", tile: brute.tile })).toMatchObject({
    spellId: "fireBolt",
  });
  expect(actor).toMatchObject({
    mainHand: "Quarterstaff",
    activeSet: 1,
    ap: 0,
    mp: 10,
    attacks: 2,
  });
});

it("Flurry uses the shared attack count only for weapons against the Ranger's own prey", () => {
  const { game, actor, imp, brute, random } = encounter();
  game.execute({ type: "huntPrey", tile: brute.tile });
  expect(game.preview(brute).stats?.penalty).toBe(0);
  random.mockReturnValue(0);
  game.execute({ type: "attack", tile: imp.tile });
  expect(game.preview(imp).stats?.penalty).toBe(5);
  expect(game.preview(brute, "fireBolt").stats?.penalty).toBe(5);
  expect(game.preview(brute, "aimed").stats).toMatchObject({
    penalty: 3,
    aimBonus: 2,
    adjacentPenalty: 2,
    modifier: 3,
  });
  expect(actor.attacks).toBe(1);
  random.mockReturnValue(0.51);
  game.execute({ type: "attack", tile: brute.tile });
  expect(game.log.join(" ")).toContain("− 3 − 2 (adjacent hostile) = 12 vs AC 12");
  expect(brute.hp).toBeLessThan(brute.maxHP);
});

it("Flurry caps melee MAP at six and follows replacement prey without resetting attacks", () => {
  const { game, actor, imp, brute } = encounter();
  game.execute({ type: "switch", set: 2 });
  actor.attacks = 2;
  game.execute({ type: "huntPrey", tile: imp.tile });
  expect(game.preview(imp).stats).toMatchObject({ penalty: 6, adjacentPenalty: 0 });
  actor.attacks = 3;
  expect(game.preview(imp).stats?.penalty).toBe(6);
  actor.ap = 2;
  game.execute({ type: "huntPrey", tile: brute.tile });
  expect(actor.attacks).toBe(3);
  expect(actor.preyId).toBe(brute.id);
  expect(game.preview(imp).stats?.penalty).toBe(10);
  expect(game.preview(brute).stats?.penalty).toBe(6);
});
