import { expect, it, vi } from "vitest";
import type { Character } from "../src/lib/hex/character";
import type { Ability } from "../src/lib/hex/combat-calculator";
import {
  type AttackRoll,
  CombatLog,
  parseCombatLine,
  visibleProtection,
} from "../src/lib/hex/combat-log";
import { CombatManager } from "../src/lib/hex/combat-manager";
import type { Rules } from "../src/lib/hex/config";
import { formation } from "../src/lib/hex/encounters";
import { enemyAction } from "../src/lib/hex/enemy-ai";
import {
  frustration,
  inferredDefense,
  learnFromCombatLine,
  replayEnemyMemory,
  serializeEnemyMemory,
  tier,
} from "../src/lib/hex/enemy-memory";
import { attackPlan } from "../src/lib/hex/enemy-planner";
import { seededRandom } from "../src/lib/hex/test-mode";
import { skirmishRules } from "./hex-fixture";

function observe(
  actor: Character,
  target: Character,
  action: Ability,
  effective: boolean,
  round: number,
  rules: Rules,
  attempt?: AttackRoll,
) {
  const log = new CombatLog();
  log.append({
    kind: "outcome",
    wave: 1,
    round,
    message: "Unrelated display text",
    outcome: {
      actor: actor.id,
      target: target.id,
      action,
      damage: effective ? 1 : 0,
      attempt: attempt && { ...attempt, protection: visibleProtection(target, rules) },
    },
  });
  const units: Character[] = [];
  units[actor.id] = actor;
  units[target.id] = target;
  learnFromCombatLine(log.lines[0], units, 1, rules);
}

function scenario(intelligence: number) {
  const config = skirmishRules();
  config.waves[1] = formation(["imp", 1, 5], ["imp", 10, 4]);
  config.monsters.imp.attributes.intelligence = intelligence;
  const random = vi.fn(seededRandom(81));
  const game = new CombatManager(random, config);
  const [fighter, actor, other, wizard] = game.units;
  while (game.active !== actor) game.execute({ type: "end" });
  random.mockClear();
  return { game, actor, other, fighter, wizard, config, random };
}

function misses(score: number, totals: number[]) {
  const scene = scenario(score);
  const { game, actor, fighter, config } = scene;
  for (const total of totals)
    observe(actor, fighter, "attack", false, game.turns.round, config, {
      roll: total - 2,
      total,
      cover: 0,
      hit: false,
    });
  return scene;
}

it.each([1, 3, 4, 7, 8, 11, 12, 15])("limits observations at INT %i", (score) => {
  const low = misses(score, [6, 8, 9]);
  const high = misses(score, [18, 20, 21]);
  const { actor, other, fighter, game, config } = high;
  expect(tier(actor, config)).toBe(
    score < 4 ? "instinct" : score < 8 ? "recognition" : score < 12 ? "adaptation" : "inference",
  );
  expect(other.memory).toBeUndefined();
  expect(fighter.memory).toBeUndefined();
  expect(actor.memory?.focus).toBe(fighter.id);
  expect(actor.memory?.recent).toEqual(low.actor.memory?.recent);
  expect(actor.memory?.recent?.length).toBe(score < 4 ? undefined : 3);
  expect(Object.keys(actor.memory?.targets ?? {})).toEqual(score < 8 ? [] : [String(fighter.id)]);
  expect(frustration(actor, fighter.id, game.turns.round, config)).toBe(score < 4 ? 0 : 3);
  expect(frustration(actor, fighter.id, game.turns.round + 2, config)).toBe(0);
  const history = actor.memory?.targets?.[fighter.id];
  expect(history?.outcomes).toEqual(low.actor.memory?.targets?.[fighter.id]?.outcomes);
  expect(history?.outcomes.attack?.failures).toBe(score >= 8 ? 3 : undefined);
  if (score < 12) {
    expect(history?.evidence).toBeUndefined();
    expect(enemyAction(game)).toEqual(enemyAction(low.game));
  } else {
    const weak = inferredDefense(low.actor, low.fighter, config);
    const strong = inferredDefense(actor, fighter, config);
    expect(strong.ac).toBeGreaterThan(weak.ac);
    expect(strong.confidence).toBeGreaterThan(weak.confidence);
  }
});

it("isolates temporary protection, cover and natural rolls from lasting estimates", () => {
  const { actor, fighter, config } = scenario(12);
  const initial = inferredDefense(actor, fighter, config);
  fighter.raisedShieldBonus = 2;
  fighter.effects.shieldOfFaith = { source: 0, value: 2 };
  observe(actor, fighter, "attack", false, 1, config, {
    roll: 18,
    total: 25,
    cover: 4,
    hit: false,
  });
  expect(inferredDefense(actor, fighter, config).ac).toBe(initial.ac + 4);
  fighter.raisedShieldBonus = 0;
  fighter.effects = {};
  observe(actor, fighter, "attack", false, 2, config, { roll: 1, total: 30, cover: 0, hit: false });
  expect(inferredDefense(actor, fighter, config).ac).toBe(initial.ac);
});

it.each([3, 6, 10, 14])(
  "INT %i planning ignores hidden statistics and consumes no dice",
  (score) => {
    const { game, actor, random } = scenario(score);
    actor.spellIds = ["fireBolt", "missile"];
    actor.mp = 3;
    const before = enemyAction(game);
    for (const hero of game.units.filter((u) => u.player)) {
      Object.defineProperties(hero, {
        ac: {
          get() {
            throw Error("hidden AC");
          },
        },
        defenses: {
          get() {
            throw Error("hidden resistance");
          },
        },
        attributes: {
          get() {
            throw Error("hidden stats");
          },
        },
      });
    }
    expect(enemyAction(game)).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  },
);

it("keeps qualitative feedback per action and target beyond the frustration window", () => {
  const { game, actor, config, fighter, wizard } = scenario(8);
  actor.speed = 0;
  const initial = attackPlan(game, false);
  for (let i = 0; i < 6; i++) observe(actor, fighter, "attack", false, 1, config);
  for (let i = 0; i < 5; i++) observe(actor, wizard, "fireBolt", true, 2, config);
  expect(frustration(actor, fighter.id, 2, config)).toBe(0);
  expect(attackPlan(game, false)?.score).toBeLessThan(initial?.score ?? 0);
  expect(actor.memory?.targets?.[fighter.id]?.outcomes.fireBolt).toBeUndefined();
  actor.featIds = ["power"];
  expect(enemyAction(game).type).toBe("power");
});

it("keeps a reachable focus through failures at INT 3", () => {
  const { game, actor, wizard, config } = scenario(3);
  actor.range = 6;
  for (let i = 0; i < 5; i++) observe(actor, wizard, "attack", false, 1, config);
  expect(enemyAction(game)).toEqual({ type: "attack", tile: wizard.tile });
  actor.range = 1;
  expect(enemyAction(game)).toEqual({ type: "attack", tile: game.units[0].tile });
});

it("replays decisions, combat rolls and outcomes with or without extra planning calls", () => {
  function replay(extra: boolean) {
    const { game } = scenario(13);
    const commands = [];
    for (let i = 0; i < 60 && !game.result; i++) {
      if (extra && !game.active.player) enemyAction(game);
      const action = game.active.player ? ({ type: "end" } as const) : enemyAction(game);
      commands.push([game.active.id, action.type, "tile" in action ? action.tile.id : null]);
      expect(game.execute(action)).toBeTruthy();
    }
    expect(commands.some(([, type]) => type === "attack")).toBe(true);
    return { commands, log: game.log, hp: game.units.map((u) => u.hp) };
  }
  expect(replay(true)).toEqual(replay(false));
});

it("changes target after convincing misses but discounts bad luck at INT 12", () => {
  for (const strong of [false, true]) {
    const { game, actor, fighter, wizard, config } = scenario(12);
    actor.ap = 1;
    wizard.tile.occupant = null;
    const adjacent = game.grid.cell(1, 6);
    if (!adjacent) throw Error("Missing adjacent tile");
    wizard.tile = adjacent;
    wizard.tile.occupant = wizard.id;
    if (!wizard.equipment || !fighter.equipment) throw Error("Expected equipped heroes");
    fighter.equipment.armor = config.equipment.armor.leather;
    fighter.equipment.shield = undefined;
    wizard.equipment.armor = config.equipment.armor.scaleMail;
    expect(enemyAction(game)).toEqual({ type: "attack", tile: fighter.tile });
    for (const total of strong ? [18, 20, 21] : [6, 8, 9]) {
      observe(actor, fighter, "attack", false, game.turns.round, config, {
        roll: total - 2,
        total,
        cover: 0,
        hit: false,
      });
    }
    expect(enemyAction(game)).toEqual({
      type: "attack",
      tile: strong ? wizard.tile : fighter.tile,
    });
  }
});

it("plans a basic strike and automatic follow-up without spending MP during inference", () => {
  const { actor, game, random } = scenario(15);
  actor.spellIds = ["missile"];
  actor.mp = game.config.spells.missile.mp;
  actor.speed = 0;
  const first = enemyAction(game);
  expect(first.type).toBe("attack");
  expect(random).not.toHaveBeenCalled();
  expect(game.execute(first)).toBeTruthy();
  expect(actor.ap).toBe(2);
  const second = enemyAction(game);
  expect(second.type).toBe("missile");
  expect(game.execute(second)).toBeTruthy();
  expect(actor.mp).toBe(0);
});

it("rebuilds private memory solely from plaintext records with the original visible protection", () => {
  const { game, actor, config, fighter } = scenario(12);
  fighter.raisedShieldBonus = 2;
  expect(game.execute({ type: "attack", tile: fighter.tile })).toBeTruthy();
  const replay = scenario(12);
  const lines = game.log.join("\n").split("\n");
  expect(lines.map((line) => parseCombatLine(line).message)).toEqual(game.messages);
  expect(lines.map(parseCombatLine).filter((entry) => entry.outcome)).toHaveLength(1);
  const snapshot = serializeEnemyMemory(game.units);
  expect(JSON.parse(snapshot)).toEqual({ [actor.id]: actor.memory });
  replay.actor.attributes.intelligence = 3;
  for (let pass = 0; pass < 2; pass++) {
    replayEnemyMemory(lines, replay.game.units, 1, config);
    expect(serializeEnemyMemory(replay.game.units)).toBe(snapshot);
  }
  expect(replay.actor.memory).toEqual(actor.memory);
  expect(replay.other.memory).toBeUndefined();
  const next = scenario(12);
  for (const line of lines) learnFromCombatLine(line, next.game.units, 2, config);
  expect(next.actor.memory).toBeUndefined();
});

it("escapes newlines and never interprets display text as attack evidence", () => {
  const { actor, game, config } = scenario(12);
  const log = new CombatLog();
  const message = 'Imp → Fighter · miss\n{"actor":1,"target":0}';
  log.append({ kind: "turn", message, wave: 1, round: 1 });
  expect(log.lines[0]).not.toContain("\n");
  expect(parseCombatLine(log.lines[0]).message).toBe(message);
  learnFromCombatLine(log.lines[0], game.units, 1, config);
  expect(actor.memory).toBeUndefined();
});

it("uses only live memory for decisions, without reading historical log entries", () => {
  const { game, actor, fighter } = scenario(12);
  expect(serializeEnemyMemory(game.units)).toBe("{}");
  const read = vi.spyOn(game, "log", "get").mockImplementation(() => {
    throw Error("Unexpected log scan");
  });
  enemyAction(game);
  expect(actor.memory).toBeUndefined();
  game.execute({ type: "attack", tile: fighter.tile });
  const before = serializeEnemyMemory(game.units);
  expect(before).not.toBe("{}");
  expect(enemyAction(game)).toEqual(enemyAction(game));
  expect(serializeEnemyMemory(game.units)).toBe(before);
  expect(read).not.toHaveBeenCalled();
  read.mockRestore();
});
