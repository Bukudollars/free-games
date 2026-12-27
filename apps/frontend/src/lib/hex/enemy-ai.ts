import type { CombatManager, Command } from "./combat-manager";
import { sight } from "./cover";
import { distance } from "./hex-grid";
import { isHealing, isSupport } from "./spells";

export function enemyAction(game: CombatManager): Command {
  const actor = game.active,
    target = game.targets()[0];
  if (game.potionHealingLimit && actor.hp <= actor.maxHP * game.config.enemyPotionThreshold)
    return { type: "potion" };
  // Use the same AP, mana, equipment and targeting checks as player actions.
  for (const type of actor.spellIds) {
    if (!isHealing(type)) continue;
    const ally = game.targets(type).find((u) => u.hp <= u.maxHP / 2);
    if (ally) return { type, tile: ally.tile };
  }
  for (const type of [...actor.featIds, ...actor.spellIds]) {
    if (isHealing(type) || isSupport(type) || type === "chromaticOrb") continue;
    const foe = game.targets(type)[0];
    if (foe) return type === "missile" ? game.focusedMissiles(foe) : { type, tile: foe.tile };
  }
  // Spend the last action on directional shelter when a heavily penalized
  // attack is unlikely to hit and a ranged opponent threatens this position.
  if (
    actor.ap === game.config.coverCost &&
    (!target || (actor.attacks > 0 && (game.preview(target).stats?.hit ?? 0) <= 25))
  ) {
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
  if (target) return { type: "attack", tile: target.tile };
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
