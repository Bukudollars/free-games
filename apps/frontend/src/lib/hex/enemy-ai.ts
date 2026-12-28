import { type Ability, attackPenalty } from "./combat-calculator";
import type { CombatManager, Command } from "./combat-manager";
import { sight } from "./cover";
import { frustration, tier } from "./enemy-memory";
import { attackCommand, attackPlan, offensive } from "./enemy-planner";
import { distance } from "./hex-grid";
import { isHealing } from "./spells";

function familiar(game: CombatManager, skip?: number): Command | undefined {
  const actor = game.active;
  const options: Ability[] = [...actor.featIds, ...actor.spellIds.filter(offensive), "attack"];
  const focus = actor.memory?.focus;
  const targets = options.map((type) => ({
    type,
    foes: game
      .targets(type)
      .filter((u) => u.id !== skip)
      .sort((a, b) => distance(actor.tile, a.tile) - distance(actor.tile, b.tile)),
  }));
  for (const { type, foes } of targets) {
    const current = foes.find((u) => u.id === focus);
    if (current) return attackCommand(game, type, current);
  }
  for (const { type, foes } of targets) {
    if (foes.length) return attackCommand(game, type, foes[0]);
  }
}

function immediatePlan(game: CombatManager, recognize: boolean) {
  const actor = game.active;
  if (recognize) {
    for (const id of new Set(actor.memory?.recent?.map((event) => event.target))) {
      const score = frustration(actor, id, game.turns.round, game.config);
      if (score < game.config.ai.reconsider) continue;
      const other = familiar(game, id);
      if (other) return { command: other };
      if (score >= game.config.ai.disengage) {
        const move = approachNearest(game, id);
        if (move) return { command: move };
      }
    }
  }
  const command = familiar(game);
  return command && { command };
}

export function enemyAction(game: CombatManager): Command {
  const actor = game.active;
  if (game.potionHealingLimit && actor.hp <= actor.maxHP * game.config.enemyPotionThreshold)
    return { type: "potion" };
  // Use the same AP, mana, equipment and targeting checks as player actions.
  for (const type of actor.spellIds) {
    if (!isHealing(type)) continue;
    const ally = game.targets(type).find((u) => u.hp <= u.maxHP * game.config.ai.healThreshold);
    if (ally) return { type, tile: ally.tile };
  }
  const level = tier(actor, game.config);
  const plan =
    level === "instinct" || level === "recognition"
      ? immediatePlan(game, level === "recognition")
      : attackPlan(game, level === "inference");
  const poorAttack =
    plan && "hit" in plan && typeof plan.hit === "number"
      ? plan.hit <= game.config.ai.shelterHit
      : attackPenalty(actor, game.config) >= game.config.ai.shelterPenalty;
  // Spend the last action on directional shelter when a heavily penalized
  // attack is unlikely to hit and a ranged opponent threatens this position.
  if (actor.ap === game.config.coverCost && (!plan || (actor.attacks > 0 && poorAttack))) {
    const sources = game.coverSources();
    if (sources.length)
      for (const hero of game.turns.order) {
        if (
          hero.player === actor.player ||
          hero.attack !== "shot" ||
          distance(hero.tile, actor.tile) > hero.range
        )
          continue;
        const line = sight(game.grid, hero, actor, game.config, "attack");
        if (line.cover === "partial" && line.source && sources.includes(line.source))
          return { type: "cover", tile: line.source };
      }
  }
  if (plan) return plan.command;
  const move = approachNearest(game);
  if (move) return move;
  const [tile] = game.coverSources();
  return tile ? { type: "cover", tile } : { type: "end" };
}

function approachNearest(game: CombatManager, skip?: number): Command | undefined {
  const actor = game.active;
  if (actor.speed > 0 && actor.ap >= game.config.moveCost) {
    const [path] = game.turns.order
      .filter((u) => u.player && u.id !== skip)
      .map((hero) => game.approach(hero, actor.range))
      .filter((route) => route !== null)
      .sort((a, b) => game.movementAP(a) - game.movementAP(b) || a.length - b.length);
    if (path?.length) {
      const reachable = game.reachable();
      const tile = path
        .slice(0, actor.speed)
        .reverse()
        .find((t) => reachable.has(t));
      if (tile) return { type: "move", tile };
    }
  }
}
