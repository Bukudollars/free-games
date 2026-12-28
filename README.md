# Pixelport · Hex Tactics

Launch Hex Tactics from the [dashboard](http://localhost:5173). Choose weapon sets and active spells before the first wave. [Settings](http://localhost:5173/settings) controls the theme and shows frontend, API and database status.

[Project map](PROJECT_MAP.md) · [Contributor instructions](AGENTS.md) · [Container setup and troubleshooting](docs/environment.md)

## Run locally

1. Install Git, Docker with Compose v2, VS Code and Dev Containers. On Windows use WSL 2 with the checkout in the Linux filesystem.
2. Clone the repository. For isolated storage, choose a unique Compose project name and set an absolute `TS_FULLSTACK_CONFIG_DIR` before launching VS Code. See [storage](docs/environment.md#storage-and-project-isolation).
3. Run **Dev Containers: Reopen in Container**. Wait for setup, migrations and watchers. Compose alone skips the editor lifecycle hooks.
4. Use the dashboard above on the host or [frontend:5173](http://frontend:5173) in the container. The development [API reference](http://localhost:5173/api/docs) supports interactive requests.

The 3D scene needs WebGL. The checkout includes 23 [reviewed game assets](docs/asset-licenses.md). Source packs and six unverified or restricted models remain local. The animation loader imports `UAL1_Standard.glb` and `UAL2_Standard.glb` from `apps/frontend/src/animations/`. See [rendering](PROJECT_MAP.md#rendering) for model paths.

## Standalone GitHub Pages build

Run from the repository root with the existing workspace dependencies and Chromium.

```sh
pnpm --filter @ts-fullstack/frontend build:pages
(cd apps/frontend && node scripts/check-pages.mjs --git)
pnpm test:pages
```

The smoke test starts a temporary preview at `http://127.0.0.1:4174/free-games/`, loads the full 3D scene, raises a shield and checks the enemy turn. For an interactive preview, run `pnpm --filter @ts-fullstack/frontend preview:pages` separately and open the printed URL including `/free-games/`. See [WebGL troubleshooting](docs/services.md) if Chromium cannot initialize its renderer.

The standalone entry uses a local theme switch. It has no settings route, health checks, API proxy or database. Vite publishes only `apps/frontend/dist-pages/`. The [Pages workflow](.github/workflows/pages.yml) builds on pushes to `hex-tactics`. The [full-stack workflow](.github/workflows/ci.yml) remains separate.

Local and Pages builds use the same CC0 mannequin for all six roles. They ignore any legacy models on disk. See the [asset audit](docs/asset-licenses.md) and [approved hashes](apps/frontend/pages/runtime-assets.json). The build checks file contents. The Git check also compares the candidate artwork and public directories against the inventory. Keep source packs and generated output out of Git.

## Automatic deployment

Pushes to `hex-tactics` in `Bukudollars/free-games` trigger [Hex Tactics Pages](.github/workflows/pages.yml). The build job type-checks the standalone entry, builds it under `/free-games/`, and verifies the Git inventory and output hashes. Only a successful build can deploy the artifact from `apps/frontend/dist-pages/` to [the live game](https://bukudollars.github.io/free-games/). Check [workflow runs](https://github.com/Bukudollars/free-games/actions/workflows/pages.yml) for deployment status. The repository uses GitHub Actions as its Pages source.

## Check changes

Run `pnpm validate` from the workspace root or `pnpm validate:full` with the services running for browser flows. See [testing](docs/testing.md) for focused runs and [services](docs/services.md) for diagnostics.
