import { expect, it } from "vitest";
import { seededRandom, testOptions } from "../src/lib/hex/test-mode";

it("keeps simulation and seed parameters inert without an explicit test flag", () => {
  expect(testOptions("?engine=null&seed=99&testMode=false")).toBeNull();
  expect(testOptions("?quality=ultra-low")).toEqual({ simulation: false, seed: 1 });
  expect(testOptions("?testMode=true&seed=0&engine=null")).toEqual({ simulation: true, seed: 0 });
});

it("replays a local random sequence independently for each arena", () => {
  const sequence = (seed: number) => Array.from({ length: 10 }, seededRandom(seed));
  expect(sequence(42)).toEqual(sequence(42));
  expect(sequence(43)).not.toEqual(sequence(42));
});
