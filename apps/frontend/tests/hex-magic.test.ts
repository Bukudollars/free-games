import { expect, it, vi } from "vitest";
import { seededRandom } from "../src/lib/arena-mode";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { skirmishRules } from "./hex-fixture";

function setup() {
  const random = vi.fn(seededRandom(1));
  const game = new CombatManager(random, skirmishRules());
  const [fighter, imp, brute, wizard, , cleric] = game.units;
  expect(game.active).toBe(wizard);
  random.mockClear().mockReturnValue(0);
  return { game, wizard, imp, brute, fighter, cleric, random };
}
it("casts Fire Bolt at zero mana, doubling both fire dice", () => {
  const { game, wizard, imp, random } = setup();
  wizard.mp = 0;
  random.mockReturnValueOnce(0.99);
  expect(game.execute({ type: "missile", tile: imp.tile })).toBeNull();
  expect(game.execute({ type: "fireBolt", tile: imp.tile })).toMatchObject({
    critical: true,
    damage: 4,
  });
  expect(wizard).toMatchObject({ mp: 0, ap: 1, attacks: 1, range: 1 });
  expect(game.execute({ type: "fireBolt", tile: imp.tile })).toBeNull();
  expect(random).toHaveBeenCalledTimes(3);
});
it("validates every missile target and pays once for three independent hits", () => {
  const { game, wizard, imp, brute, fighter, random } = setup();
  const cast = { type: "missile", tile: imp.tile } as const;
  expect(game.execute({ ...cast, split: fighter.tile })).toBeNull();
  expect(game.execute({ ...cast, split: brute.tile })).toBeNull();
  brute.tile.occupant = null;
  brute.tile = game.grid.tiles[91];
  brute.tile.occupant = brute.id;
  wizard.attacks = 1;
  expect(game.tileActions(imp.tile).some((a) => a.split === brute)).toBe(true);
  expect(random).not.toHaveBeenCalled();
  random.mockReturnValueOnce(0.99).mockReturnValueOnce(0.5);
  expect(game.execute({ ...cast, split: brute.tile })).toMatchObject({
    critical: false,
    damage: 9,
    secondary: { damage: 2 },
  });
  expect(random).toHaveBeenCalledTimes(3);
  expect(wizard).toMatchObject({ mp: 15, ap: 1, attacks: 1 });
  expect(game.execute(cast)).toBeNull();
  for (let i = 0; i < game.units.length; i++) game.execute({ type: "end" });
  expect(wizard.mp).toBe(15);
});
it("applies capped short-rest mana recovery at victory and never from an individual kill", () => {
  const { game, wizard, imp, brute, cleric, fighter } = setup();
  expect(fighter.maxMP).toBe(0);
  expect(cleric.maxMP).toBe(16);
  imp.hp = 1;
  game.execute({ type: "missile", tile: imp.tile });
  expect(wizard.mp).toBe(15);
  brute.tile.occupant = null;
  brute.tile = imp.tile;
  brute.tile.occupant = brute.id;
  brute.hp = 1;
  cleric.mp = 0;
  cleric.channelDivinityCharges = 0;
  for (let i = 0; i < game.turns.order.length; i++) game.execute({ type: "end" });
  game.execute({ type: "missile", tile: brute.tile });
  expect(game.result).toBe("Victory");
  expect(wizard).toMatchObject({ mp: 18, maxMP: 18 });
  expect(cleric).toMatchObject({ mp: 8, maxMP: 16, channelDivinityCharges: 1 });
  expect(game.nextWave()?.units[cleric.id].mp).toBe(8);
  expect(game.nextWave()?.units[wizard.id].mp).toBe(18);
});

it("rejects full cover and plans a legal move before casting", () => {
  const { game, wizard, imp, random } = setup();
  const wall = game.grid.tiles[88];
  wall.terrain = game.config.terrain["2,8"];
  wall.blocked = true;
  expect(game.preview(imp, "missile").stats).toBeNull();
  expect(game.execute({ type: "missile", tile: imp.tile })).toBeNull();
  const plan = game.tileActions(imp.tile).find((a) => a.type === "approach-missile");
  expect(plan?.cost).toBe(3);
  expect(random).not.toHaveBeenCalled();
  expect(wizard).toMatchObject({ ap: 3, mp: 18 });
  if (!plan) throw Error("Missing move to Magic Missile");
  for (const command of plan.commands) expect(game.execute(command)).toBeTruthy();
  expect(wizard).toMatchObject({ ap: 0, mp: 15, attacks: 0 });
});

function clericTurn() {
  const random = vi.fn(seededRandom(15));
  const game = new CombatManager(random, skirmishRules());
  const [fighter, imp, , , ranger, cleric] = game.units;
  expect(game.active).toBe(cleric);
  random.mockClear().mockReturnValue(0.5);
  return { game, random, fighter, imp, ranger, cleric };
}

it("reserves Power Attack and move-to-power for Fighters", () => {
  const { game, cleric, imp, random } = clericTurn();
  expect(game.tileActions(imp.tile).some((a) => a.ability === "power")).toBe(false);
  imp.tile.occupant = null;
  const tile = game.grid.neighbors(cleric.tile).find((t) => !t.blocked && t.occupant === null);
  if (!tile) throw Error("No melee position");
  imp.tile = tile;
  tile.occupant = imp.id;
  expect(game.targets()).toContain(imp);
  expect(game.targets("power")).toEqual([]);
  expect(game.execute({ type: "power", tile })).toBeNull();
  expect(cleric.ap).toBe(3);
  expect(random).not.toHaveBeenCalled();
  game.execute({ type: "end" });
  for (let i = 0; i < 5; i++) {
    if (game.active !== game.units[0])
      expect(
        game.execute({ type: "power", tile: game.active.player ? imp.tile : cleric.tile }),
      ).toBeNull();
    game.execute({ type: "end" });
  }
});

it("casts Healing Word on living allies and self with one roll, capped HP and unchanged attack penalty", () => {
  const { game, cleric, fighter, random } = clericTurn();
  fighter.hp = 1;
  cleric.hp--;
  cleric.attacks = 1;
  expect(game.tileActions(fighter.tile)[0]).toMatchObject({ type: "heal", cost: 1 });
  expect(game.healingPreview("heal", fighter)).toEqual({ min: 4, max: 7, bonus: 3 });
  expect(random).not.toHaveBeenCalled();
  expect(game.execute({ type: "heal", tile: fighter.tile })).toMatchObject({
    type: "heal",
    healing: 6,
    target: fighter.id,
  });
  expect(fighter.hp).toBe(7);
  expect(game.execute({ type: "heal", tile: cleric.tile })).toMatchObject({ healing: 1 });
  expect(cleric).toMatchObject({ hp: 10, mp: 10, ap: 1, attacks: 1, potionCharges: 1 });
  expect(random).toHaveBeenCalledTimes(2);
  expect(game.log.at(-1)).toContain("Healing Word → Cleric");
});

it("rejects invalid Healing Word targets and insufficient resources without committing", () => {
  const { game, cleric, fighter, imp, random } = clericTurn();
  const cast = { type: "heal", tile: fighter.tile } as const;
  expect(game.execute(cast)).toBeNull();
  imp.hp = 1;
  expect(game.execute({ ...cast, tile: imp.tile })).toBeNull();
  fighter.hp = 0;
  expect(game.execute(cast)).toBeNull();
  fighter.hp = 1;
  cleric.mp = 2;
  expect(game.execute(cast)).toBeNull();
  cleric.mp = 3;
  cleric.ap = 0;
  expect(game.execute(cast)).toBeNull();
  cleric.ap = 1;
  fighter.tile.terrain = { cover: "full", height: 2 };
  expect(game.execute(cast)).toBeNull();
  expect(cleric).toMatchObject({ ap: 1, mp: 3 });
  expect(random).not.toHaveBeenCalled();
  const wizard = setup();
  wizard.fighter.hp = 1;
  expect(wizard.game.execute({ type: "heal", tile: wizard.fighter.tile })).toBeNull();
});

it("reserves AP for a legal approach and heals at range", () => {
  const { game, fighter, cleric, random } = clericTurn();
  fighter.hp = 1;
  fighter.tile.occupant = null;
  fighter.tile = game.grid.tiles[0];
  fighter.tile.occupant = fighter.id;
  expect(game.execute({ type: "heal", tile: fighter.tile })).toBeNull();
  cleric.ap = 1;
  expect(game.tileActions(fighter.tile)).toEqual([]);
  cleric.ap = 2;
  cleric.mp = 3;
  const [plan] = game.tileActions(fighter.tile);
  expect(plan).toMatchObject({ type: "approach-heal", cost: 2 });
  expect(random).not.toHaveBeenCalled();
  for (const command of plan.commands) expect(game.execute(command)).toBeTruthy();
  expect(fighter.hp).toBe(7);
  expect(cleric).toMatchObject({ ap: 0, mp: 0 });
  expect(game.active).not.toBe(cleric);
});

it("previews touch healing, validates resources and caps a single d8 at missing HP", () => {
  const { game, cleric, imp, random } = clericTurn();
  const self = { type: "cure", tile: cleric.tile } as const;
  expect(game.execute(self)).toBeNull();
  cleric.hp = 2;
  cleric.attacks = 1;
  expect(game.healingPreview("cure", cleric)).toEqual({ min: 4, max: 8, bonus: 3 });
  expect(game.tileActions(cleric.tile)).toContainEqual(
    expect.objectContaining({ type: "cure", cost: 2, mp: 3 }),
  );
  imp.hp = 1;
  expect(game.execute({ ...self, tile: imp.tile })).toBeNull();
  cleric.ap = 1;
  expect(game.execute(self)).toBeNull();
  cleric.ap = 3;
  cleric.mp = 2;
  expect(game.execute(self)).toBeNull();
  expect(random).not.toHaveBeenCalled();
  cleric.mp = 3;
  random.mockReturnValue(0.99);
  expect(game.execute(self)).toMatchObject({ type: "heal", healing: 8 });
  expect(cleric).toMatchObject({ hp: 10, mp: 0, ap: 1, attacks: 1 });
  expect(random).toHaveBeenCalledTimes(1);
  expect(game.log.at(-1)).toContain("Cure Wounds → Cleric · d8 (8) + 3 WIS");
});

it("requires touch or an affordable approach for Cure Wounds", () => {
  const { game, cleric, fighter, random } = clericTurn();
  fighter.hp = 1;
  const cast = { type: "cure", tile: fighter.tile } as const;
  expect(game.execute(cast)).toBeNull();
  cleric.ap = 2;
  expect(game.tileActions(fighter.tile).map((a) => a.type)).toEqual(["heal"]);
  cleric.ap = 3;
  const plan = game.tileActions(fighter.tile).find((a) => a.type === "approach-cure");
  if (!plan) throw Error("Missing move to Cure Wounds");
  expect(plan.cost).toBe(3);
  expect(game.execute(plan.commands[0])).toBeTruthy();
  fighter.tile.solidEdges = [cleric.tile.id];
  expect(game.execute(cast)).toBeNull();
  fighter.tile.solidEdges = [];
  fighter.hp = 0;
  expect(game.execute(cast)).toBeNull();
  fighter.hp = 1;
  expect(random).not.toHaveBeenCalled();
  expect(game.execute(plan.commands[1])).toMatchObject({ type: "heal", healing: 8 });
  expect(fighter.hp).toBe(9);
  expect(cleric).toMatchObject({ ap: 0, mp: 13 });
  expect(game.active).not.toBe(cleric);
});

it("reuses a spell with the casting attribute of the class that knows it", () => {
  const { game, wizard } = setup();
  wizard.hp = 1;
  expect(game.execute({ type: "cure", tile: wizard.tile })).toBeNull();
  const config = structuredClone(game.config);
  config.classes.wizard.spellIds.push("cure");
  const other = new CombatManager(seededRandom(1), config);
  const caster = other.active;
  caster.hp = 1;
  expect(other.healingPreview("cure", caster)).toEqual({ bonus: 4, min: 5, max: 6 });
  expect(other.execute({ type: "cure", tile: caster.tile })).toMatchObject({ type: "heal" });
  expect(caster).toMatchObject({ ap: 1, mp: 15 });
  expect(other.log.at(-1)).toContain("+ 4 INT");
  expect(wizard.spellIds).not.toContain("cure");
});
