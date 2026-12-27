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
