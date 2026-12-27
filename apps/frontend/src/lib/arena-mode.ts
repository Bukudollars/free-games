import type { Action } from "./action";
import type { Combat } from "./combat";

export interface ArenaView {
  ready: Promise<unknown>;
  animate(action: Action, ms: number): void;
  settle(state: Combat): void;
  reset(state: Combat): void;
  dispose(): void;
}

export function testOptions(search: string) {
  const params = new URLSearchParams(search);
  if (params.get("quality") !== "ultra-low" && params.get("testMode") !== "true") return null;
  return {
    seed: Number(params.get("seed") ?? 1) >>> 0,
    simulation: params.get("engine") === "null",
  };
}
export type TestOptions = NonNullable<ReturnType<typeof testOptions>>;

// Local to a scene. Never replace Math.random for the rest of the dashboard.
export function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

// Choose the module before importing it. Only the production module knows asset URLs.
export async function loadRenderer(mode: TestOptions | null) {
  if (!mode) return (await import("./arena")).createArena;
  const { createArena } = await import("./primitive-arena");
  return (canvas: HTMLCanvasElement, state: Combat) => createArena(canvas, state, mode);
}
