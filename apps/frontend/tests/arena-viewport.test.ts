import { expect, it } from "vitest";
import { planAction } from "../src/lib/action";
import { frameSize } from "../src/lib/arena-viewport";
import { battleCamera } from "../src/lib/battle-camera";
import { fighters, startBattle, takeTurn } from "../src/lib/combat";

it.each([390 / 643, 768 / 879, 5 / 3, 1920 / 979, 2560 / 979, 2.8])(
  "keeps the same scale on both axes and the firing line visible at aspect %f",
  (aspect) => {
    const idle = frameSize(aspect);
    expect(idle.width / idle.height).toBeCloseTo(aspect);
    expect(idle.height).toBeGreaterThanOrEqual(8.4 - 1e-6);
    for (const actor of [1, 2])
      for (const target of [3, 4]) {
        const state = { ...startBattle(), actor };
        const action = planAction(state, takeTurn(state, target));
        for (const ms of [
          0,
          action.windup,
          action.impact,
          action.finish - action.pullback,
          action.finish - action.pullback / 2,
          action.finish,
        ]) {
          const view = battleCamera(action, ms);
          const frame = frameSize(aspect, view);
          expect(frame.width / frame.height).toBeCloseTo(aspect);
          const cos = Math.cos(view.yaw),
            sin = Math.sin(view.yaw);
          for (const i of [actor, target]) {
            const x = fighters[i].x - view.x,
              z = fighters[i].z - view.z;
            expect(Math.abs(x * cos + z * sin) + 1.1).toBeLessThan(frame.width / 2);
            for (const y of [0, 3]) {
              const vertical =
                ((z * cos - x * sin) * frame.lift + (y - view.y) * 16) / Math.hypot(16, frame.lift);
              expect(Math.abs(vertical)).toBeLessThan(frame.height * (0.5 - frame.inset / 100));
            }
          }
        }
      }
  },
);
