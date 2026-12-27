import { armorClass, type Character } from "./character";
import type { Rules } from "./config";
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
) {
  const roll = die(random, 20);
  const penalty = attackPenalty(attacker, config);
  const total = roll + attacker.attackBonus - penalty;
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
  const damageRoll = degree >= 2 ? die(random, attacker.weaponDie) : 0;
  const damage = damageRoll
    ? Math.max(1, damageRoll + attacker.damageBonus) * (degree === 3 ? 2 : 1)
    : 0;
  return { roll, penalty, total, degree: degrees[degree], damageRoll, damage };
}
