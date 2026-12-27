# Pixelport · Hex Tactics

Launch Hex Tactics from the [dashboard](http://localhost:5173). Choose weapon sets and active spells before the first wave. [Settings](http://localhost:5173/settings) controls the theme and shows frontend, API and database status.

[Project map](PROJECT_MAP.md) · [Contributor instructions](AGENTS.md) · [Container setup and troubleshooting](docs/environment.md)

## Run locally

1. Install Git, Docker with Compose v2, VS Code and Dev Containers. On Windows use WSL 2 with the checkout in the Linux filesystem.
2. Clone the repository. For isolated storage, choose a unique Compose project name and set an absolute `TS_FULLSTACK_CONFIG_DIR` before launching VS Code. See [storage](docs/environment.md#storage-and-project-isolation).
3. Run **Dev Containers: Reopen in Container**. Wait for setup, migrations and watchers. Compose alone skips the editor lifecycle hooks.
4. Use the dashboard above on the host or [frontend:5173](http://frontend:5173) in the container. The development [API reference](http://localhost:5173/api/docs) supports interactive requests.

The 3D scene needs WebGL. Local assets are Git-ignored. The animation loader imports `UAL1_Standard.glb` and `UAL2_Standard.glb` from `apps/frontend/src/animations/`. See [rendering](PROJECT_MAP.md#rendering) for model paths.

## Check changes

Run `pnpm validate` from the workspace root or `pnpm validate:full` with the services running for browser flows. See [testing](docs/testing.md) for focused runs and [services](docs/services.md) for diagnostics.
