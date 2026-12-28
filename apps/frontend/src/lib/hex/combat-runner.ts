import type { CombatManager, Command, Resolution } from "./combat-manager";
import { enemyAction } from "./enemy-ai";
import type { ReactionPrompt } from "./reactions";

// Commands belong to the initiating player. Enemy turns run until the next player input.
export function* runCombat(
  game: CombatManager,
  commands: readonly Command[] = [],
): Generator<Resolution | ReactionPrompt | { type: "committed" }, void, boolean> {
  const actor = game.active;
  let index = 0;
  while (!game.result && !game.preparing) {
    const command = game.active.player
      ? game.active === actor
        ? commands[index++]
        : undefined
      : enemyAction(game);
    if (!command) return;
    const result = yield* game.resolve(command);
    if (!result) return;
    yield result;
    yield { type: "committed" };
  }
}

export function simulateCombat(
  game: CombatManager,
  commands: readonly Command[] = [],
  decide: (prompt: ReactionPrompt) => boolean = () => false,
) {
  const events: Resolution[] = [];
  const run = runCombat(game, commands);
  try {
    let step = run.next();
    while (!step.done) {
      const event = step.value;
      if (event.type !== "reaction" && event.type !== "committed") events.push(event);
      step = run.next(event.type === "reaction" && decide(event));
    }
    return events;
  } finally {
    run.return();
  }
}
