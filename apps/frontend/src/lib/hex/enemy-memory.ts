import type { Character } from "./character";
import type { Ability } from "./combat-calculator";
import type { Rules } from "./config";
import { equipmentAC } from "./equipment";

export const aiDefaults = {
  recognition: 4,
  adaptation: 8,
  inference: 12,
  memorySize: 4,
  reconsider: 3,
  disengage: 4,
  relief: 1,
  quietRounds: 2,
  heavy: 0.51,
  medium: 0.72,
  light: 0.92,
  shield: 0.74,
  penaltyWeight: 0.19,
  threatCost: 0.08,
  manaCost: 0.12,
  failureWeight: 0.38,
  successWeight: 0.12,
  frustrationWeight: 0.1,
  evidenceScale: 4,
  confidencePrior: 1,
  saveDamageFactor: 0.75,
  shelterPenalty: 10,
  shelterHit: 25,
  healThreshold: 0.5,
};

type Assessment = { successes: number; failures: number; ineffectiveHits: number };
type Evidence = { low: number; high: number; weight: number };
export function enemyMemory() {
  return {
    focus: undefined as number | undefined,
    outcomes: new Map<number, Map<Ability, Assessment>>(),
    evidence: new Map<number, Evidence>(),
  };
}

export function tier(unit: Character, rules: Rules) {
  const score = unit.attributes.intelligence;
  const ai = rules.ai;
  // Scores above 15 use the highest implemented behavior for now.
  if (score >= ai.inference) return "inference";
  if (score >= ai.adaptation) return "adaptation";
  return score >= ai.recognition ? "recognition" : "instinct";
}

function gear(target: Character, rules: Rules) {
  return target.equipment ? equipmentAC(target.equipment, 0, rules.baseAC) : rules.baseAC;
}
function temporary(target: Character) {
  return target.raisedShieldBonus + (target.effects.shieldOfFaith?.value ?? 0);
}

export function inferredDefense(actor: Character, target: Character, rules: Rules) {
  const bounds = actor.memory.evidence.get(target.id);
  const weight = bounds?.weight ?? 0;
  const confidence = weight / (weight + rules.ai.confidencePrior);
  const correction = bounds ? Math.max(bounds.low, Math.min(0, bounds.high)) : 0;
  return {
    ac: gear(target, rules) + temporary(target) + Math.round(correction * confidence),
    confidence,
  };
}

type Attempt = { roll: number; total: number; cover: number; hit: boolean };
export function observe(
  actor: Character,
  target: Character,
  action: Ability,
  effective: boolean,
  round: number,
  rules: Rules,
  attempt?: Attempt,
) {
  if (actor.player || actor.player === target.player) return;
  const level = tier(actor, rules);
  actor.memory.focus = target.id;
  if (level === "instinct") return;
  actor.recentAttacks.push({ target: target.id, hit: attempt?.hit ?? effective, round });
  if (actor.recentAttacks.length > rules.ai.memorySize) actor.recentAttacks.shift();
  if (level === "recognition") return;

  const history = actor.memory.outcomes.get(target.id) ?? new Map<Ability, Assessment>();
  const result = history.get(action) ?? { successes: 0, failures: 0, ineffectiveHits: 0 };
  if (effective) result.successes++;
  else result.failures++;
  if (!effective && attempt?.hit) result.ineffectiveHits++;
  history.set(action, result);
  actor.memory.outcomes.set(target.id, history);
  if (level !== "inference" || !attempt || attempt.roll === 1 || attempt.roll === 20) return;

  // The final total already includes MAP, threat, aim and attack buffs.
  // Bound the unknown residual above visible gear, so switching shields
  // or losing a temporary effect doesn't bake that bonus into memory.
  const margin = attempt.total - attempt.cover - temporary(target) - gear(target, rules);
  const bounds = actor.memory.evidence.get(target.id) ?? {
    low: -Infinity,
    high: Infinity,
    weight: 0,
  };
  if (attempt.hit) bounds.high = Math.min(bounds.high, margin);
  else bounds.low = Math.max(bounds.low, margin + 1);
  if (bounds.low > bounds.high) {
    bounds.weight = 0;
    if (attempt.hit) bounds.low = -Infinity;
    else bounds.high = Infinity;
  }
  const strength = attempt.hit ? -margin : margin + 1;
  bounds.weight += Math.min(1, Math.max(0, 1 + strength / rules.ai.evidenceScale));
  actor.memory.evidence.set(target.id, bounds);
}

export function frustration(actor: Character, target: number, round: number, rules: Rules) {
  let score = 0;
  for (const event of actor.recentAttacks) {
    if (event.target !== target || round - event.round >= rules.ai.quietRounds) continue;
    score = Math.max(0, score + (event.hit ? -rules.ai.relief : 1));
  }
  return score;
}
