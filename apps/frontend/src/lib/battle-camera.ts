import type { Action } from "./action";
import { fighters } from "./combat";

function ease(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// Sample the combat clock so a slow frame or a restart can't leave a pending camera move.
export function battleCamera(action?: Action, ms = 0) {
  if (!action || action.heal || ms <= 0 || ms >= action.finish)
    return { x: 0, y: 1, z: 0, yaw: 0, lift: 12, width: 14, blend: 0 };
  const { actor, target, impact, finish, reach, windup, shot } = action;
  const from = fighters[actor],
    to = fighters[target];
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  const enter = ease(ms / (impact * 0.85));
  const exit = ease((finish - ms) / Math.min(500, (finish - impact) * 0.78));
  const blend = enter * exit;
  const hit = ease((ms - impact + 65) / 95) * ease((impact + 230 - ms) / 200);
  // Track the closing distance in melee. Keep the firing line visible until the shot.
  const flight = ease((ms - windup) / (impact - windup));
  const follow = shot ? ease((ms - impact + 60) / 215) : flight;
  const focus = reach
    ? 1 - (reach * 0.48) / distance
    : shot
      ? 0.5 + 0.5 * follow
      : 0.22 + 0.78 * follow;
  const width = reach ? 7.8 : shot ? distance + 3 - (distance - 4) * follow : 8.5 - 1.6 * follow;
  // Stay on the street side of the action, with a small arc through contact.
  const yaw = Math.atan(dz / dx) * 0.6 + Math.sign(dx) * (0.32 * ease(ms / finish) - 0.14);
  return {
    x: (from.x + dx * focus) * blend,
    y: 1 + (0.28 + 0.08 * hit) * blend,
    z: (from.z + dz * focus) * blend,
    yaw: yaw * blend,
    lift: 12 - (shot ? 7 : 8) * blend,
    width: 14 + (width - 14 - 0.48 * hit) * blend,
    blend,
  };
}
