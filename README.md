# TypeScript Full Stack

This Node.js 24 workspace includes a React dashboard, a Hono API, and PostgreSQL.
The System Status dashboard shows whether all three services are online.

Use this template for local development with or without a coding agent. Read
[AGENTS.md](AGENTS.md) for repository conventions and validation requirements.

## Getting started

### Prerequisites

- Install and start Docker Desktop with Linux containers and Docker Compose v2.
- On Windows, install WSL 2 with a Linux distribution, enable Docker Desktop's WSL
  integration for that distribution and install the VS Code WSL extension.
  Use a WSL shell and clone under your Linux home directory for file watching and permissions.
- Install Git, VS Code and the **Dev Containers** extension. The container supplies
  Node.js, pnpm, the coding tools and Chromium. Allow network access for the first build.

### Create and open a project

1. For a new project, select **Use this template** on GitHub if available, or
   import the repository into a new repository. Include the hidden directories
   such as `.devcontainer` and `.github`. To work on the original, clone it directly.
2. From a host Bash shell, substitute your repository URL and a unique directory name.
   Set the configuration path **before** launching VS Code.

   ```bash
   mkdir -p ~/src
   cd ~/src
   git clone <repository-url> my-app
   cd my-app
   export TS_FULLSTACK_CONFIG_DIR="$HOME/.config/ts-fullstack-my-app"
   code .
   ```

3. Run **Dev Containers: Reopen in Container** from the Command Palette. Wait for
   setup and both TypeScript watchers to finish starting. A plain `docker compose up`
   does not run the VS Code lifecycle hooks.
4. Open [the dashboard](http://localhost:5173) on the host and check all three badges.
   Run `pnpm validate:full` in the container terminal for a baseline.
5. For a new application, update the dashboard, title and documentation. You can keep
   the internal `@ts-fullstack` scope. If renaming it, update workspace dependencies,
   imports, script filters and setup hooks together and regenerate the pnpm lockfile.

### Storage and project isolation

[Compose](compose.yaml) bind-mounts the checkout at `/workspace`. Named volumes
have no fixed global names or host paths. Compose scopes them by project name
(normally the directory basename). Use distinct folder names even across different
parent directories, or set a unique `COMPOSE_PROJECT_NAME` before opening each project.
Keep the same project name across rebuilds. Renaming a folder can select fresh volumes.
Volumes stay on the Docker host when you clone elsewhere.

| Storage                                          | Contents                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `postgres_data`                                  | PostgreSQL data                                                                  |
| `root_modules`                                   | Shared root `node_modules` and workspace readiness marker                        |
| `npm_cache`, `pnpm_store`                        | Package downloads and pnpm store                                                 |
| `codex_config`, `claude_config`, `gemini_config` | Agent configuration and any saved sessions under the respective home directories |

A separate **host bind mount** defaults to `$HOME/.config/ts-fullstack` and appears
at `/home/node/.persistent-config`. Initialization creates the host directory with
mode 700. Setup links `~/.gitconfig` and `~/.claude.json` to files there and points
`GH_CONFIG_DIR` at its `gh` subdirectory. The default is shared across checkouts.

For isolated authentication, use **both** a distinct Compose project name and a
dedicated absolute `TS_FULLSTACK_CONFIG_DIR` outside the checkout as shown above.
Use the same exports for future launches and host Compose commands. Ensure VS Code
inherits them, closing existing instances before relaunching if necessary. Rebuild
after changing mounts. Changing this directory alone leaves the agent volumes in place.
Sign in separately in each isolated project. Never commit or share authentication files.

**Do not run `docker compose down -v`, prune volumes, delete the configuration
directory or reset Docker Desktop.** These operations can destroy database data
or saved logins. Back up important data before moving projects or changing storage.

## Technology stack

- Node.js 24 LTS, TypeScript 7, pnpm workspaces and Biome 2.
- React 19, Vite 8, TanStack Router and Query with their devtools, Tailwind CSS 4,
  shadcn/ui with Base UI, Lucide React and Geist.
- Hono 5 on Node.js, typed Hono RPC, Zod 4, Zod OpenAPI, Scalar and tsx.
- PostgreSQL 17, node-postgres, Drizzle ORM and Drizzle Kit.
- Vitest 5, React Testing Library, jsdom, Playwright Test with Chromium and GitHub Actions.
- Docker Compose, VS Code Dev Containers, Supervisor, GitHub CLI, Codex and MCP tools.

## Architecture

The pnpm workspace contains two applications and a shared package.
In development, [Docker Compose](compose.yaml) runs Vite, the API, and PostgreSQL in separate containers.

```text
Browser → Vite (frontend:5173) → Hono (backend:3000) → PostgreSQL (db:5432)
              /api/* proxy             /api/ready only
```

- [Frontend](apps/frontend/src/) uses React and TanStack Router to render the dashboard.
  TanStack Query fetches status through a [Hono client](apps/frontend/src/lib/api.ts)
  typed with the backend's exported `AppType`. [Vite](apps/frontend/vite.config.ts) forwards
  same-origin `/api/*` requests to the backend.
- [Backend](apps/backend/src/app.ts) serves both status endpoints. The health handler responds
  directly. The readiness handler runs `SELECT 1` through [Drizzle and a PostgreSQL connection pool](apps/backend/src/db/client.ts)
  and returns HTTP 503 if the query fails.
- [Shared package](packages/shared/src/index.ts) exports Zod schemas for [health](packages/shared/src/health.ts)
  and [readiness](packages/shared/src/readiness.ts) responses. The backend uses `@hono/zod-openapi`
  to generate an OpenAPI 3.1 document from the [route definitions](apps/backend/src/routes/system.ts)
  and these schemas.

### Four services and network addresses

| Service    | Host                   | Inside the dev container                            |
| ---------- | ---------------------- | --------------------------------------------------- |
| `dev`      | VS Code Dev Containers | Shell, Supervisor, agents and tests in `/workspace` |
| `frontend` | http://localhost:5173  | http://frontend:5173                                |
| `backend`  | http://localhost:3000  | http://backend:3000                                 |
| `db`       | No published port      | `db:5432` via `DATABASE_URL`                        |

The two published ports bind to IPv4 loopback. Browser code uses relative
`/api/*` paths. Vite defaults to `http://backend:3000` unless `BACKEND_URL` overrides it.
Use the frontend URL for browser tests. Inside `dev`, localhost refers to `dev` itself.

### Startup sequence

1. [Dev Containers](.devcontainer/devcontainer.json) starts all four services.
   The backend waits for PostgreSQL's `pg_isready` health check. The dev service
   launches Supervisor with the watchers initially stopped.
2. On creation, [setup.sh](.devcontainer/setup.sh) prepares permissions and caches,
   clears `/workspace/node_modules/.workspace-ready`, runs `pnpm install --frozen-lockfile`,
   builds the shared package and backend (including API declarations), then runs
   `pnpm db:migrate`. It creates the marker only after those steps succeed, then
   registers MCP tools and checks the installed commands.
3. The application containers poll every two seconds for the marker, the shared
   `packages/shared/dist/index.js` and a resolvable local executable package
   (`vite` or `tsx`). Each then runs its own `npm run dev` script.
   The marker persists across restarts. It signals completed setup, not live API health.
4. On each Dev Containers start, [start.sh](.devcontainer/start.sh) checks the
   marker, waits up to about 30 seconds for Supervisor and starts any missing watchers.
   An ordinary restart does not reinstall dependencies or apply new migrations.

### TypeScript watchers

[Supervisor](.devcontainer/supervisord.conf) restarts exited watchers.
`shared-watcher` runs `pnpm dev:shared` to compile shared JS and declarations.
`backend-types-watcher` runs `pnpm dev:types` to refresh backend declarations for the
frontend client. The backend container separately runs `tsx watch`.

From `/workspace`, check for two `RUNNING` entries. Restart only the affected watcher.

```bash
supervisorctl -c .devcontainer/supervisord.conf status
supervisorctl -c .devcontainer/supervisord.conf restart shared-watcher
supervisorctl -c .devcontainer/supervisord.conf restart backend-types-watcher
```

Inspect the relevant log before rebuilding. These logs live inside the dev container.

```bash
tail -n 50 ~/.cache/devcontainer/supervisord.log
tail -n 50 ~/.cache/devcontainer/shared-watcher.log
tail -n 50 ~/.cache/devcontainer/backend-types-watcher.log
```

## Coding agents and tools

No agent sign-in is required to build, run or test the stack. To use Codex, run
`codex login` inside `dev`, follow the browser prompts, verify with `codex login status`
and launch `codex` from `/workspace`. If the browser callback cannot reach the
container, try `codex login --device-auth` if your account supports it.
Claude Code and Gemini CLI are optional. Neither requires authentication for template
setup or development. Their own services may request sign-in if you choose to use them.

### Model Context Protocol (MCP)

Run `codex mcp list` to check registrations. Restart the Codex session after changes.

- **Playwright MCP** runs headless, isolated Chromium against http://frontend:5173.
  Setup registers it for Codex and Claude Code. Codex's default registration passes
  `PLAYWRIGHT_BROWSERS_PATH=/opt/playwright`. The image installs browser revisions
  for both Playwright and MCP because they can differ. Use `playwright-cli` as an
  interactive fallback and project-local Playwright Test for repeatable checks.
- **shadcn MCP** runs `pnpm --dir /workspace/apps/frontend exec shadcn mcp`
  for Codex. Use it to discover components. Registry dependency metadata can
  describe Radix variants even though [components.json](apps/frontend/components.json)
  selects **base-nova** with **Base UI**. Verify the style-specific manifest before
  installation. Use `pnpm --dir apps/frontend exec shadcn add <component>` and review
  generated code and dependency changes. Keep Radix primitives out of Base UI components.

### Tool versions and limits

The [dev image](.devcontainer/Dockerfile) pins globally installed npm tools.

| Tool            | Version |
| --------------- | ------- |
| pnpm            | 12.30.1 |
| Codex           | 0.180.0 |
| Claude Code     | 2.1.358 |
| Gemini CLI      | 0.74.1  |
| Playwright      | 1.66.1  |
| @playwright/mcp | 0.0.88  |
| @playwright/cli | 0.1.27  |

Keep pnpm aligned across the Dockerfile, root package manifest and CI.
Prefer project-local tools for workspace scripts. GitHub CLI comes from a Dev
Container feature. Base images use mutable tags and OS packages can change between
builds. This development setup provides neither digest-level reproducibility nor
production deployment or security settings.

## API documentation

Open the [Scalar API reference](http://localhost:5173/api/docs) to explore **TypeScript Full Stack API**.
For tools that import OpenAPI, use the [OpenAPI JSON document](http://localhost:5173/api/openapi.json).
Both documentation routes are available only when the backend's `NODE_ENV` is not `production`.

From Playwright MCP inside the dev container, open [Scalar](http://frontend:5173/api/docs)
or the [OpenAPI document](http://frontend:5173/api/openapi.json) through the frontend service.

To send a live request, expand **System**, select an endpoint, click **Test**, then **Send**.
Compare the HTTP status and JSON response with the documented outcomes.

| Endpoint          | Expected response                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `GET /api/health` | HTTP 200 when the backend responds. This check does not query PostgreSQL.                                      |
| `GET /api/ready`  | HTTP 200 with `database: "connected"` or HTTP 503 with `database: "disconnected"` if the database query fails. |

## Checking service status

The browser tab displays **TypeScript Full Stack | System Status**.
The [green checkmark favicon](apps/frontend/public/favicon.svg) is static. Use the dashboard badges to check live status.

| Badge    | What it checks                                 |
| -------- | ---------------------------------------------- |
| Frontend | The React dashboard has rendered.              |
| Backend  | `GET /api/health` succeeds.                    |
| Database | `GET /api/ready` succeeds through the backend. |

The dashboard repeats the readiness check every 30 seconds.
Select **Refresh** to run both API checks immediately.
If both checks fail, check the backend first because the database check also depends on it.

## Development

Run these commands from the repository root inside the dev container.

| Command              | Purpose                                                         |
| -------------------- | --------------------------------------------------------------- |
| `pnpm check`         | Check formatting, lint rules, and imports with Biome.           |
| `pnpm typecheck`     | Check TypeScript across the workspace.                          |
| `pnpm build`         | Build the workspace packages.                                   |
| `pnpm test`          | Run all Vitest suites once.                                     |
| `pnpm validate`      | Run Biome checks, build, type checking, and Vitest in sequence. |
| `pnpm validate:full` | Run `pnpm validate`, then the Playwright end-to-end suite.      |

Use the pnpm version pinned in [package.json](package.json) and commit dependency changes with `pnpm-lock.yaml`.

For focused checks use `pnpm format:check` and `pnpm lint`. Apply safe fixes with
`pnpm exec biome check --write <paths>` and review the diff. Keep `pnpm-lock.yaml`
as the only package lockfile. After pulling dependency changes, run
`pnpm install --frozen-lockfile` and `pnpm build` or rebuild the container.

Edit frontend routes in `apps/frontend/src/routes/`. Type checking regenerates
`routeTree.gen.ts`, or run `pnpm --filter @ts-fullstack/frontend routes:generate`.
Keep components, query hooks and API calls in `components/`, `hooks/` and `lib/`
under the frontend source directory. For new endpoints, export shared schemas,
define routes in `apps/backend/src/routes/`, chain `.openapi()` in `app.ts` and
update the typed client consumers and API tests. Avoid starting duplicate servers
with `pnpm dev:frontend` or `pnpm dev:backend` while Compose manages them.

### Database migrations

1. Edit [the Drizzle schema](apps/backend/src/db/schema.ts) and run `pnpm db:generate`.
2. Review generated SQL and metadata in [apps/backend/drizzle](apps/backend/drizzle/).
   Check for unintended data loss and run `pnpm db:check` for migration consistency.
3. Run `pnpm db:migrate` against the development database. Also run this after pulling
   reviewed migrations into an existing container. Verify `GET /api/ready` and test
   the changed queries. Use `pnpm db:studio` for optional database inspection.
4. Keep schema and migration files together in version control. Create a follow-up
   migration for corrections to applied migrations. Never reset data to fix drift.

## Testing

### Unit and component tests with Vitest

Run `pnpm test` from the workspace root. To focus on one package, use its command below.
Replace `test` with `test:watch` to rerun affected tests as you edit files.

| Suite                                                  | Command                                     | Coverage                                                     |
| ------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------ |
| [Frontend](apps/frontend/tests/system-status.test.tsx) | `pnpm --filter @ts-fullstack/frontend test` | Dashboard status and refresh behavior with mocked API calls. |
| [Backend](apps/backend/tests/app.test.ts)              | `pnpm --filter @ts-fullstack/backend test`  | Hono health and readiness endpoints with a mocked database.  |
| [Shared](packages/shared/tests/health.test.ts)         | `pnpm --filter @ts-fullstack/shared test`   | Valid and invalid responses for the Zod health schema.       |

The [frontend Vitest configuration](apps/frontend/vitest.config.ts) runs React Testing Library
in jsdom. Use `user-event` to simulate interactions. The [test setup](apps/frontend/tests/setup.ts)
loads `jest-dom` assertions and cleans up rendered components after each test.

The Vitest suites run without a live API or PostgreSQL instance.

### End-to-end tests with Playwright

Run `pnpm test:e2e` from the workspace root with the frontend, backend, and database running.
[Playwright Test](playwright.config.ts) uses headless Chromium and defaults to
[http://frontend:5173](http://frontend:5173). Set `FRONTEND_URL` to target another running instance.

The [system tests](e2e/system.spec.ts) check that all three services appear online, verify the
health and readiness responses, and confirm that **Refresh** triggers both requests.
They also cover navigation to Settings, reloading that page, and horizontal overflow on mobile.

| Command                | Purpose                                                 |
| ---------------------- | ------------------------------------------------------- |
| `pnpm test:e2e:list`   | List tests without running them.                        |
| `pnpm test:e2e:ui`     | Explore and rerun tests in Playwright UI mode.          |
| `pnpm test:e2e:report` | Serve the latest HTML report from `playwright-report/`. |

Playwright saves traces and screenshots for failed browser tests in `test-results/`.
Use Playwright MCP for interactive checks against the same running dashboard.

## GitHub Actions

[CI](.github/workflows/ci.yml) runs on pushes and pull requests targeting `main`
and manual dispatch. The Ubuntu runner uses Node 24, pinned pnpm and a PostgreSQL
17 service. It installs with the frozen lockfile, runs `pnpm validate`, checks and
applies migrations, installs Chromium and starts both apps on the runner.
It polls the frontend's `/api/ready` proxy before running `pnpm test:e2e`.
Reports and failure diagnostics (test results and application logs) have seven-day
retention. To reproduce coverage locally, include migration checks and application
alongside `pnpm validate:full`.

## Restarting and troubleshooting

Run Docker commands from the **host** checkout with the same project environment.

```bash
docker compose ps
docker compose logs --tail=100 dev frontend backend db
```

- **One server stopped responding.** Run `docker compose restart frontend` or
  `docker compose restart backend`. For a database restart, run `docker compose restart db`
  and wait for healthy status before retrying readiness.
- **Restart the whole workspace.** Close the remote VS Code window to stop Compose,
  then reopen in the container. For Dockerfile, mount or lifecycle changes use
  **Dev Containers: Rebuild Container**. Save work first. Named volumes and the
  host configuration survive normal rebuilds. Files elsewhere in the container
  can disappear. A bare Compose restart of `dev` skips the watcher startup hook.
- **Build or mount fails.** Open **Dev Containers: Show Container Log**. Check
  Docker Desktop, WSL integration, the host configuration path and write permissions.
  If ports 5173 or 3000 are occupied, stop the conflicting project first.
  Separate volume names do not isolate published ports.
- **Apps wait indefinitely or initialization is incomplete.** Check the creation
  log for the first install, build or migration error. Confirm the pinned pnpm
  version, matching manifests and lockfile, registry access and healthy database.
  After fixing the cause, rebuild or run the following from `/workspace` in `dev`.
  This reapplies pending migrations. Never create the marker manually.

  ```bash
  bash .devcontainer/setup.sh && bash .devcontainer/start.sh
  ```

- **Stale types or stopped watchers.** Check Supervisor status and logs above.
  Fix compiler errors, run `pnpm build` and restart the affected watcher.
  If the Supervisor socket is unavailable, check the dev service logs and reopen
  through Dev Containers.
- **Missing logins or empty database after moving a project.** Check the original
  Compose project name, Docker context and host configuration path before signing
  in again or applying migrations. Preserve the original volumes.
- **Codex reports a bubblewrap namespace error.** The Docker runtime can restrict
  Linux user namespace creation required by the Codex shell sandbox. This can
  prevent even read-only commands from starting. Use the normal approval flow for
  narrowly scoped commands and report sandbox failures separately from application
  errors. Do not disable the sandbox, change Docker security policies or add capabilities
  as a workaround.
