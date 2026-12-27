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

export function planAction(before: Combat, next: Combat, cinematic = true) {
  const actor = before.actor,
    target = next.lastTarget;
  const heal = actor === target,
    spell = actor === 1 && !heal,
    shot = actor === 2 && !heal;
  const lethal = !next.hp[target];
  const { clip, strike: baseStrike, contact, recovery, reach } = heal ? potion : attacks[actor];
  // Allow the camera to establish the shot before the weapon or spell connects.
  // The clip, damage and reaction still share one contact timestamp.
  const directed = cinematic && !heal;
  const strike = directed ? Math.round(baseStrike * 1.6) : baseStrike;
  const windup = directed
    ? shot
      ? 1400
      : spell
        ? 700
        : 970
    : heal
      ? 0
      : shot
        ? 360
        : spell
          ? 180
          : 320;
  const duration = strike + recovery;
  const impact = windup + Math.round(strike * contact);
  const hit = lethal ? "Death01" : actor === 4 ? "Hit_Knockback" : "Hit_Chest";
  const reaction = heal ? 0 : lethal ? 1300 : hit === "Hit_Knockback" ? 790 : directed ? 680 : 380;
  const retreat = reach ? (directed ? 510 : 300) : 0;
  const pullback = directed ? (shot ? 1480 : spell ? 1100 : 1260) : 0;
  const hold = directed ? (lethal ? 860 : shot ? 510 : 620) : 0;
  const finish = Math.max(windup + duration + retreat, impact + reaction, impact + hold + pullback);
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
    pullback,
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
  if (action.pullback && action.reach) {
    // The weapon hand reaches maximum extension on frame 7 of both UAL swings.
    // Ease into that pose on the damage tick and ease out into the follow-through.
    const pose = action.clip === "Sword_Regular_B" ? 7 / 16 : 7 / 13;
    const contact = action.impact - action.windup;
    const t =
      elapsed <= contact ? elapsed / contact : (elapsed - contact) / (action.strike - contact);
    const eased = t * t * (3 - 2 * t);
    return {
      clip: action.clip,
      progress: elapsed <= contact ? pose * eased : pose + (1 - pose) * eased,
    };
  }
  return { clip: action.clip, progress: elapsed / action.strike };
}
