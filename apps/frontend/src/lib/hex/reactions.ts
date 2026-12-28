import type { Character } from "./character";
import type { ReactionFeatId } from "./feats";

export function reactionStatus(unit: Character) {
  if (!unit.hp) return "Defeated";
  if (unit.effects.shockingGrasp) return "Disabled";
  return unit.reactionAvailable ? "Ready" : "Spent";
}

export function equippedForReaction(unit: Character, id: ReactionFeatId) {
  return id === "shieldBlock" ? !!unit.equipment?.shield : unit.attack === "melee";
}

export function canReact(unit: Character, id: ReactionFeatId) {
  return (
    unit.reactionFeatIds.includes(id) &&
    reactionStatus(unit) === "Ready" &&
    equippedForReaction(unit, id)
  );
}

export type ReactionPrompt = {
  type: "reaction";
  reactor: Character;
  opponent: Character;
} & (
  | { id: "reactiveStrike"; hit: number; critical: number; min: number; max: number }
  | { id: "shieldBlock"; damage: number; reductionDie: number }
);
