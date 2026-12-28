import type { Character } from "./character";
import type { Ability } from "./combat-calculator";
import { parseCombatLine, visibleProtection } from "./combat-log";
import type { Rules } from "./config";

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
type Evidence = { low?: number; high?: number; weight: number };
type TargetMemory = {
  outcomes: Partial<Record<Ability, Assessment>>;
  evidence?: Evidence;
};
export type EnemyMemory = {
  focus: number;
  recent?: { target: number; hit: boolean; round: number }[];
  targets?: Partial<Record<number, TargetMemory>>;
};

// Stable IDs and chronological attack order make snapshots independent of
// object identity. Sort action keys explicitly for equivalent histories.
export function serializeEnemyMemory(units: readonly Character[]) {
  const snapshot: Record<number, EnemyMemory> = {};
  for (const unit of units) if (unit.memory) snapshot[unit.id] = unit.memory;
  return JSON.stringify(snapshot, (key, value) =>
    key === "outcomes"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((action) => [action, value[action]]),
        )
      : value,
  );
}

export function clearEnemyMemory(units: readonly Character[]) {
  for (const unit of units) unit.memory = undefined;
}

export function replayEnemyMemory(
  lines: Iterable<string>,
  units: readonly Character[],
  wave: number,
  rules: Rules,
) {
  clearEnemyMemory(units);
  for (const line of lines) learnFromCombatLine(line, units, wave, rules);
}

export function tier(unit: Character, rules: Rules) {
  const score = unit.attributes.intelligence;
  const ai = rules.ai;
  // Scores above 15 use the highest implemented behavior for now.
  if (score >= ai.inference) return "inference";
  if (score >= ai.adaptation) return "adaptation";
  return score >= ai.recognition ? "recognition" : "instinct";
}

export function inferredDefense(actor: Character, target: Character, rules: Rules) {
  const bounds = actor.memory?.targets?.[target.id]?.evidence;
  const weight = bounds?.weight ?? 0;
  const confidence = weight / (weight + rules.ai.confidencePrior);
  const correction = bounds
    ? Math.max(bounds.low ?? -Infinity, Math.min(0, bounds.high ?? Infinity))
    : 0;
  return {
    ac: visibleProtection(target, rules) + Math.round(correction * confidence),
    confidence,
  };
}

// Fold one newly committed record. Never read the display message, which
// includes exact defenses for the player.
export function learnFromCombatLine(
  line: string,
  units: readonly Character[],
  wave: number,
  rules: Rules,
) {
  const { kind, wave: recordedWave, round, outcome } = parseCombatLine(line);
  if (recordedWave !== wave) return;
  if (kind === "result") return clearEnemyMemory(units);
  if (!outcome) return;
  const { actor: actorId, target, action, damage, attempt } = outcome;
  const actor = units[actorId];
  if (!actor || actor.player || !units[target]?.player) return;
  const effective = damage > 0;
  const level = outcome.tier ?? tier(actor, rules);
  actor.memory ??= { focus: target };
  const memory = actor.memory;
  memory.focus = target;
  if (level === "instinct") return;
  memory.recent ??= [];
  const recent = memory.recent;
  recent.push({ target, hit: attempt?.hit ?? effective, round });
  if (recent.length > rules.ai.memorySize) recent.shift();
  if (level === "recognition") return;

  memory.targets ??= {};
  const targets = memory.targets;
  targets[target] ??= { outcomes: {} };
  const history = targets[target];
  history.outcomes[action] ??= { successes: 0, failures: 0, ineffectiveHits: 0 };
  const result = history.outcomes[action];
  if (effective) result.successes++;
  else result.failures++;
  if (!effective && attempt?.hit) result.ineffectiveHits++;
  if (level !== "inference" || !attempt || attempt.roll === 1 || attempt.roll === 20) return;

  // The final total already includes MAP, threat, aim and attack buffs.
  // Bound the unknown residual above visible gear, so switching shields
  // or losing a temporary effect doesn't bake that bonus into memory.
  const margin = attempt.total - attempt.cover - attempt.protection;
  history.evidence ??= { weight: 0 };
  const bounds = history.evidence;
  if (attempt.hit) bounds.high = Math.min(bounds.high ?? Infinity, margin);
  else bounds.low = Math.max(bounds.low ?? -Infinity, margin + 1);
  if (bounds.low !== undefined && bounds.high !== undefined && bounds.low > bounds.high) {
    bounds.weight = 0;
    if (attempt.hit) delete bounds.low;
    else delete bounds.high;
  }
  const strength = attempt.hit ? -margin : margin + 1;
  bounds.weight += Math.min(1, Math.max(0, 1 + strength / rules.ai.evidenceScale));
}

export function frustration(actor: Character, target: number, round: number, rules: Rules) {
  let score = 0;
  for (const event of actor.memory?.recent ?? []) {
    if (event.target !== target || round - event.round >= rules.ai.quietRounds) continue;
    score = Math.max(0, score + (event.hit ? -rules.ai.relief : 1));
  }
  return score;
}
