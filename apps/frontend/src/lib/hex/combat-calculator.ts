import { armorClass, type Character } from "./character";
import type { Rules } from "./config";
export type Ability = "attack" | "power" | "aimed";
export type Random = () => number;
export const die = (random: Random, sides: number) => 1 + Math.floor(random() * sides);
const degrees = ["Critical failure", "Failure", "Success", "Critical success"] as const;
export function attackPenalty(unit: Character, config: Rules) {
  return config.penalties[Math.min(unit.attacks, config.penalties.length - 1)];
}
export function calculateAttack(
  attacker: Character,
  target: Character,
  config: Rules,
  random: Random,
  ability: Ability = "attack",
) {
  const roll = die(random, 20);
  const penalty = attackPenalty(attacker, config);
  const aimBonus = ability === "aimed" ? config.aimedShotBonus : 0;
  const total = roll + attacker.attackBonus + aimBonus - penalty;
  const margin = total - armorClass(target);
  let degree =
    margin >= config.criticalMargin
      ? 3
      : margin >= 0
        ? 2
        : margin <= -config.criticalMargin
          ? 0
          : 1;
  if (roll === 20) degree = Math.min(3, degree + 1);
  if (roll === 1) degree = Math.max(0, degree - 1);
  const dice =
    degree >= 2
      ? Array.from({ length: ability === "power" ? 2 : 1 }, () => die(random, attacker.weaponDie))
      : [];
  const damageRoll = dice.reduce((sum, value) => sum + value, 0);
  const damage = damageRoll
    ? Math.max(1, damageRoll + attacker.damageBonus) * (degree === 3 ? 2 : 1)
    : 0;
  return { roll, aimBonus, penalty, total, degree: degrees[degree], damageRoll, dice, damage };
}
