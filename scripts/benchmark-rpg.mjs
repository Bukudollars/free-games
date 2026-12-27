// Run against the Vite dev server, one fresh Chromium context per profile.
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
try {
  for (const profile of ["ultra-low", "full"]) {
    const page = await browser.newPage({
      baseURL: process.env.FRONTEND_URL ?? "http://frontend:5173",
    });
    page.setDefaultTimeout(90000);
    const cdp = await page.context().newCDPSession(page);
    const models = [];
    page.on("request", (r) => {
      if (/\.(glb|gltf|bin)(\?|$)/i.test(r.url())) models.push(r.url());
    });
    await page.goto(profile === "full" ? "/" : "/?quality=ultra-low&seed=42");
    const launch = page.getByTestId("rpg-launch");
    await launch.waitFor();
    const start = performance.now();
    await launch.click();
    const imp = page.getByTestId("rpg-attack-imp");
    await imp.waitFor();
    const startupMs = Math.round(performance.now() - start);
    if (profile === "ultra-low" && models.length) throw Error("Unexpected model request");
    const heap = await cdp.send("Runtime.getHeapUsage");
    // Measure Babylon frames. Drive the normally on-demand scene only during this sample.
    const fps = await page.evaluate(async () => {
      const url = performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes("@babylonjs_core_Engines_engine.js"))?.name;
      if (!url) throw Error("Benchmark requires Vite and Babylon WebGL");
      const { Engine } = await import(url);
      const scene = Engine.LastCreatedScene;
      const engine = scene.getEngine();
      const render = () => scene.render();
      const onDemand = "__rpgTest" in window;
      if (onDemand) engine.runRenderLoop(render);
      const first = scene.getFrameId(),
        start = performance.now();
      await new Promise((resolve) => setTimeout(resolve, 3000));
      if (onDemand) engine.stopRenderLoop(render);
      return ((scene.getFrameId() - first) * 1000) / (performance.now() - start);
    });
    const battle = performance.now();
    for (let i = 0; i < 4; i++) await imp.click();
    for (let i = 0; i < 5; i++) await page.getByTestId("rpg-attack-brute").click();
    await page.getByTestId("rpg-replay").waitFor();
    console.log({
      profile,
      startupMs,
      fps: fps.toFixed(1),
      heapMiB: (heap.usedSize / 1048576).toFixed(1),
      battleMs: Math.round(performance.now() - battle),
      modelRequests: models.length,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
