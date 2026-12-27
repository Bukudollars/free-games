# Agent Development Instructions

## Table of Contents

1. [Environment](#environment)
1. [Architecture](#architecture)
1. [API documentation](#api-documentation)
1. [Tool Selection](#tool-selection)
1. [Workflow](#workflow)
1. [Code Quality](#code-quality)
1. [Validation](#validation)
1. [Testing](#testing)
1. [Security](#security)
1. [Completion](#completion)
1. [Frontend and UI Development](#frontend-and-ui-development)
1. [Full-Stack Feature Development](#full-stack-feature-development)
1. [Database Development](#database-development)
1. [TanStack Query Conventions](#tanstack-query-conventions)
1. [Development Services](#development-services)
1. [Dependencies and Generated Files](#dependencies-and-generated-files)
1. [Continuous Integration](#continuous-integration)
1. [Agent Execution Boundaries](#agent-execution-boundaries)
1. [shadcn Registry Compatibility](#shadcn-registry-compatibility)
1. [Sandbox Compatibility](#sandbox-compatibility)
1. [Gameplay Rules Documentation](#gameplay-rules-documentation)

## Environment

- Node.js 24 LTS.
- All development takes place inside a dev container.
- Use pnpm and keep pnpm-lock.yaml as the only package lockfile.
- Use project-local development tools wherever possible.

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

## Tool Selection

- Prefer non-interactive tools with predictable exit codes and concise, structured output.
- Use `rg` for text searches, `fd` for file discovery, and `jq` to extract relevant JSON fields when available.
- Use language server or syntax-aware tools for symbol references and refactors when available.
- Start with scoped searches, line ranges, and diff summaries. Expand the context when needed to understand dependencies or diagnose failures.
- Prefer targeted patches and review the resulting diff. Keep validation output concise while preserving errors and exit codes.

## Workflow

1. Inspect existing code and tests before making changes.
2. Understand the requirements and relevant architecture.
3. Implement the smallest complete solution.
4. Run formatting, linting, type checking, and tests.
5. Validate user-facing changes in a browser when applicable.
6. Review the final Git diff.

## Code Quality

- Prefer TypeScript with strict mode enabled.
- Follow existing architectural patterns.
- Avoid unnecessary dependencies.
- Add regression tests for bug fixes.
- Do not disable tests or suppress errors to make validation pass.

## Validation

Run commands from the workspace root.

- Use the project-local Biome configuration in `biome.json` for formatting, linting, and import organization.
- Use `pnpm exec biome check --write <paths>` to apply safe fixes to files you changed. Review the diff.
- Use `pnpm format:check`, `pnpm lint`, or `pnpm check` for focused feedback.
- Run `pnpm validate` before completion. It runs `pnpm check`, `pnpm build`, `pnpm typecheck`, and `pnpm test` in order and stops on the first failure.
- For changes to user flows, service integration, or end-to-end tests, run `pnpm validate:full`. It includes `pnpm validate` followed by `pnpm test:e2e`.

Do not claim that validation passed unless it was executed successfully.

## Testing

### Unit and component tests with Vitest

- Run `pnpm test` for all Vitest suites. For a focused run, use `pnpm --filter @ts-fullstack/frontend test`, substituting `@ts-fullstack/backend` or `@ts-fullstack/shared` as needed. Use `test:watch` for interactive development.
- Add tests under the affected package's `tests/` directory. Use `.test.ts` or `.test.tsx` and import test helpers explicitly from `vitest`.
- **Frontend** — Use React Testing Library with jsdom and `user-event` for interactions. The setup in `apps/frontend/tests/setup.ts` provides `jest-dom` matchers and automatic cleanup. Mock API calls and use a fresh QueryClient per test for components that use TanStack Query.
- **Backend** — Exercise Hono routes with `app.request()` and mock the database client for unit tests. Cover successful responses and failure paths.
- **Shared** — Test Zod schemas with valid and invalid inputs, including missing required fields.

### End-to-end tests with Playwright

- Run `pnpm test:e2e` against the running frontend, backend, and PostgreSQL services. The root `playwright.config.ts` uses headless Chromium and defaults to `http://frontend:5173`. Set `FRONTEND_URL` to target another instance.
- Add full-stack regression tests under `e2e/` using `*.spec.ts`. Follow `e2e/system.spec.ts` for role-based locators, retrying assertions, and checks against the live API.
- Use `pnpm test:e2e:list` to discover tests and `pnpm test:e2e --grep "refresh"` to run a matching scenario. Use `pnpm test:e2e:ui` for interactive debugging when a display is available.
- On failure, inspect traces and screenshots in `test-results/`. Use `pnpm test:e2e:report` to serve the HTML report from `playwright-report/`.
- For UI changes, also perform the interactive browser checks under Frontend and UI Development.

## Security

- Never commit secrets or credentials.
- Do not access host resources outside the workspace.
- Ask before performing destructive or irreversible operations.
- Do not deploy, publish packages, or push changes without authorization.

## Completion

Report:

- Changes implemented.
- Files modified.
- Tests and validation performed.
- Remaining issues and assumptions.

## Frontend and UI Development

### Design System

- Use shadcn/ui components whenever available.
- Use Tailwind CSS for styling and layout.
- Use Lucide React for icons.
- Use semantic theme tokens instead of hardcoded colors.
- Reuse existing components before creating new ones.
- Do not introduce another UI component library.

### Implementation

- Use TypeScript with strict typing.
- Build responsive, mobile-friendly layouts.
- Support light and dark themes.
- Include loading, empty, error and success states.
- Use accessible labels and semantic HTML.
- Maintain consistent spacing and typography.

### Agent Tools

- Use shadcn MCP to discover existing components when available.
- Use the shadcn CLI to install missing components.
- Use TanStack Router Devtools to inspect route matches and React Query Devtools to inspect cached queries and refetches in development.
- Verify UI changes with Playwright MCP in Chromium. Use the installed `playwright-cli` if MCP is unavailable.
- Open `http://frontend:5173` from the dev container. Docker Compose starts the services automatically. Use `http://localhost:5173` from the host browser.
- Inspect browser console errors and failed requests.
- Validate desktop, tablet and mobile layouts.

### Completion Criteria

- No TypeScript errors.
- No browser console errors.
- Relevant tests pass.
- Keyboard navigation works.
- Responsive layouts are verified.
- Existing design patterns are preserved.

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

## TanStack Query Conventions

- Keep query and mutation hooks in the frontend hooks directory.
- Use stable, descriptive query keys.
- Reuse the configured QueryClient.
- Invalidate affected queries after successful mutations.
- Handle loading, error, empty, and success states.
- Do not duplicate server state in unnecessary React state.
- Follow existing retry, caching, and refetching conventions.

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

## Dependencies and Generated Files

- Preserve the pinned pnpm version and frozen lockfile.
- Prefer existing dependencies before adding new packages.
- Review dependency changes and installation policies.
- Do not bypass supply-chain safeguards to resolve installation
  failures.
- Do not manually edit generated route trees or build output.
- Do not commit node_modules, caches, test reports, temporary
  screenshots, or browser session artifacts.

## Continuous Integration

GitHub Actions runs the full-stack validation workflow in
.github/workflows/ci.yml.

- Reproduce CI failures locally when possible.
- Use gh run list to inspect recent workflow executions.
- Use gh run view --log-failed to inspect failed steps.
- Fix the underlying failure rather than weakening validation.
- Preserve compatibility with both Docker Compose development
  and the clean GitHub Actions runner.
- Do not push changes or trigger deployments without approval.

## Agent Execution Boundaries

- Codex is the primary coding agent for this workspace.
- Use registered MCP tools when available.
- Prefer the installed Playwright MCP server for interactive
  browser verification.
- Use project-local Playwright Test for repeatable E2E tests.
- Do not assume optional MCP servers are installed.
- Do not inspect, expose, or modify authentication credentials.
- Preserve unrelated user changes in the working tree.
- Do not use destructive Git or Docker cleanup commands without
  explicit authorization.
- Report unavailable tools, blocked validation, and unresolved
  assumptions instead of claiming success.

## shadcn Registry Compatibility

- The frontend uses the base-nova style with Base UI.
- Treat apps/frontend/components.json as the source of truth.
- Use shadcn MCP for component discovery and registry searches.
- MCP dependency metadata may describe Radix UI variants
  instead of the configured Base UI style.
- Verify style-specific registry manifests before installation.
- Do not introduce Radix UI primitives into Base UI components.
- Use the project-local shadcn CLI from apps/frontend.
- Review generated components and dependency changes.

## Sandbox Compatibility

The Docker runtime currently restricts Linux user namespace
creation required by the Codex shell sandbox.

- Use the normal approval mechanism when sandbox execution fails.
- Do not disable sandbox protections automatically.
- Do not modify Docker security policies or grant additional
  Linux capabilities without explicit authorization.
- Keep approval requests narrowly scoped to the required task.
- Report sandbox failures separately from application failures.

## Gameplay Rules Documentation

Before working on Hex Tactics, consult every document relevant to the change. Rune Arena uses separate rules.

| File                               | Consult before working on                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)             | Project instructions, development conventions and documentation references                   |
| [COMBAT_RULES.md](COMBAT_RULES.md) | Combat, action economy, movement, weapons, targeting, encounters, cover, combat UI and tests |
| [MAGIC_RULES.md](MAGIC_RULES.md)   | Spellcasting, spell progression, mana calculations, magical targeting, saves and resolution  |
| [REST_RULES.md](REST_RULES.md)     | Resting, HP and mana recovery, resource restoration and temporary wave scheduling            |
| [Fighter](classes/FIGHTER.md)      | Fighter attributes, exclusive Power Attack, starting equipment and progression               |
| [Ranger](classes/RANGER.md)        | Ranger attributes, longbow attacks, starting equipment and progression                       |
| [Wizard](classes/WIZARD.md)        | Wizard attributes, abilities, proficiencies, progression and spells                          |
| [Cleric](classes/CLERIC.md)        | Cleric attributes, abilities, proficiencies, progression and spells                          |

- Read the relevant class file before implementing or changing class mechanics. Consult all affected references for changes spanning multiple systems.
- Keep universal rules in the shared files and class abilities and spell libraries in their respective class files. Never grant another class's abilities implicitly. Divine Smite is reserved exclusively for the future Paladin.
- Keep playable class definitions in `apps/frontend/src/lib/hex/classes.ts`. Store class attributes, progression, attack profile, equipment, resources and loadout IDs together. Keep encounter placement and mutable combat state separate.
- Award party levels every second wave victory as specified in [automatic leveling](COMBAT_RULES.md#automatic-leveling).
- Define reusable enemy templates in `apps/frontend/src/lib/hex/monsters.ts` and wave placements in `encounters.ts`. Follow [monster instance rules](COMBAT_RULES.md#monsters-and-wave-formations). A class never determines team membership.
- Define reusable equipment in `apps/frontend/src/lib/hex/equipment.ts`. Assign item IDs by slot in `classes.ts`. Derive weapon and armor statistics from the loadout.
- Define reusable weapon feats in `apps/frontend/src/lib/hex/feats.ts`. Assign IDs through `featIds` in `classes.ts`. Weapon compatibility alone never grants a feat.
- Use [damage types and defenses](MAGIC_RULES.md#damage-types) for typed damage. Share area geometry between targeting and resolution as in [Burning Hands](MAGIC_RULES.md#burning-hands).
- Define reusable Hex Tactics spells in `apps/frontend/src/lib/hex/spells.ts`. Grant spell IDs through `spellIds` in `classes.ts`. Reuse the same definition and effect logic across classes.
- When adding a playable class, follow the existing class structure in a dedicated file under `classes/` and update the [class documentation index](MAGIC_RULES.md#class-documentation-index).
- Preserve established formulas and balancing values. Update affected documentation alongside explicitly requested gameplay changes. Check implementation status before assuming a documented feature exists.

### Resting changes

- Consult [REST_RULES.md](REST_RULES.md) before changing health or mana recovery, class resource recharge, encounter or wave recovery, campsites, inns or exploration rests. Update it with any explicitly requested rest changes.
- Carry the resolved party HP and MP into the next wave. Apply [rest recovery](REST_RULES.md#4-health-recovery) once after victory progression, including for fallen allies.
- Open [preparation](MAGIC_RULES.md#preparation) before the first battle and between waves. Apply the separate cantrip and leveled spell limits. Keep weapon and spell selection free. Intermission healing and potions cost no AP and still consume MP or charges. Carry potion charges across waves and refill only on long rests. Use the [shared mana formula](MAGIC_RULES.md#mana-progression) before rest recovery.
- Keep [temporary spell effects](MAGIC_RULES.md#implemented-combat-effects) in the combat simulation. Previews must never consume an effect or advance its duration.
- Use Raise Shield for the equipped shield action. Choose a casting hex and direction for cones, then confirm the complete movement and spell cost.
- Follow the [Magic Missile allocation rules](classes/WIZARD.md#magic-missile-special-rules). Preserve free targeting and explicit confirmation before moving or casting.
- Keep [intermission healing](COMBAT_RULES.md#encounter-completion-and-resting) separate from rest resolution. Reuse combat spell rolls and mana costs without advancing turns or spending AP.
- Keep the temporary wave scheduler separate from permanent recovery rules. Preserve configurable settings and centralize formulas outside class files.
- Never refill all resources automatically after every encounter or silently add passive HP or MP regeneration.

### Rules Precedence

Each document governs its own area. Resolve conflicts in this order.

1. Explicit user instructions.
2. Relevant class specification for class-specific exceptions.
3. [Rest rules](REST_RULES.md) for shared recovery and resting mechanics.
4. [Shared magic rules](MAGIC_RULES.md) for spellcasting and mana mechanics.
5. [General combat rules](COMBAT_RULES.md) for combat mechanics.
6. External tabletop references for design guidance.

Follow the [research requirements](COMBAT_RULES.md#research-requirements) and [reference assignments](COMBAT_RULES.md#external-rules-references). Use [Archives of Nethys](https://2e.aonprd.com/) for tactical inspiration and verification and the [5e SRD](https://www.5esrd.com/) for numerical guidance. Preserve custom rules over tabletop equivalents.
