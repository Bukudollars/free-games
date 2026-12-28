import { compactArena, rules } from "../src/lib/hex/config";
import { formation } from "../src/lib/hex/encounters";

// Fixed initiative roll count and positions for scripted dice and targeting scenarios.
export function skirmishRules() {
  const config = structuredClone({ ...rules, ...compactArena });
  config.waves = {
    1: formation(["imp", 8, 8], ["brute", 10, 4]),
    2: formation(["imp", 9, 5], ["brute", 6, 8]),
  };
  return config;
}

// Install only inside a fresh Playwright page before mounting combat.
export function installSkirmish(scenario?: string) {
  Object.assign(rules, compactArena, { waves: skirmishRules().waves });
  // Keep the intended hit recipients in range for scripted healing and gear checks.
  if (scenario === "cleric") {
    rules.monsters.imp.speed = 1;
    rules.waves[1][1].cell = [5, 9];
  }
  if (scenario === "ranger") {
    rules.monsters.brute.speed = 1;
    rules.waves[1][2].cell = [6, 2];
  }
  // Keep the scripted fallen-Fighter battle's hit sequence stable across both waves.
  if (scenario === "recovery") rules.classes.ranger.passiveFeatIds = [];
  if (scenario === "fighter" || scenario === "recovery") {
    // Keep the Brute focused on the adjacent Fighter through the scripted defeat.
    rules.monsters.brute.attributes.intelligence = 3;
    rules.monsters.imp.speed = 1;
    rules.monsters.brute.speed = 2;
    rules.waves[2] = formation(["imp", 5, 3], ["brute", 5, 9]);
  }
}

// Three separated targets in sight, one beyond range, and a fifth behind the wall.
export function missileRules(count = 3) {
  const config = structuredClone({ ...rules, ...compactArena });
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
  Object.assign(rules, compactArena);
  rules.waves = config.waves;
  rules.spells = config.spells;
}

// Simulate a change to targeting rules after the player has finished aiming.
export function setMissileRange(range: number) {
  rules.spells.missile.range = range;
}

export function installReactionEncounter() {
  rules.monsters.imp.speed = 0;
  Object.assign(rules, compactArena);
  rules.waves[1] = formation(["imp", 1, 5], ["brute", 10, 4]);
}

export function installStrikeEncounter() {
  Object.assign(rules, compactArena);
  rules.waves[1] = formation(["imp", 1, 5], ["brute", 10, 4]);
  rules.waves[1][3].cell = [0, 8];
}
