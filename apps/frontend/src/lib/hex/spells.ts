import { attributeNames } from "./character";
import type { Attributes } from "./classes";
import type { DamageType } from "./damage";

export const elements = ["acid", "cold", "fire", "lightning", "poison", "thunder"] as const;
export type Element = (typeof elements)[number];
// Registry keys are stable action IDs. Class access lives in config.ts.
type Spell = {
  name: string;
  level: 0 | 1;
  ap: number;
  mp: number;
  range: number;
  die?: number;
  turns?: number;
  slow?: number;
  accuracy?: number;
  limit?: number;
  ac?: number;
} & (
  | { kind: "strike"; melee: boolean; damage: DamageType; dice?: number; detail: string }
  | { kind: "save"; saveAttribute: keyof Attributes; damage: DamageType; detail: string }
  | { kind: "support" | "teleport"; detail: string }
  | { kind: "healing"; buttonId: string }
  | { kind: "bolt"; damage: DamageType }
  | {
      kind: "cone";
      saveAttribute: keyof Attributes;
      dice: number;
      damage: DamageType;
      friendlyFire: boolean;
    }
  | { kind: "missiles"; projectiles: number; bonus: number; damage: "force" }
);

export const spells = {
  frostBolt: {
    name: "Frost Bolt",
    kind: "strike",
    melee: false,
    damage: "cold",
    level: 0,
    ap: 2,
    mp: 0,
    range: 6,
    die: 4,
    turns: 1,
    slow: 1,
    detail: "On hit, −1 speed for one turn",
  },
  shockingGrasp: {
    name: "Shocking Grasp",
    kind: "strike",
    melee: true,
    damage: "lightning",
    level: 0,
    ap: 2,
    mp: 0,
    range: 1,
    die: 6,
    turns: 1,
    detail: "On hit, prevent reactions for one turn",
  },
  chromaticOrb: {
    name: "Chromatic Orb",
    kind: "strike",
    melee: false,
    damage: "acid",
    level: 1,
    ap: 2,
    mp: 3,
    range: 7,
    die: 8,
    dice: 3,
    detail: "Choose an element before casting",
  },
  blinkStep: {
    name: "Blink Step",
    kind: "teleport",
    level: 1,
    ap: 1,
    mp: 3,
    range: 3,
    detail: "Teleport to a visible, open hex",
  },
  sacredFlame: {
    name: "Sacred Flame",
    kind: "save",
    saveAttribute: "dexterity",
    damage: "radiant",
    level: 0,
    ap: 2,
    mp: 0,
    range: 6,
    die: 4,
    detail: "No attack penalty",
  },
  resistance: {
    name: "Resistance",
    kind: "support",
    level: 0,
    ap: 1,
    mp: 0,
    range: 4,
    die: 4,
    detail: "+1d4 on an ally’s next save",
  },
  guidingBolt: {
    name: "Guiding Bolt",
    kind: "strike",
    melee: false,
    damage: "radiant",
    level: 1,
    ap: 2,
    mp: 3,
    range: 8,
    die: 6,
    dice: 3,
    accuracy: 2,
    detail: "On hit, +2 to the next attack against this target",
  },
  inflictWounds: {
    name: "Inflict Wounds",
    kind: "strike",
    melee: true,
    damage: "necrotic",
    level: 1,
    ap: 2,
    mp: 3,
    range: 1,
    die: 10,
    dice: 3,
    detail: "Melee spell attack",
  },
  bless: {
    name: "Bless",
    kind: "support",
    level: 1,
    ap: 2,
    mp: 3,
    range: 6,
    die: 4,
    limit: 3,
    turns: 3,
    detail: "Up to three allies · +1d4 to attacks and saves for three turns",
  },
  shieldOfFaith: {
    name: "Shield of Faith",
    kind: "support",
    level: 1,
    ap: 1,
    mp: 2,
    range: 6,
    ac: 2,
    turns: 3,
    detail: "+2 AC for three turns",
  },
  fireBolt: {
    kind: "bolt",
    name: "Fire Bolt",
    level: 0,
    ap: 2,
    mp: 0,
    range: 8,
    die: 6,
    damage: "fire",
  },
  divine: {
    kind: "bolt",
    name: "Divine Bolt",
    level: 0,
    ap: 2,
    mp: 0,
    range: 8,
    die: 6,
    damage: "radiant",
  },
  missile: {
    kind: "missiles",
    projectiles: 3,
    name: "Magic Missile",
    level: 1,
    ap: 2,
    mp: 3,
    range: 8,
    die: 4,
    bonus: 1,
    damage: "force",
  },
  burningHands: {
    kind: "cone",
    saveAttribute: "dexterity",
    name: "Burning Hands",
    level: 1,
    ap: 2,
    mp: 3,
    range: 3,
    die: 6,
    dice: 3,
    damage: "fire",
    friendlyFire: true,
  },
  heal: {
    kind: "healing",
    buttonId: "healing-word",
    name: "Healing Word",
    level: 1,
    ap: 1,
    mp: 3,
    range: 6,
    die: 4,
  },
  cure: {
    kind: "healing",
    buttonId: "cure-wounds",
    name: "Cure Wounds",
    level: 1,
    ap: 2,
    mp: 3,
    range: 1,
    die: 8,
  },
} satisfies Record<string, Spell>;

export type SpellId = keyof typeof spells;
export type HealingId = {
  [K in SpellId]: (typeof spells)[K]["kind"] extends "healing" ? K : never;
}[SpellId];

export function isSpell(id?: string | null): id is SpellId {
  return !!id && Object.hasOwn(spells, id);
}
export function isHealing(id?: string | null): id is HealingId {
  return isSpell(id) && spells[id].kind === "healing";
}

export function isSupport(id?: string | null): id is "resistance" | "bless" | "shieldOfFaith" {
  return isSpell(id) && spells[id].kind === "support";
}
export function spellDetail(
  id: SpellId,
  registry: typeof spells,
  caster: { castingModifier: number | undefined; cantripDice: number; spellSaveDC?: number },
) {
  const spell = registry[id];
  switch (spell.kind) {
    case "support":
    case "teleport":
      return spell.detail;
    case "healing":
      return `Heal 1d${spell.die} + ${caster.castingModifier} HP`;
    case "missiles":
      return `${spell.projectiles} automatic hits · 1d${spell.die}+${spell.bonus} force per missile`;
    case "cone":
      return `${spell.dice}d${spell.die} ${spell.damage} · Cone · ${attributeNames[spell.saveAttribute]} save DC ${caster.spellSaveDC} · Hits allies`;
    case "save":
      return `${caster.cantripDice}d${spell.die} ${spell.damage} · ${attributeNames[spell.saveAttribute]} save · ${spell.detail} · DC ${caster.spellSaveDC}`;
    case "strike":
      return `${"dice" in spell ? spell.dice : caster.cantripDice}d${spell.die} ${id === "chromaticOrb" ? "elemental" : spell.damage} · ${spell.detail}`;
    case "bolt":
      return `${caster.cantripDice}d${spell.die} ${spell.damage} · Cantrip`;
  }
}
