import type { FeatId } from "./feats";
import type { SpellId } from "./spells";

export type Attributes = {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
};

export type ClassId = "fighter" | "wizard" | "ranger" | "cleric";

export interface ClassDefinition {
  name: string;
  attributes: Attributes;
  primary: keyof Attributes;
  attack: "melee" | "bolt" | "shot";
  baseHP: number;
  hpPerLevel: number;
  armor: number;
  equipment?: {
    weapon: { name: string; die: number; damageType: string };
    armor: { name: string; ac: number; dexCap: number };
    shield: { name: string; ac: number };
    focus: string;
  };
  castingAttribute?: keyof Attributes;
  channelDivinityCharges?: number;
  spellIds: SpellId[];
  featIds: FeatId[];
}

// Stable IDs identify class templates. Position, initiative and current resources belong to the encounter.
export const classes: Record<ClassId, ClassDefinition> = {
  fighter: {
    name: "Fighter",
    primary: "strength",
    attack: "melee",
    hpPerLevel: 6,
    baseHP: 10,
    armor: 3,
    attributes: {
      strength: 18,
      dexterity: 16,
      constitution: 16,
      intelligence: 10,
      wisdom: 12,
      charisma: 12,
    },
    spellIds: [],
    featIds: ["power"],
  },
  wizard: {
    name: "Mage",
    primary: "intelligence",
    attack: "bolt",
    hpPerLevel: 4,
    baseHP: 6,
    armor: 0,
    attributes: {
      strength: 8,
      dexterity: 12,
      constitution: 12,
      intelligence: 18,
      wisdom: 14,
      charisma: 12,
    },
    castingAttribute: "intelligence",
    spellIds: ["fireBolt", "missile"],
    featIds: [],
  },
  ranger: {
    name: "Ranger",
    primary: "dexterity",
    attack: "shot",
    hpPerLevel: 6,
    baseHP: 10,
    armor: 1,
    attributes: {
      strength: 12,
      dexterity: 18,
      constitution: 14,
      intelligence: 10,
      wisdom: 14,
      charisma: 10,
    },
    spellIds: [],
    featIds: ["aimed"],
  },
  cleric: {
    name: "Cleric",
    primary: "wisdom",
    attack: "melee",
    hpPerLevel: 5,
    baseHP: 8,
    armor: 0,
    attributes: {
      strength: 14,
      dexterity: 10,
      constitution: 14,
      intelligence: 10,
      wisdom: 16,
      charisma: 12,
    },
    castingAttribute: "wisdom",
    equipment: {
      weapon: { name: "Mace", die: 6, damageType: "bludgeoning" },
      armor: { name: "Scale Mail", ac: 14, dexCap: 2 },
      shield: { name: "Shield", ac: 2 },
      focus: "Holy Symbol",
    },
    channelDivinityCharges: 1,
    spellIds: ["divine", "heal", "cure"],
    featIds: [],
  },
};
