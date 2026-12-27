# Rune Arena automation

Open the dashboard with the desired query string, then activate Rune Arena.
The default route keeps the production renderer, animation timing and assets.

| URL suffix                    | Renderer                                                              |
| ----------------------------- | --------------------------------------------------------------------- |
| `/?quality=ultra-low&seed=42` | 320 × 192 WebGL scene, rendered once per state change                 |
| `/?testMode=true`             | Same mode with the default seed of 1                                  |
| `/?testMode=true&engine=null` | Babylon NullEngine, HTML controls and HP labels with no WebGL drawing |

Both fast paths show TEST MODE and resolve turns without animation frames or AI delays.
Combat rules and targeting are deterministic already. The unsigned 32-bit seed controls
the primitive skyline locally. Each scene starts its own random sequence.

Use `rpg-launch`, `rpg-attack-imp`, `rpg-attack-brute`, `rpg-heal`, `rpg-restart`,
`rpg-replay`, `game-fullscreen` and `rpg-close` with Playwright's `getByTestId`.
Wait for the attack button to be enabled before reading the initial state.

```ts
await page.goto("/?testMode=true&seed=42");
await page.getByTestId("rpg-launch").click();
await page.getByTestId("rpg-attack-imp").click();
await expect(page.getByTestId("rpg-hp-imp")).toContainText("34 HP");
const state = await page.evaluate(() => window.__rpgTest?.getState());
```

Each call returns a detached copy of combat state, fighter definitions, target,
readiness, engine and seed. The interface only exists while a test battle is mounted.

## Playwright projects

Run from the workspace root with the development services running.

- `pnpm test:e2e --project=gameplay` exercises the lightweight and simulation paths.
- `pnpm test:e2e --project=visual` uses production assets and animations. It checks
  loading, restart during a strike, and arena composition. Inspect the full screenshot
  in the Playwright report. The text fixture stores a 30 × 18 RGB sample of the
  rendered arena to tolerate pose differences. This does not check individual pixels
  or HUD typography. After an intentional visual change, regenerate with
  `UPDATE_RPG_REFERENCE=1 pnpm test:e2e --project=visual --grep "reference composition"`
  and review the screenshot and fixture diff.
- `pnpm test:e2e --project=chromium` covers the general dashboard and other games.

## Benchmark

Run `node scripts/benchmark-rpg.mjs` against the Vite dev server. Set `FRONTEND_URL`
to override the container URL. It opens a fresh Chromium context per mode and measures
launch click to visible attacks, JS heap at readiness (excludes GPU and native memory),
Babylon frames over three seconds, and nine Playwright attacks through victory.
The lightweight renderer draws continuously only during the FPS sample.
Use the same host, browser and server load for comparisons.

One local headless Chromium run gave these results.

| Mode      | Startup |  FPS |   JS heap | Nine attacks | Model requests |
| --------- | ------: | ---: | --------: | -----------: | -------------: |
| Full      | 6526 ms |  5.0 | 215.4 MiB |     35598 ms |             20 |
| Ultra-low |  414 ms | 60.0 |  19.5 MiB |       388 ms |              0 |
