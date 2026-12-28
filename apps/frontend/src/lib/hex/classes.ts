import type { Defenses } from "./damage";
import type { EquipmentTraining, Loadout } from "./equipment";
import type { FeatId, PassiveFeatId, ReactionFeatId, SelfFeatId } from "./feats";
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

export interface ClassDefinition extends EquipmentTraining {
  name: string;
  attributes: Attributes;
  primary: keyof Attributes;
  saveProficiencies: (keyof Attributes)[];
  defenses?: Defenses;
  baseHP: number;
  hpPerLevel: number;
  equipment: Loadout;
  castingAttribute?: keyof Attributes;
  spellcastingProficient: boolean;
  selfFeatIds?: SelfFeatId[];
  flurry?: [number, number, number];
  huntPrey?: { ap: number; range: number };
  channelDivinityCharges?: number;
  spellIds: SpellId[];
  featIds: FeatId[];
  passiveFeatIds?: PassiveFeatId[];
  reactionFeatIds?: ReactionFeatId[];
}

// Stable IDs identify class templates. Position, initiative and current resources belong to the encounter.
export const classes: Record<ClassId, ClassDefinition> = {
  fighter: {
    name: "Fighter",
    spellcastingProficient: false,
    saveProficiencies: ["strength", "constitution"],
    armorProficiencies: ["light", "medium", "heavy"],
    shieldProficient: true,
    weaponProficiencies: ["simple", "martial"],
    primary: "strength",
    hpPerLevel: 6,
    baseHP: 10,
    equipment: {
      weapon: "longsword",
      secondary: { weapon: "greatsword" },
      armor: "chainMail",
      shield: "shield",
      gear: ["handaxes", "explorerPack"],
    },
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
    passiveFeatIds: ["dueling"],
    reactionFeatIds: ["reactiveStrike", "shieldBlock"],
    selfFeatIds: ["secondWind"],
  },
  wizard: {
    name: "Wizard",
    spellcastingProficient: true,
    saveProficiencies: ["intelligence", "wisdom"],
    armorProficiencies: [],
    shieldProficient: false,
    weaponProficiencies: ["quarterstaff", "crossbow"],
    primary: "intelligence",
    hpPerLevel: 4,
    baseHP: 6,
    equipment: {
      weapon: "quarterstaff",
      gear: ["spellbook", "scholarPack"],
    },
    attributes: {
      strength: 8,
      dexterity: 12,
      constitution: 12,
      intelligence: 18,
      wisdom: 14,
      charisma: 12,
    },
    castingAttribute: "intelligence",
    spellIds: [
      "fireBolt",
      "missile",
      "burningHands",
      "frostBolt",
      "shockingGrasp",
      "chromaticOrb",
      "blinkStep",
    ],
    featIds: [],
  },
  ranger: {
    name: "Ranger",
    flurry: [0, 3, 6],
    huntPrey: { ap: 1, range: 12 },
    spellcastingProficient: false,
    saveProficiencies: ["strength", "dexterity"],
    armorProficiencies: ["light", "medium"],
    shieldProficient: true,
    weaponProficiencies: ["simple", "martial"],
    primary: "dexterity",
    hpPerLevel: 6,
    baseHP: 10,
    equipment: {
      weapon: "longbow",
      secondary: { weapon: "shortsword", offHand: "shortsword" },
      armor: "leather",
      gear: ["quiver", "shortswords", "explorerPack"],
    },
    attributes: {
      strength: 12,
      dexterity: 18,
      constitution: 14,
      intelligence: 10,
      wisdom: 14,
      charisma: 10,
    },
    spellIds: [],
    featIds: ["aimed", "huntedShot"],
    passiveFeatIds: ["archery"],
  },
  cleric: {
    name: "Cleric",
    spellcastingProficient: true,
    saveProficiencies: ["wisdom", "charisma"],
    armorProficiencies: ["light", "medium"],
    shieldProficient: true,
    weaponProficiencies: ["simple"],
    primary: "wisdom",
    hpPerLevel: 5,
    baseHP: 8,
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
      weapon: "mace",
      secondary: { weapon: "crossbow" },
      armor: "scaleMail",
      shield: "shield",
      gear: ["holySymbol"],
    },
    channelDivinityCharges: 1,
    spellIds: [
      "divine",
      "heal",
      "cure",
      "sacredFlame",
      "resistance",
      "guidingBolt",
      "bless",
      "shieldOfFaith",
      "inflictWounds",
    ],
    featIds: [],
  },
};
