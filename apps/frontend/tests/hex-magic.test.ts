import { expect, it, vi } from "vitest";
import { seededRandom } from "../src/lib/arena-mode";
import { CombatManager } from "../src/lib/hex/combat-manager";

function setup() {
  const random = vi.fn(seededRandom(1));
  const game = new CombatManager(random);
  const [fighter, imp, brute, mage, , cleric] = game.units;
  expect(game.active).toBe(mage);
  random.mockClear().mockReturnValue(0);
  return { game, mage, imp, brute, fighter, cleric, random };
}
it("casts Fire Bolt at zero mana, doubling only its fire die", () => {
  const { game, mage, imp, random } = setup();
  mage.mp = 0;
  random.mockReturnValueOnce(0.99);
  expect(game.execute({ type: "missile", tile: imp.tile })).toBeNull();
  expect(game.execute({ type: "attack", tile: imp.tile })).toMatchObject({
    critical: true,
    damage: 2,
  });
  expect(mage).toMatchObject({ mp: 0, ap: 2, attacks: 1, range: 8 });
  expect(random).toHaveBeenCalledTimes(2);
});
it("validates every missile target and pays once for three independent hits", () => {
  const { game, mage, imp, brute, fighter, random } = setup();
  const cast = { type: "missile", tile: imp.tile } as const;
  expect(game.execute({ ...cast, split: fighter.tile })).toBeNull();
  expect(game.execute({ ...cast, split: brute.tile })).toBeNull();
  brute.tile.occupant = null;
  brute.tile = game.grid.tiles[91];
  brute.tile.occupant = brute.id;
  mage.attacks = 1;
  expect(game.tileActions(imp.tile).some((a) => a.split === brute)).toBe(true);
  expect(random).not.toHaveBeenCalled();
  random.mockReturnValueOnce(0.99).mockReturnValueOnce(0.5);
  expect(game.execute({ ...cast, split: brute.tile })).toMatchObject({
    critical: false,
    damage: 9,
    secondary: { damage: 2 },
  });
  expect(random).toHaveBeenCalledTimes(3);
  expect(mage).toMatchObject({ mp: 15, ap: 1, attacks: 1 });
  expect(game.execute(cast)).toBeNull();
  for (let i = 0; i < game.units.length; i++) game.execute({ type: "end" });
  expect(mage.mp).toBe(15);
});
it("restores the new caster maxima at victory and never from an individual kill", () => {
  const { game, mage, imp, brute, cleric, fighter } = setup();
  expect(fighter.maxMP).toBe(0);
  expect(cleric.maxMP).toBe(16);
  imp.hp = 1;
  game.execute({ type: "missile", tile: imp.tile });
  expect(mage.mp).toBe(15);
  brute.tile.occupant = null;
  brute.tile = imp.tile;
  brute.tile.occupant = brute.id;
  brute.hp = 1;
  cleric.mp = 0;
  for (let i = 0; i < game.turns.order.length; i++) game.execute({ type: "end" });
  game.execute({ type: "missile", tile: brute.tile });
  expect(game.result).toBe("Victory");
  expect(mage).toMatchObject({ mp: 28, maxMP: 28 });
  expect(cleric).toMatchObject({ mp: 25, maxMP: 25 });
  expect(game.nextWave()?.units[mage.id].mp).toBe(28);
});

it("rejects full cover and plans a legal move before casting", () => {
  const { game, mage, imp, random } = setup();
  const wall = game.grid.tiles[88];
  wall.terrain = game.config.terrain["2,8"];
  wall.blocked = true;
  expect(game.preview(imp, "missile").stats).toBeNull();
  expect(game.execute({ type: "missile", tile: imp.tile })).toBeNull();
  const plan = game.tileActions(imp.tile).find((a) => a.type === "approach-missile");
  expect(plan?.cost).toBe(3);
  expect(random).not.toHaveBeenCalled();
  expect(mage).toMatchObject({ ap: 3, mp: 18 });
  if (!plan) throw Error("Missing move to Magic Missile");
  for (const command of plan.commands) expect(game.execute(command)).toBeTruthy();
  expect(mage).toMatchObject({ ap: 0, mp: 15, attacks: 0 });
});
