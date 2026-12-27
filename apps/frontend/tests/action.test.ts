import { expect, it } from "vitest";
import { planAction, strikeFrame } from "../src/lib/action";
import { startBattle, takeTurn } from "../src/lib/combat";

it.each([
  [0, "Sword_Regular_A"],
  [1, "Spell_Simple_Shoot"],
  [2, "Pistol_Shoot"],
  [3, "Sword_Regular_B"],
  [4, "Sword_Regular_A"],
] as const)("times fighter %i %s damage during the strike", (actor, clip) => {
  const before = { ...startBattle(), actor };
  const target = actor < 3 ? 3 : 0;
  const action = planAction(before, takeTurn(before, target));
  expect(action.clip).toBe(clip);
  expect(action.impact).toBeGreaterThan(action.windup);
  expect(action.impact).toBeLessThan(action.windup + action.duration);
  expect(action.finish).toBeGreaterThanOrEqual(action.impact + action.reaction);
  expect(strikeFrame(action, action.impact).clip).toBe(clip);
  expect(action.hit).toBe(actor === 4 ? "Hit_Knockback" : "Hit_Chest");
  if (actor !== 1 && actor !== 2) {
    expect(strikeFrame(action, action.windup + action.strike)).toEqual({
      clip: `${clip}_Rec`,
      progress: 0,
    });
    expect(strikeFrame(action, action.windup + action.duration).progress).toBe(1);
  }
  expect(action.retreat > 0).toBe(actor !== 1 && actor !== 2);
});
it("allows the death clip to finish before advancing", () => {
  const state = startBattle();
  state.hp[3] = 1;
  const action = planAction(state, takeTurn(state, 3));
  expect(action.lethal).toBe(true);
  expect(action.finish).toBeGreaterThanOrEqual(action.impact + action.reaction);
});
it("uses a healing animation without attacking or moving", () => {
  const state = startBattle();
  state.hp[0] = 10;
  const action = planAction(state, takeTurn(state, 0));
  expect(action).toMatchObject({ heal: true, clip: "Consume", retreat: 0, reaction: 0 });
});

it("keeps the Scout at range and leaves healing independent of the pistol", () => {
  const state = { ...startBattle(), actor: 2 };
  state.hp[2] = 12;
  expect(planAction(state, takeTurn(state, 4))).toMatchObject({ shot: true, reach: 0, retreat: 0 });
  expect(planAction(state, takeTurn(state, 2))).toMatchObject({ shot: false, clip: "Consume" });
});

it.each([
  [0, 7 / 13],
  [3, 7 / 16],
  [4, 7 / 13],
])("holds fighter %i at full extension on contact", (actor, pose) => {
  const before = { ...startBattle(), actor };
  const action = planAction(before, takeTurn(before, actor === 0 ? 3 : 0));
  const at = (offset: number) => strikeFrame(action, action.impact + offset).progress;
  expect(at(0)).toBeCloseTo(pose);
  expect(at(-50)).toBeLessThan(pose);
  expect(at(50)).toBeGreaterThan(pose);
  expect(at(50) - at(-50)).toBeLessThan(0.06);
});
