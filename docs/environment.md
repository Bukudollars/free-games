# Dev container

### Storage and project isolation

[Compose](../compose.yaml) bind-mounts the checkout at `/workspace`. Named volumes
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

1. [Dev Containers](../.devcontainer/devcontainer.json) starts all four services.
   The backend waits for PostgreSQL's `pg_isready` health check. The dev service
   launches Supervisor with the watchers initially stopped.
2. On creation, [setup.sh](../.devcontainer/setup.sh) prepares permissions and caches,
   clears `/workspace/node_modules/.workspace-ready`, runs `pnpm install --frozen-lockfile`,
   builds the shared package and backend (including API declarations), then runs
   `pnpm db:migrate`. It creates the marker only after those steps succeed, then
   registers MCP tools and checks the installed commands.
3. The application containers poll every two seconds for the marker, the shared
   `packages/shared/dist/index.js` and a resolvable local executable package
   (`vite` or `tsx`). Each then runs its own `npm run dev` script.
   The marker persists across restarts. It signals completed setup, not live API health.
4. On each Dev Containers start, [start.sh](../.devcontainer/start.sh) checks the
   marker, waits up to about 30 seconds for Supervisor and starts any missing watchers.
   An ordinary restart does not reinstall dependencies or apply new migrations.

### TypeScript watchers

[Supervisor](../.devcontainer/supervisord.conf) restarts exited watchers.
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
  describe Radix variants even though [components.json](../apps/frontend/components.json)
  selects **base-nova** with **Base UI**. Verify the style-specific manifest before
  installation. Use `pnpm --dir apps/frontend exec shadcn add <component>` and review
  generated code and dependency changes. Keep Radix primitives out of Base UI components.

### Tool versions and limits

The [dev image](../.devcontainer/Dockerfile) pins globally installed npm tools.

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
