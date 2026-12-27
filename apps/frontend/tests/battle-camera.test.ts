import { expect, it } from "vitest";
import { planAction } from "../src/lib/action";
import { battleCamera } from "../src/lib/battle-camera";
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
