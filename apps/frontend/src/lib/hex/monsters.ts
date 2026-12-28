import type { Attributes, ClassId } from "./classes";
import type { Defenses } from "./damage";
import type { FeatId, ReactionFeatId } from "./feats";
import type { SpellId } from "./spells";

export type ModelId = ClassId | "imp" | "brute";

// A class supplies defaults. Explicit lists replace inherited abilities, including [].
export interface MonsterDefinition {
  name: string;
  model: ModelId;
  classId?: ClassId;
  defenses?: Defenses;
  baseHP: number;
  attributes: Attributes;
  naturalArmor?: number;
  speed?: number;
  castingAttribute?: keyof Attributes;
  spellcastingProficient?: boolean;
  maxMP?: number;
  spellIds?: SpellId[];
  featIds?: FeatId[];
  reactionFeatIds?: ReactionFeatId[];
}

const definitions = {
  imp: {
    name: "Imp",
    model: "imp",
    baseHP: 11,
    attributes: {
      strength: 10,
      dexterity: 14,
      constitution: 10,
      intelligence: 8,
      wisdom: 9,
      charisma: 6,
    },
  },
  brute: {
    name: "Brute",
    model: "brute",
    baseHP: 18,
    naturalArmor: 2,
    attributes: {
      strength: 16,
      dexterity: 10,
      constitution: 14,
      intelligence: 7,
      wisdom: 10,
      charisma: 7,
    },
  },
} satisfies Record<string, MonsterDefinition>;

export type MonsterId = keyof typeof definitions;
export const monsters: Record<MonsterId, MonsterDefinition> = definitions;
