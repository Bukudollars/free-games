// The registry key is the stable action ID for both direct and move-to attacks.
type WeaponFeat = {
  name: string;
  weapon: "melee" | "shot";
  ap: number;
  accuracyBonus: number;
  extraWeaponDice: number;
  attackSteps: number;
  ignoresPartialCover: boolean;
};

export const feats = {
  power: {
    name: "Power Attack",
    weapon: "melee",
    ap: 2,
    accuracyBonus: 0,
    extraWeaponDice: 1,
    attackSteps: 2,
    ignoresPartialCover: false,
  },
  huntedShot: {
    name: "Hunted Shot",
    weapon: "shot",
    ap: 1,
    accuracyBonus: 0,
    extraWeaponDice: 0,
    attackSteps: 1,
    ignoresPartialCover: false,
  },
  aimed: {
    name: "Aimed Shot",
    weapon: "shot",
    ap: 2,
    accuracyBonus: 2,
    extraWeaponDice: 0,
    attackSteps: 1,
    ignoresPartialCover: true,
  },
} satisfies Record<string, WeaponFeat>;

export type FeatId = keyof typeof feats;
export function isFeat(id?: string): id is FeatId {
  return id !== undefined && Object.hasOwn(feats, id);
}

export const passiveFeats = {
  archery: { name: "Archery", accuracyBonus: 2 },
  dueling: { name: "Dueling", damageBonus: 2 },
};
export type PassiveFeatId = keyof typeof passiveFeats;

export const reactionFeats = {
  reactiveStrike: "Reactive Strike",
  shieldBlock: "Shield Block",
};
export type ReactionFeatId = keyof typeof reactionFeats;

export const selfFeats = {
  secondWind: { name: "Second Wind", ap: 1, die: 10, charges: 1 },
};
export type SelfFeatId = keyof typeof selfFeats;
