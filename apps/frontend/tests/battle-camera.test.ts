import { expect, it } from "vitest";
import { planAction } from "../src/lib/action";
import { battleCamera, screensAttack } from "../src/lib/battle-camera";
import { fighters, startBattle, takeTurn } from "../src/lib/combat";

it.each([0, 1, 2, 3, 4])("frames fighter %i's impact and restores the overview", (actor) => {
  const before = { ...startBattle(), actor };
  const target = actor < 3 ? 4 : 0;
  const action = planAction(before, takeTurn(before, target));
  const view = battleCamera(action, action.impact);
  expect(view.width).toBeLessThan(14);
  expect(
    Math.abs(
      (fighters[target].x - view.x) * Math.cos(view.yaw) +
        (fighters[target].z - view.z) * Math.sin(view.yaw),
    ),
  ).toBeLessThan(view.width / 2);
  expect(battleCamera(action, 0)).toEqual(battleCamera());
  expect(battleCamera(action, action.finish)).toEqual(battleCamera());
});

function attack(actor: number, target: number, lethal = false) {
  const state = { ...startBattle(), actor };
  if (lethal) state.hp[target] = 1;
  return planAction(state, takeTurn(state, target));
}

it("fades the intervening Wizard without hiding either melee subject", () => {
  for (const actor of [3, 4]) {
    const action = attack(actor, 0);
    expect(screensAttack(action, 1)).toBe(true);
    expect(screensAttack(action, actor)).toBe(false);
    expect(screensAttack(action, 0)).toBe(false);
  }
  expect(screensAttack(attack(2, 4), 1)).toBe(true);
  expect(screensAttack(attack(2, 4), 2)).toBe(false);
  expect(screensAttack(attack(2, 4), 4)).toBe(false);
});

it("keeps the shooter and target in the orthographic frame through flight and recovery", () => {
  for (const actor of [1, 2])
    for (const target of [3, 4]) {
      const action = attack(actor, target);
      for (let ms = 0; ms <= action.finish; ms += 10) {
        const view = battleCamera(action, ms);
        const c = Math.cos(view.yaw),
          s = Math.sin(view.yaw);
        for (const i of [actor, target]) {
          const x = fighters[i].x - view.x,
            z = fighters[i].z - view.z;
          expect(Math.abs(x * c + z * s) + 1.1).toBeLessThan(view.width / 2);
          for (const y of [0, 3]) {
            const vertical =
              ((z * c - x * s) * view.lift + (y - view.y) * 16) / Math.hypot(16, view.lift);
            expect(Math.abs(vertical) + 0.2).toBeLessThan(view.width * 0.3);
          }
        }
      }
    }
});

it("bounds pan, rotation and zoom velocity across consecutive attacks at different frame rates", () => {
  const idle = battleCamera();
  for (const fps of [24, 60, 144]) {
    let previous = idle;
    for (const action of [
      attack(0, 3),
      attack(1, 3),
      attack(2, 4),
      attack(3, 0),
      attack(4, 0),
      attack(1, 4, true),
    ]) {
      const dt = 1 / fps;
      let pullingBack = false;
      for (let frame = 0; frame <= Math.ceil((action.finish * fps) / 1000); frame++) {
        const view = battleCamera(action, (frame * 1000) / fps);
        if (view.width > previous.width) pullingBack = true;
        if (pullingBack) expect(view.width).toBeGreaterThanOrEqual(previous.width);
        // The Scout gets an extended three-quarter sweep at the same angular speed limit.
        expect(Math.abs(view.yaw)).toBeLessThan(action.shot ? 0.61 : 0.23);
        expect(Math.abs(view.yaw - previous.yaw) / dt).toBeLessThan(0.8);
        expect(Math.abs(view.width - previous.width) / dt).toBeLessThan(12);
        expect(Math.hypot(view.x - previous.x, view.z - previous.z) / dt).toBeLessThan(9);
        previous = view;
      }
      expect(previous).toEqual(idle);
    }
  }
});

it("brakes smoothly at impact and the idle boundaries, even on a lethal shot", () => {
  for (const action of [
    attack(0, 4),
    attack(1, 3),
    attack(2, 4),
    attack(3, 0),
    attack(4, 0, true),
  ]) {
    let maxAcceleration = 0;
    let previous = battleCamera().width,
      velocity = 0;
    for (let ms = 0; ms <= action.finish + 1; ms++) {
      const width = battleCamera(action, ms).width;
      const speed = (width - previous) * 1000;
      maxAcceleration = Math.max(maxAcceleration, Math.abs(speed - velocity) * 1000);
      previous = width;
      velocity = speed;
    }
    expect(maxAcceleration).toBeLessThan(90);
  }
});

it.each([
  [0, 3],
  [0, 4],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 0],
  [4, 0],
])("holds the reaction before a clean pullback for fighter %i against %i", (actor, target) => {
  const action = attack(actor, target);
  const impact = battleCamera(action, action.impact);
  const hold = battleCamera(action, action.impact + 180);
  const release = action.finish - action.pullback;
  expect(impact.blend).toBe(1);
  expect(hold.lift).toBeLessThan(6);
  expect(hold.width).toBeLessThan(action.reach ? 8 : 10);
  expect(release - action.impact).toBeGreaterThanOrEqual(500);
  expect(battleCamera(action, release)).toEqual(hold);
  expect(battleCamera(action, release + action.pullback / 2).blend).toBeCloseTo(0.5);
  expect(battleCamera(action, action.finish)).toEqual(battleCamera());
});

it("gives the Scout a three-quarter sightline and the Brute the lowest angle", () => {
  const view = (actor: number, target: number) => {
    const action = attack(actor, target);
    return battleCamera(action, action.impact);
  };
  expect(view(2, 4).yaw).toBeLessThan(-0.5);
  expect(view(4, 0).lift).toBeLessThan(view(0, 4).lift);
  expect(view(0, 4).lift).toBeLessThan(view(1, 4).lift);
});

it("retains the short fixed-camera timing for reduced motion", () => {
  const state = { ...startBattle(), actor: 2 };
  const action = planAction(state, takeTurn(state, 4), false);
  expect(action).toMatchObject({ impact: 468, finish: 900 });
  expect(battleCamera(action, action.impact)).toEqual(battleCamera());
});
