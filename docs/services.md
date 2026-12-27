# Services and sandbox

## Development Services

Docker Compose manages the application services.

- Frontend: http://frontend:5173
- Backend: http://backend:3000
- PostgreSQL: db:5432
- API documentation: http://frontend:5173/api/docs
- OpenAPI: http://frontend:5173/api/openapi.json

Check service availability before starting additional servers.

Use these endpoints for troubleshooting:

- GET /api/health
- GET /api/ready

The dev container automatically starts shared-package and
backend-declaration TypeScript watchers.

Watcher logs:

- ~/.cache/devcontainer/shared-watcher.log
- ~/.cache/devcontainer/backend-types-watcher.log

If generated types appear stale, inspect the watchers and run
pnpm build when necessary.

Do not start duplicate development servers or watchers.

## Sandbox Compatibility

The Docker runtime currently restricts Linux user namespace
creation required by the Codex shell sandbox.

- Use the normal approval mechanism when sandbox execution fails.
- Do not disable sandbox protections automatically.
- Do not modify Docker security policies or grant additional
  Linux capabilities without explicit authorization.
- Keep approval requests narrowly scoped to the required task.
- Report sandbox failures separately from application failures.

If headless Chromium reports WebGL unavailable and ANGLE logs a missing `VK_KHR_wayland_surface`, retry with `env -u WAYLAND_DISPLAY pnpm validate:full`. This affects only the test process and its children.
