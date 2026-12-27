# API and database

## Architecture

- **Frontend** — In `apps/frontend/src/`, keep React components in `components/`, TanStack Query hooks in `hooks/`, and API calls in `lib/`.
- Edit TanStack Router routes in `apps/frontend/src/routes/`. Frontend type checking regenerates `routeTree.gen.ts`. To regenerate it independently, run `pnpm --filter @ts-fullstack/frontend routes:generate`.
- **API boundary** — Use the typed Hono client in `apps/frontend/src/lib/api.ts` for same-origin `/api/*` requests. Vite proxies these requests to `BACKEND_URL`, defaulting to `http://backend:3000`. Keep Docker hostnames out of browser code.
- **Backend** — Define routes in `apps/backend/src/routes/` and register handlers on the `OpenAPIHono` instance in `apps/backend/src/app.ts`. Chain `.openapi()` calls so the exported `AppType` includes new endpoints. Keep server startup and shutdown in `apps/backend/src/index.ts`.
- **Database** — Keep PostgreSQL access in the backend. Reuse the Drizzle client in `apps/backend/src/db/client.ts` and define tables in `apps/backend/src/db/schema.ts`. Keep `/api/health` independent of the database and check connectivity in `/api/ready`.
- **Shared contracts** — Put reusable Zod schemas and inferred types in `packages/shared/src/` and export them from its `index.ts`. When changing an API contract, update affected consumers and run `pnpm validate` from the workspace root.

## API documentation

- Use `createRoute` from `@hono/zod-openapi` following `apps/backend/src/routes/system.ts`. Give each operation a unique `operationId`, a tag, and a summary. Document success and error responses with their HTTP status codes and shared Zod schemas.
- Keep the generated OpenAPI 3.1 document at `/api/openapi.json` and the Scalar reference at `/api/docs` behind the existing `NODE_ENV !== "production"` guard.
- When changing a contract, update `apps/backend/tests/app.test.ts` to check the generated paths and status codes alongside handler responses. For readiness, cover both HTTP 200 and HTTP 503 using the mocked database.
- For Scalar changes, open `http://frontend:5173/api/docs` in Playwright MCP. Use **Test** and **Send** for `GET /api/health` and `GET /api/ready`. Verify the live responses, check that the specification and `/favicon.svg` load, and inspect console errors and failed requests.

## Full-Stack Feature Development

When implementing a feature spanning multiple layers, use the
following sequence where applicable:

1. Inspect existing implementations and regression tests.
2. Define shared Zod contracts and inferred types.
3. Update the database schema and generate migrations.
4. Implement validated backend routes and OpenAPI definitions.
5. Update the typed Hono RPC client and API functions.
6. Implement TanStack Query hooks and mutations.
7. Implement React components and TanStack Router routes.
8. Add focused unit, component, and end-to-end tests.
9. Verify user-facing behavior in Chromium.
10. Run the appropriate validation command and review the diff.

Skip layers that are not relevant to the requested feature.

Keep API contracts, database schemas, and UI state consistent.
Do not duplicate shared types or bypass Hono RPC with untyped
API requests when a typed endpoint is available.

## Database Development

- Use Drizzle ORM for application database access.
- Keep database access and credentials on the backend.
- Define schema changes in apps/backend/src/db/schema.ts.
- Generate migrations with pnpm db:generate.
- Review generated SQL before applying migrations.
- Run pnpm db:check to validate migration consistency.
- Apply reviewed migrations with pnpm db:migrate.
- Commit schema and migration changes together.
- Use parameterized queries and validate untrusted input.
- Never reset or delete database data without authorization.
- Never modify previously applied migrations casually.
