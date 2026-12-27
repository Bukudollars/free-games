import type { CombatManager, Command } from "./combat-manager";
export function enemyAction(game: CombatManager): Command {
  const actor = game.active,
    target = game.targets()[0];
  if (game.potionHealing && actor.hp <= actor.maxHP * game.config.enemyPotionThreshold)
    return { type: "potion" };
  if (target) return { type: "attack", tile: target.tile };
  if (actor.speed > 0 && actor.ap >= game.config.moveCost) {
    const [path] = game.turns.order
      .filter((u) => u.player)
      .map((hero) => game.paths.path(actor.tile, hero.tile, actor.range))
      .filter((route) => route !== null)
      .sort((a, b) => a.length - b.length);
    if (path?.length) return { type: "move", tile: path[Math.min(actor.speed, path.length) - 1] };
  }
  return { type: "end" };
}
