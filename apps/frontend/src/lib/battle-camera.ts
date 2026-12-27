import type { Action } from "./action";
import { fighters } from "./combat";

const overview = { x: 0, y: 1, z: 0, yaw: 0, lift: 12, width: 14, blend: 0 };

// Zero velocity and acceleration where a move meets a hold.
function ease(time: number) {
  const t = Math.min(1, Math.max(0, time));
  return t * t * t * (10 + t * (6 * t - 15));
}

// End compositions, in arena units. Keep the street on the same side of the
// action. Opposing arcs distinguish a hero's attack from the counterattack.
const shots = [
  { width: 6.9, lift: 2.4, yaw: -0.2, arc: 0.32 }, // Knight: sweep across the sword arm
  { width: 7.6, lift: 5.8, yaw: 0.2, arc: -0.14 }, // Wizard: leave space above the spell
  { width: 8.4, lift: 3, yaw: -0.55, arc: -0.05 }, // Scout: sight down the tracer
  { width: 6.7, lift: 4.7, yaw: 0.18, arc: -0.34 }, // Imp: look down on the lunge
  { width: 7.7, lift: 1.95, yaw: -0.21, arc: 0.14 }, // Brute: low angle on the heavy swing
];

export function battleCamera(action?: Action, ms = 0) {
  if (!action?.pullback || ms <= 0 || ms >= action.finish) return overview;
  const { actor, target, impact, finish, reach, pullback } = action;
  const from = fighters[actor],
    to = fighters[target];
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  const shot = shots[actor];
  const span = reach || distance;
  // Establish the two-shot, then drift from the attacker towards the hit.
  // Finish the drift early in the reaction, leaving a locked frame before the return.
  const blend = ease(ms / (impact - 70)) * ease((finish - ms) / pullback);
  const follow = ease((ms - impact + 720) / 900);
  const center = 1 - span / (2 * distance) + ((follow - 0.5) * (reach ? 0.58 : 0.68)) / distance;
  const endYaw = shot.yaw + shot.arc;
  const projectedSpan = (Math.abs(dx * Math.cos(endYaw) + dz * Math.sin(endYaw)) * span) / distance;
  const width = Math.max(shot.width, projectedSpan + 3.25) + (reach ? 1.15 : 0.8) * (1 - follow);
  return {
    x: (from.x + dx * center) * blend,
    y: overview.y + 0.38 * blend,
    z: (from.z + dz * center) * blend,
    yaw: (shot.yaw + shot.arc * follow) * blend,
    lift: overview.lift + (shot.lift - overview.lift) * blend,
    width: overview.width + (width - overview.width) * blend,
    blend,
  };
}

// The low shots cross the other fighters' silhouettes. Isolate the pair while
// the camera descends, then restore the party with the tactical view.
export function screensAttack(action: Action, index: number) {
  return !!action.pullback && index !== action.actor && index !== action.target;
}
