import type { CombatManager, Command } from "./combat-manager";
export function enemyAction(game: CombatManager): Command {
  const actor = game.active,
    target = game.targets()[0];
  if (target) return { type: "attack", tile: target.tile };
  const hero = game.turns.order.find((u) => u.player);
  if (hero && actor.speed > 0 && actor.ap >= game.config.moveCost) {
    const path = game.paths.path(actor.tile, hero.tile, game.config.range);
    if (path?.length) return { type: "move", tile: path[Math.min(actor.speed, path.length) - 1] };
  }
  return { type: "end" };
}
