import { expect, it } from "vitest";
import { startBattle, takeTurn } from "../src/lib/combat";

it("skips a defeated enemy and lets a wounded hero use a potion", () => {
  const state = startBattle();
  state.hp[3] = 12;
  const next = [3, 4, 4].reduce(takeTurn, state);
  expect(next.actor).toBe(4);
  expect(takeTurn(next, 3)).toBe(next);
  const second = takeTurn(next, 0);
  expect(second.round).toBe(2);
  const healed = takeTurn(second, 0);
  expect(healed.hp[0]).toBe(42);
  expect(healed.potions).toBe(1);
  expect(healed.actor).toBe(1);
});
it("ends combat on victory or defeat", () => {
  const state = startBattle();
  state.hp = [1, 0, 0, 0, 1];
  const victory = takeTurn(state, 4);
  expect(victory.result).toBe("Victory");
  expect(takeTurn(victory, 0)).toBe(victory);
  expect(takeTurn({ ...state, actor: 4 }, 0).result).toBe("Defeat");
});
