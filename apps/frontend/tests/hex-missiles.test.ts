import { expect, it, vi } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { distance } from "../src/lib/hex/hex-grid";
import { seededRandom } from "../src/lib/hex/test-mode";
import { missileRules } from "./hex-fixture";

function encounter(count = 3) {
  const random = vi.fn(seededRandom(13));
  const game = new CombatManager(random, missileRules(count));
  random.mockClear().mockReturnValue(0);
  const [ally, a, b, c, far, hidden, caster] = game.units;
  expect(game.active).toBe(caster);
  caster.attacks = 2;
  return { game, ally, a, b, c, far, hidden, caster, random };
}

it.each(
  [
    [1, 1, 1],
    [1, 2, 1],
    [1, 2, 3],
    [1, 3, 2, 3, 1],
  ].map((ids) => ({ ids })),
)("resolves $ids in order with one payment and one roll per missile", ({ ids }) => {
  const { game, caster, random } = encounter(ids.length);
  const targets = ids.map((id) => game.units[id]);
  const cmd = game.missileCast(targets);
  const initial = game.units.map((u) => u.hp);
  expect(game.preview(targets[0], "missile").stats).toMatchObject({
    hit: 100,
    critical: 0,
    min: 2 * ids.length,
    max: 5 * ids.length,
  });
  expect(game.missilePlan(cmd)?.commands).toEqual([cmd]);
  expect(random).not.toHaveBeenCalled();
  expect(caster).toMatchObject({ ap: 3, mp: 10 });
  const rolls = ids.map((_, i) => 2 + (i % 4));
  for (const n of rolls) random.mockReturnValueOnce((n - 2) / 4);
  const result = game.execute(cmd);
  if (result?.type !== "attack") throw Error("Missing missile attack");
  expect(result.critical).toBe(false);
  expect(result.missiles).toEqual(targets.map((u) => u.tile));
  const hits = [result, ...(result.additionalHits ?? [])];
  expect(hits.map((h) => h.target)).toEqual([...new Set(ids)]);
  for (const hit of hits) {
    const damage = rolls.filter((_, i) => ids[i] === hit.target).reduce((a, b) => a + b, 0);
    expect(hit.damage).toBe(damage);
    expect(game.units[hit.target].hp).toBe(Math.max(0, initial[hit.target] - damage));
  }
  expect(random).toHaveBeenCalledTimes(ids.length);
  expect(caster).toMatchObject({ ap: 1, mp: 7, attacks: 2 });
  expect(game.execute(cmd)).toBeNull();
  expect(game.log.filter((line) => line.includes("MP remaining"))).toHaveLength(1);
});

it("rejects wrong counts, allies, full cover and distant enemies without partial damage", () => {
  const { game, ally, a, b, far, hidden, caster, random } = encounter();
  expect(distance(caster.tile, far.tile)).toBeGreaterThan(game.config.spells.missile.range);
  expect(game.preview(hidden, "missile").cover).toBe("full");
  const before = game.units.map((u) => u.hp);
  for (const group of [[], [a, b], [a, a, b, b], [a, b, ally], [a, b, hidden], [a, b, far]]) {
    expect(game.execute(game.missileCast(group))).toBeNull();
  }
  expect(random).not.toHaveBeenCalled();
  expect(game.units.map((u) => u.hp)).toEqual(before);
  expect(caster).toMatchObject({ ap: 3, mp: 10, attacks: 2 });
});

it.each([
  "dead",
  "moved",
  "cover",
  "occupant",
  "mana",
  "actions",
  "spell",
  "round",
  "wave",
  "range",
  "count",
])("revalidates a stale cast (%s) before any roll or payment", (change) => {
  const { game, a, b, c, caster, random } = encounter();
  const cast = game.missileCast([b, c, a]);
  expect(game.missilePlan(cast)?.commands).toHaveLength(1);
  switch (change) {
    case "dead":
      a.hp = 0;
      break;
    case "moved":
      a.tile.occupant = null;
      a.tile = game.grid.tiles[91];
      a.tile.occupant = a.id;
      break;
    case "cover":
      game.grid.tiles[88].terrain = game.config.terrain["2,8"];
      break;
    case "occupant":
      a.tile.occupant = null;
      break;
    case "mana":
      caster.mp = 2;
      break;
    case "actions":
      caster.ap = 1;
      break;
    case "spell":
      caster.spellIds = [];
      break;
    case "round":
      game.turns.round++;
      break;
    case "wave":
      cast.actor = encounter().caster;
      break;
    case "range":
      game.config.spells.missile.range = 5;
      break;
    case "count":
      game.config.spells.missile.projectiles++;
      break;
  }
  const state = () => game.units.map(({ hp, mp, ap, attacks }) => ({ hp, mp, ap, attacks }));
  const before = state();
  const length = game.log.length;
  expect(game.execute(cast)).toBeNull();
  expect(state()).toEqual(before);
  expect(game.log).toHaveLength(length);
  expect(random).not.toHaveBeenCalled();
});

it("rolls even overkill projectiles and removes every defeated target exactly once", () => {
  const { game, a, b, c, random } = encounter(4);
  a.hp = b.hp = c.hp = 1;
  expect(game.execute(game.missileCast([c, a, b, c]))).toMatchObject({
    dead: true,
    damage: 4,
    additionalHits: [{ dead: true }, { dead: true }],
  });
  for (const u of [a, b, c]) {
    expect(u.tile.occupant).toBeNull();
    expect(game.turns.order).not.toContain(u);
    expect(game.messages.filter((line) => line === `${u.name} defeated.`)).toHaveLength(1);
  }
  expect(random).toHaveBeenCalledTimes(4);
});

it("validates the landing tile and every projected target before offering movement", () => {
  const { game, hidden, caster, random } = encounter();
  const step = game.tileActions(hidden.tile).find((a) => a.type === "approach-missile");
  if (!step?.path.length) throw Error("No approach");
  const landing = step.path.at(-1);
  const cast = game.focusedMissiles(hidden, landing);
  expect(game.missilePlan(cast)?.commands.map((c) => c.type)).toEqual(["move", "missile"]);
  expect(game.execute(cast)).toBeNull();
  hidden.hp = 0;
  expect(game.missilePlan(cast)?.commands ?? []).toHaveLength(0);
  hidden.hp = 1;
  caster.ap = 2;
  expect(game.missilePlan(cast)).toBeNull();
  caster.ap = 3;
  cast.from.blocked = true;
  expect(game.missilePlan(cast)).toBeNull();
  expect(random).not.toHaveBeenCalled();
  expect(caster.mp).toBe(10);
});
