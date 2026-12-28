import { expect, it, vi } from "vitest";
import { AnimationController } from "../src/lib/hex/animation-controller";

it("samples the shared CC0 spell clip for radiant and arcane attacks while keeping shots distinct", () => {
  const play = vi.fn();
  const controller = new AnimationController(play);
  controller.ranged("radiant", 0.25);
  controller.ranged("bolt", 0.75);
  controller.ranged("shot", 0.5);
  expect(play.mock.calls).toEqual([
    ["Spell_Simple_Shoot", 0.25],
    ["Spell_Simple_Shoot", 0.75],
    ["Pistol_Shoot", 0.5],
  ]);
});
