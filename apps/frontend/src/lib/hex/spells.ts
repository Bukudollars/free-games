// Registry keys are stable action IDs. Class access lives in config.ts.
type Spell = {
  name: string;
  level: 0 | 1;
  ap: number;
  mp: number;
  range: number;
  die: number;
} & (
  | { kind: "healing"; buttonId: string }
  | { kind: "bolt"; damage: "fire" | "radiant" }
  | { kind: "missiles"; projectiles: number; bonus: number; damage: "force" }
);

export const spells = {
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
