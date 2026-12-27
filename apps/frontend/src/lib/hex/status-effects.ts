import type { Character } from "./character";
import type { Rules } from "./config";
import type { SpellId } from "./spells";

const descriptions = {
  frostBolt: (n: number) => `Slowed · −${n} speed`,
  shockingGrasp: () => "Reactions disabled",
  guidingBolt: (n: number) => `+${n} to the next attack roll against this unit`,
  resistance: (n: number) => `+1d${n} on the next save`,
  bless: (n: number) => `+1d${n} on attacks and saves`,
  shieldOfFaith: (n: number) => `+${n} AC`,
};
type StatusId = keyof typeof descriptions;
type Effect = { source: number; value: number; turns?: number };
export type Effects = Partial<Record<StatusId, Effect>>;
const ids = Object.keys(descriptions) as StatusId[];

export function allowsEffect(target: Character, id: SpellId) {
  if (!(id in descriptions)) return true;
  if (target.effects[id as StatusId]) return false;
  return !(
    (id === "bless" && target.effects.resistance) ||
    (id === "resistance" && target.effects.bless)
  );
}

export function applyEffect(target: Character, source: Character, id: StatusId, rules: Rules) {
  if (!allowsEffect(target, id)) return false;
  const spell = rules.spells[id];
  const value =
    "slow" in spell
      ? Math.min(target.speed, spell.slow)
      : "accuracy" in spell
        ? spell.accuracy
        : "ac" in spell
          ? spell.ac
          : "die" in spell && spell.kind === "support"
            ? spell.die
            : 1;
  if (id === "frostBolt") target.speed -= value;
  target.effects[id] = {
    source: source.id,
    value,
    turns: "turns" in spell ? spell.turns : undefined,
  };
  return true;
}

export function removeEffect(unit: Character, id: StatusId) {
  const effect = unit.effects[id];
  if (!effect) return false;
  if (id === "frostBolt") unit.speed += effect.value;
  delete unit.effects[id];
  return true;
}

export function clearEffects(unit: Character) {
  for (const id of ids) removeEffect(unit, id);
}

export function endTurnEffects(unit: Character) {
  return ids.filter((id) => {
    const effect = unit.effects[id];
    return effect?.turns !== undefined && --effect.turns === 0 && removeEffect(unit, id);
  });
}

export function statusDetails(unit: Character, rules: Rules, units: readonly Character[]) {
  return ids.flatMap((id) => {
    const effect = unit.effects[id];
    if (!effect) return [];
    const remaining =
      effect.turns === undefined
        ? ""
        : ` · ${effect.turns} turn${effect.turns === 1 ? "" : "s"} left`;
    const source = units.find((u) => u.id === effect.source)?.name;
    return [
      {
        id,
        helpful: rules.spells[id].kind === "support",
        text: `${rules.spells[id].name}${source ? ` from ${source}` : ""} · ${descriptions[id](effect.value)}${remaining}`,
      },
    ];
  });
}
