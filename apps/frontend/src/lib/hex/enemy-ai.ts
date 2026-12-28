import type { Character } from "./character";
import { type Ability, previewAttack } from "./combat-calculator";
import type { CombatManager, Command } from "./combat-manager";
import { sight } from "./cover";
import { equipmentAC } from "./equipment";
import { isFeat } from "./feats";
import { distance } from "./hex-grid";
import { isHealing, isSpell, isSupport } from "./spells";

// Keep combatants intact while excluding hidden AC and temporary AC bonuses.
function estimatedTarget(target: Character, baseAC: number): Character {
  return {
    ...target,
    ac: target.equipment ? equipmentAC(target.equipment, 0, baseAC) : baseAC,
    raisedShieldBonus: 0,
    effects: { ...target.effects, shieldOfFaith: undefined },
  };
}

// Compare one approach per target and attack range, then estimate basic
// follow-ups on that target. Replan after every command, including movement.
function attackPlan(game: CombatManager) {
  const actor = game.active;
  const { attackCost, moveCost, feats, spells } = game.config;
  let best: { damage: number; steps: number; hit: number; command: Command } | undefined;
  const options: Ability[] = [...actor.featIds, "attack", ...actor.spellIds];
  for (const target of game.turns.order) {
    if (target.player === actor.player) continue;
    const estimate = estimatedTarget(target, game.config.baseAC);
    for (const first of options) {
      const feat = isFeat(first) ? feats[first] : undefined;
      const spell = isSpell(first) ? spells[first] : undefined;
      if (feat && feat.weapon !== actor.attack) continue;
      if (
        spell &&
        (first === "chromaticOrb" || !["bolt", "strike", "missiles"].includes(spell.kind))
      )
        continue;
      const path = game.approach(target, spell?.range ?? actor.range);
      if (!path || (path.length && actor.speed <= 0)) continue;
      const from = path.at(-1) ?? actor.tile;
      const openingCost = spell?.ap ?? feat?.ap ?? attackCost;
      let ap = actor.ap - (path.length ? Math.ceil(path.length / actor.speed) * moveCost : 0);
      if (ap < openingCost || (spell && !game.targets(first, from).includes(target))) continue;
      const threat = game.threatPenalty(actor, from);
      let attacks = actor.attacks;
      let damage = 0;
      let hit = 0;
      for (let i = 0; i < actor.maxAP; i++) {
        const type = i === 0 ? first : "attack";
        const cost = i === 0 ? openingCost : attackCost;
        if (i > 0 && distance(from, target.tile) > actor.range) break;
        if (cost > ap) break;
        const line = sight(game.grid, actor, target, game.config, type, from);
        if (line.cover === "full") break;
        const stats = previewAttack(
          { ...actor, attacks },
          i === 0
            ? estimate
            : { ...estimate, effects: { ...estimate.effects, guidingBolt: undefined } },
          game.config,
          type,
          line.bonus,
          threat,
        );
        if (i === 0) hit = stats.hit;
        // Hit probability already includes crits. Count their extra damage once.
        damage += ((stats.min + stats.max) * (stats.hit + stats.critical)) / 200;
        if (type !== "missile") attacks += stats.attackSteps;
        ap -= cost;
      }
      if (
        damage <= 0 ||
        (best && (best.damage > damage || (best.damage === damage && best.steps <= path.length)))
      )
        continue;
      best = {
        damage,
        steps: path.length,
        hit,
        command: path.length
          ? { type: "move", tile: path[Math.min(actor.speed, path.length) - 1] }
          : first === "missile"
            ? game.focusedMissiles(target)
            : { type: first, tile: target.tile },
      };
    }
  }
  return best;
}

function basicPlan(game: CombatManager) {
  const target = game.targets()[0];
  if (!target) return;
  return {
    hit: game.preview(estimatedTarget(target, game.config.baseAC)).stats?.hit ?? 0,
    command: { type: "attack", tile: target.tile } as const,
  };
}

export function enemyAction(game: CombatManager): Command {
  const actor = game.active;
  if (game.potionHealingLimit && actor.hp <= actor.maxHP * game.config.enemyPotionThreshold)
    return { type: "potion" };
  // Use the same AP, mana, equipment and targeting checks as player actions.
  for (const type of actor.spellIds) {
    if (!isHealing(type)) continue;
    const ally = game.targets(type).find((u) => u.hp <= u.maxHP / 2);
    if (ally) return { type, tile: ally.tile };
  }
  const tactical = actor.attributes.intelligence >= 4;
  const priorities = tactical ? actor.spellIds : [...actor.featIds, ...actor.spellIds];
  for (const type of priorities) {
    if (tactical) {
      if (type !== "burningHands" && type !== "sacredFlame") continue;
    } else if (isHealing(type) || isSupport(type) || type === "chromaticOrb") continue;
    const foe = game.targets(type)[0];
    if (foe) return type === "missile" ? game.focusedMissiles(foe) : { type, tile: foe.tile };
  }
  const plan = tactical ? attackPlan(game) : basicPlan(game);
  // Spend the last action on directional shelter when a heavily penalized
  // attack is unlikely to hit and a ranged opponent threatens this position.
  if (actor.ap === game.config.coverCost && (!plan || (actor.attacks > 0 && plan.hit <= 25))) {
    const sources = game.coverSources();
    if (sources.length)
      for (const hero of game.turns.order) {
        const bolt = hero.spellIds.find((id) => game.config.spells[id].kind === "bolt");
        if (
          hero.player === actor.player ||
          (hero.attack === "melee" && !bolt) ||
          distance(hero.tile, actor.tile) > (bolt ? game.config.spells[bolt].range : hero.range)
        )
          continue;
        const line = sight(game.grid, hero, actor, game.config, bolt ?? "attack");
        if (line.cover === "partial" && line.source && sources.includes(line.source))
          return { type: "cover", tile: line.source };
      }
  }
  if (plan) return plan.command;
  if (actor.speed > 0 && actor.ap >= game.config.moveCost) {
    const [path] = game.turns.order
      .filter((u) => u.player)
      .map((hero) => game.approach(hero, actor.range))
      .filter((route) => route !== null)
      .sort((a, b) => a.length - b.length);
    if (path?.length) return { type: "move", tile: path[Math.min(actor.speed, path.length) - 1] };
  }
  const [tile] = game.coverSources();
  return tile ? { type: "cover", tile } : { type: "end" };
}
