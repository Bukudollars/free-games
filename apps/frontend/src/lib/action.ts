import type { Combat } from "./combat";

// Durations are in milliseconds. Contact is the fraction of the strike at full extension.
export const attacks = [
  { clip: "Sword_Regular_A", strike: 440, contact: 0.5, recovery: 570, reach: 2 },
  { clip: "Spell_Simple_Shoot", strike: 600, contact: 0.8, recovery: 0, reach: 0 },
  { clip: "Pistol_Shoot", strike: 540, contact: 0.2, recovery: 0, reach: 0 },
  { clip: "Sword_Regular_B", strike: 490, contact: 0.5, recovery: 490, reach: 1.55 },
  { clip: "Sword_Regular_A", strike: 560, contact: 0.5, recovery: 600, reach: 1.9 },
] as const;
const potion = { clip: "Consume", strike: 1200, contact: 0.5, recovery: 0, reach: 0 };

export function planAction(before: Combat, next: Combat) {
  const actor = before.actor,
    target = next.lastTarget;
  const heal = actor === target,
    spell = actor === 1 && !heal,
    shot = actor === 2 && !heal;
  const lethal = !next.hp[target];
  const { clip, strike, contact, recovery, reach } = heal ? potion : attacks[actor];
  const windup = heal ? 0 : shot ? 360 : spell ? 180 : 320;
  const duration = strike + recovery;
  const impact = windup + Math.round(strike * contact);
  const hit = lethal ? "Death01" : actor === 4 ? "Hit_Knockback" : "Hit_Chest";
  const reaction = heal ? 0 : lethal ? 1300 : hit === "Hit_Knockback" ? 790 : 380;
  const retreat = reach ? 300 : 0;
  const finish = Math.max(windup + duration + retreat, impact + reaction);
  return {
    actor,
    target,
    heal,
    spell,
    shot,
    lethal,
    clip,
    windup,
    duration,
    impact,
    reaction,
    retreat,
    finish,
    strike,
    recovery,
    hit,
    reach,
  };
}
export type Action = ReturnType<typeof planAction>;

export function strikeFrame(action: Action, ms: number) {
  const elapsed = ms - action.windup;
  if (action.recovery && elapsed >= action.strike) {
    return { clip: `${action.clip}_Rec`, progress: (elapsed - action.strike) / action.recovery };
  }
  return { clip: action.clip, progress: elapsed / action.strike };
}
