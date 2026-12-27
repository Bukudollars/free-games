export function testOptions(search: string) {
  const params = new URLSearchParams(search);
  if (params.get("quality") !== "ultra-low" && params.get("testMode") !== "true") return null;
  return {
    seed: Number(params.get("seed") ?? 1) >>> 0,
    simulation: params.get("engine") === "null",
  };
}

// Local to a scene. Never replace Math.random for the rest of the dashboard.
export function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}
