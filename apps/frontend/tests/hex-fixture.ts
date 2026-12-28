import { rules } from "../src/lib/hex/config";
import { formation } from "../src/lib/hex/encounters";

// Fixed initiative roll count and positions for scripted dice and targeting scenarios.
export function skirmishRules() {
  const config = structuredClone(rules);
  config.waves = {
    1: formation(["imp", 8, 8], ["brute", 10, 4]),
    2: formation(["imp", 9, 5], ["brute", 6, 8]),
  };
  return config;
}

// Install only inside a fresh Playwright page before mounting combat.
export function installSkirmish() {
  rules.waves = skirmishRules().waves;
}

// Three separated targets in sight, one beyond range, and a fifth behind the wall.
export function missileRules(count = 3) {
  const config = structuredClone(rules);
  config.spells.missile.projectiles = count;
  config.waves[1] = formation(
    ["imp", 8, 8],
    ["brute", 6, 5],
    ["imp", 5, 9],
    ["brute", 11, 0],
    ["imp", 2, 10],
  );
  return config;
}
export function installMissileEncounter(count: number) {
  const config = missileRules(count);
  rules.waves = config.waves;
  rules.spells = config.spells;
}

// Simulate a change to targeting rules after the player has finished aiming.
export function setMissileRange(range: number) {
  rules.spells.missile.range = range;
}

export function installReactionEncounter() {
  rules.waves[1] = formation(["imp", 1, 5], ["brute", 10, 4]);
}
