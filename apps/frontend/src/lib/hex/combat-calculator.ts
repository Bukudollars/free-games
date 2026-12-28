import { armorClass, type Character } from "./character";
import type { Rules } from "./config";
import { typedDamage } from "./damage";
import { type FeatId, isFeat } from "./feats";
import { type Element, isSpell, type SpellId } from "./spells";
export type Ability = "attack" | FeatId | SpellId;
export type Random = () => number;
export const die = (random: Random, sides: number) => 1 + Math.floor(random() * sides);
const degrees = ["Critical failure", "Failure", "Success", "Critical success"] as const;
export function attackPenalty(unit: Character, config: Rules, weaponTargetId?: number) {
  const flurry = unit.classId && config.classes[unit.classId].flurry;
  const penalties =
    flurry && weaponTargetId !== undefined && unit.preyId === weaponTargetId
      ? flurry
      : config.penalties;
  return penalties[Math.min(unit.attacks, penalties.length - 1)];
}
// Determine the roll from the selected action, even when the caster holds a melee weapon.
export function isRangedAttack(unit: Character, ability: Ability, config: Rules) {
  if (isSpell(ability)) {
    const spell = config.spells[ability];
    return spell.kind === "bolt" || (spell.kind === "strike" && !spell.melee);
  }
  if (isFeat(ability)) return config.feats[ability].weapon === "shot";
  return unit.attack === "shot";
}
export function totalAttackPenalty(
  unit: Character,
  ability: Ability,
  config: Rules,
  threatPenalty: number,
  targetId?: number,
) {
  const penalty = attackPenalty(unit, config, isSpell(ability) ? undefined : targetId);
  const adjacentPenalty = isRangedAttack(unit, ability, config) ? threatPenalty : 0;
  return { penalty, adjacentPenalty, total: penalty + adjacentPenalty };
}
function outcome(roll: number, margin: number, config: Rules) {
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
  return degree;
}
export function basicSave(
  random: Random,
  bonus: number,
  dc: number,
  damage: number,
  config: Rules,
) {
  const roll = die(random, 20);
  const degree = outcome(roll, roll + bonus - dc, config);
  return { roll, degree: degrees[degree], damage: Math.floor(damage * [2, 1, 0.5, 0][degree]) };
}
export function attackStats(
  attacker: Character,
  target: Pick<Character, "id" | "ac" | "raisedShieldBonus" | "effects">,
  config: Rules,
  ability: Ability,
  bonus: number,
  threatPenalty: number,
) {
  const { penalty, adjacentPenalty, total } = totalAttackPenalty(
    attacker,
    ability,
    config,
    threatPenalty,
    target.id,
  );
  const feat = isFeat(ability) ? config.feats[ability] : undefined;
  const aimBonus = feat?.accuracyBonus ?? 0;
  const spell = isSpell(ability) ? config.spells[ability] : undefined;
  const bolt = spell?.kind === "bolt" || spell?.kind === "strike" ? spell : undefined;
  const attackBonus =
    (target.effects.guidingBolt?.value ?? 0) +
    (bolt
      ? (attacker.spellAttackBonus ?? attacker.attackBonus - attacker.archeryBonus)
      : attacker.attackBonus);
  const damageBonus = bolt ? 0 : attacker.damageBonus;
  const weaponDie = bolt?.die ?? attacker.weaponDie;
  const modifier = attackBonus + aimBonus - total;
  const ac = armorClass(target) + bonus;
  const count =
    (bolt ? ("dice" in bolt ? bolt.dice : attacker.cantripDice) : attacker.weaponDice) +
    (feat?.extraWeaponDice ?? 0);
  return {
    penalty,
    adjacentPenalty,
    attackBonus,
    damageBonus,
    weaponDie,
    aimBonus,
    modifier,
    ac,
    count,
    attackSteps: feat?.attackSteps ?? 1,
    degree: (roll: number, extra = 0) => outcome(roll, roll + modifier + extra - ac, config),
  };
}
export function previewAttack(
  attacker: Character,
  target: Pick<Character, "id" | "ac" | "raisedShieldBonus" | "effects" | "defenses">,
  config: Rules,
  ability: Ability,
  bonus: number,
  threatPenalty: number,
  element?: Element,
) {
  const stats = attackStats(attacker, target, config, ability, bonus, threatPenalty);
  const spell = isSpell(ability) ? config.spells[ability] : undefined;
  const type =
    ability === "chromaticOrb"
      ? element
      : spell && "damage" in spell
        ? spell.damage
        : attacker.equipment?.weapon.damageType;
  const adjusted = (amount: number) => (type ? typedDamage(amount, type, target.defenses) : amount);
  if (ability === "missile") {
    const { die, bonus, projectiles } = config.spells.missile;
    return {
      ...stats,
      hit: 100,
      critical: 0,
      min: adjusted(projectiles * (1 + bonus)),
      max: adjusted(projectiles * (die + bonus)),
    };
  }
  let hit = 0,
    critical = 0;
  for (let roll = 1; roll <= 20; roll++) {
    const sides = attacker.effects.bless?.value ?? 0;
    for (let extra = sides ? 1 : 0; extra <= sides; extra++) {
      const degree = stats.degree(roll, extra);
      if (degree >= 2) hit += 5 / (sides || 1);
      if (degree === 3) critical += 5 / (sides || 1);
    }
  }
  const min = Math.max(1, stats.count + stats.damageBonus);
  const max = Math.max(1, stats.count * stats.weaponDie + stats.damageBonus);
  return { ...stats, hit, critical, min: adjusted(min), max: adjusted(max) };
}
export function calculateAttack(
  attacker: Character,
  target: Character,
  config: Rules,
  random: Random,
  ability: Ability = "attack",
  stats = attackStats(attacker, target, config, ability, 0, 0),
) {
  const roll = die(random, 20);
  const { penalty, aimBonus } = stats;
  const blessing = attacker.effects.bless ? die(random, attacker.effects.bless.value) : 0;
  const total = roll + stats.modifier + blessing;
  const degree = stats.degree(roll, blessing);
  const dice =
    degree >= 2 ? Array.from({ length: stats.count }, () => die(random, stats.weaponDie)) : [];
  const damageRoll = dice.reduce((sum, value) => sum + value, 0);
  const damage = damageRoll
    ? Math.max(1, damageRoll + stats.damageBonus) * (degree === 3 ? 2 : 1)
    : 0;
  return {
    roll,
    blessing,
    aimBonus,
    penalty,
    total,
    degree: degrees[degree],
    damageRoll,
    dice,
    damage,
  };
}
