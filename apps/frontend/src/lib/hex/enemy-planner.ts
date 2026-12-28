import type { Character } from "./character";
import { type Ability, previewAttack, totalAttackPenalty } from "./combat-calculator";
import type { CombatManager, Command } from "./combat-manager";
import type { Rules } from "./config";
import { sight } from "./cover";
import { frustration, inferredDefense } from "./enemy-memory";
import { isFeat } from "./feats";
import type { HexTile } from "./hex-grid";
import { elements, isHealing, isSpell, isSupport } from "./spells";

export function offensive(type: Ability) {
  return !isHealing(type) && !isSupport(type) && type !== "blinkStep";
}

export function attackCommand(game: CombatManager, type: Ability, target: Character): Command {
  if (type === "missile") return game.focusedMissiles(target);
  if (type === "chromaticOrb") return { type, tile: target.tile, element: elements[0] };
  return { type, tile: target.tile };
}

// Ordinal equipment categories only. No AC, attack rolls or hit probabilities.
function protection(target: Character, rules: Rules) {
  const { ai } = rules;
  const armor = target.equipment?.armor;
  const weight = !armor
    ? 1
    : armor.dexCap === 0
      ? ai.heavy
      : armor.dexCap === null
        ? ai.light
        : ai.medium;
  return weight * (target.equipment?.shield ? ai.shield : 1);
}

type State = { ap: number; mp: number; attacks: number; marked: boolean };
type Choice = { score: number; type: Ability; hit?: number };
function sequence(
  game: CombatManager,
  target: Character,
  from: HexTile,
  infer: boolean,
  options: Ability[],
  state: State,
): Choice | undefined {
  const actor = game.active;
  const rules = game.config;
  const { ai } = rules;
  const threat = game.threatPenalty(actor, from);
  let best: Choice | undefined;
  for (const type of options) {
    const spell = isSpell(type) ? rules.spells[type] : undefined;
    const feat = isFeat(type) ? rules.feats[type] : undefined;
    const ap = state.ap - (spell?.ap ?? feat?.ap ?? rules.attackCost);
    const mp = state.mp - (spell?.mp ?? 0);
    if (ap < 0 || mp < 0 || !game.targets(type, from).includes(target)) continue;
    const line = sight(game.grid, actor, target, rules, type, from);
    const attacker = { ...actor, attacks: state.attacks };
    const history = actor.memory?.targets?.[target.id]?.outcomes[type];
    const failed = history?.failures ?? 0;
    const succeeded = history?.successes ?? 0;
    const experience =
      (1 + ai.successWeight * Math.min(1, succeeded)) /
      (1 + (ai.failureWeight * failed) / (1 + succeeded));
    const irritation = frustration(actor, target.id, game.turns.round, rules);
    let value: number;
    let hit: number | undefined;
    const save = spell?.kind === "save" || spell?.kind === "cone";
    const rolled = !save && type !== "missile";
    if (save) {
      let victims = 1;
      if (spell.kind === "cone") {
        const area = game.burningHands(target.tile, from).victims;
        if (!area.includes(target) || area.some((u) => u.player === actor.player)) continue;
        victims = area.length;
      }
      value =
        ((victims * (spell.kind === "cone" ? spell.dice : actor.cantripDice) * (spell.die + 1)) /
          2) *
        ai.saveDamageFactor;
    } else if (infer) {
      const estimate = inferredDefense(actor, target, rules);
      const stats = previewAttack(
        attacker,
        {
          id: target.id,
          ac: estimate.ac,
          raisedShieldBonus: 0,
          defenses: {},
          effects: state.marked ? { guidingBolt: target.effects.guidingBolt } : {},
        },
        rules,
        type,
        line.bonus,
        threat,
      );
      hit = stats.hit;
      value = ((stats.min + stats.max) * (stats.hit + stats.critical)) / 200;
    } else if (spell?.kind === "missiles") {
      value = spell.projectiles * ((spell.die + 1) / 2 + spell.bonus);
    } else {
      const cast = spell?.kind === "strike" || spell?.kind === "bolt" ? spell : undefined;
      const count = cast
        ? "dice" in cast
          ? cast.dice
          : actor.cantripDice
        : actor.weaponDice + (feat?.extraWeaponDice ?? 0);
      const impact =
        (count * ((cast?.die ?? actor.weaponDie) + 1)) / 2 + (cast ? 0 : actor.damageBonus);
      const penalty =
        totalAttackPenalty(attacker, type, rules, threat, target.id).total +
        line.bonus -
        (feat?.accuracyBonus ?? 0);
      value = (impact * protection(target, rules)) / (1 + ai.penaltyWeight * Math.max(0, penalty));
    }
    // A miss is already represented in inferred AC. Don't double-count bad luck.
    const learned =
      infer && rolled
        ? 1 / (1 + (ai.failureWeight * (history?.ineffectiveHits ?? 0)) / (1 + succeeded))
        : experience / (1 + irritation * ai.frustrationWeight);
    let score = value * learned - (spell?.mp ?? 0) * ai.manaCost;
    if (ap > 0) {
      const next = sequence(game, target, from, infer, infer ? options : ["attack"], {
        ap,
        mp,
        attacks: state.attacks + (rolled ? (feat?.attackSteps ?? 1) : 0),
        marked: state.marked && !rolled,
      });
      score += next?.score ?? 0;
    }
    if (score > 0 && (!best || score > best.score)) best = { score, type, hit };
  }
  return best;
}

export function attackPlan(game: CombatManager, infer: boolean) {
  const actor = game.active;
  const options: Ability[] = [...actor.featIds, "attack", ...actor.spellIds.filter(offensive)];
  const ranges = new Set(
    options.map((type) => (isSpell(type) ? game.config.spells[type].range : actor.range)),
  );
  let best: { score: number; steps: number; command: Command; hit?: number } | undefined;
  for (const target of game.turns.order) {
    if (target.player === actor.player) continue;
    const visited = new Set<number>();
    for (const range of ranges) {
      const path = game.approach(target, range);
      if (!path || (path.length && actor.speed <= 0)) continue;
      const from = path.at(-1) ?? actor.tile;
      if (visited.has(from.id)) continue;
      visited.add(from.id);
      const ap =
        actor.ap - (path.length ? Math.ceil(path.length / actor.speed) * game.config.moveCost : 0);
      if (ap <= 0) continue;
      const choice = sequence(game, target, from, infer, options, {
        ap,
        mp: actor.mp,
        attacks: actor.attacks,
        marked: !!target.effects.guidingBolt,
      });
      if (!choice) continue;
      const score = choice.score - game.config.ai.threatCost * game.threatPenalty(actor, from);
      if (best && (score < best.score || (score === best.score && path.length >= best.steps)))
        continue;
      best = {
        score,
        steps: path.length,
        hit: choice.hit,
        command: path.length
          ? { type: "move", tile: path[Math.min(actor.speed, path.length) - 1] }
          : attackCommand(game, choice.type, target),
      };
    }
  }
  return best;
}
