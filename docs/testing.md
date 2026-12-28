# Testing and CI

Start with the smallest test that exercises the change. While iterating, rerun that test and add related suites as needed. Before finishing, run `pnpm validate` from the root. For user flows, integrations or E2E changes, run `pnpm validate:full`, which includes validation and Playwright.

### Unit and component tests with Vitest

- Start with one file, for example `pnpm --filter @ts-fullstack/frontend test system-status.test.tsx`. Substitute `@ts-fullstack/backend` or `@ts-fullstack/shared` and the relevant filename as needed. Omit the filename to test the package. Use `test:watch` for interactive development and `pnpm test` for all Vitest suites.
- Add tests under the affected package's `tests/` directory. Use `.test.ts` or `.test.tsx` and import test helpers explicitly from `vitest`.
- **Frontend** — Use React Testing Library with jsdom and `user-event` for interactions. The setup in `apps/frontend/tests/setup.ts` provides `jest-dom` matchers and automatic cleanup. Mock API calls and use a fresh QueryClient per test for components that use TanStack Query.
- **Backend** — Exercise Hono routes with `app.request()` and mock the database client for unit tests. Cover successful responses and failure paths.
- **Shared** — Test Zod schemas with valid and invalid inputs, including missing required fields.

### Headless Hex Tactics tests

For gameplay changes, start with the relevant headless suite, for example `pnpm --filter @ts-fullstack/frontend test:combat hex-feats.test.ts`. Omit the filename to run all simulation tests. The simulation project uses Node without jsdom, React Testing Library setup, a renderer or running services.

- Add gameplay tests in `apps/frontend/tests/hex-*.test.ts`. Keep component tests in `.test.tsx` and list new presentation-only TypeScript suites alongside the exclusions in `vitest.config.ts`.
- Construct a `CombatManager` with a seeded random function and fresh rules from `hex-fixture.ts`. Use `game.execute(command)` to isolate a single command.
- Use `simulateCombat(game, commands, decide)` from `lib/hex/combat-runner.ts` for queued commands and automatic enemy turns. It advances the supplied game and returns resolutions in order. Pass an empty queue to run opening enemy turns. Optional reactions default to passing.
- The UI consumes the same `runCombat` generator. Keep animation timing, prompts and HUD updates in the UI.

### End-to-end tests with Playwright

- Start with the affected scenario using `pnpm test:e2e --grep "refresh"`. Run `pnpm test:e2e` for all scenarios against the running frontend, backend, and PostgreSQL services. The root `playwright.config.ts` uses headless Chromium and defaults to `http://frontend:5173`. Set `FRONTEND_URL` to target another instance.
- Add full-stack regression tests under `e2e/` using `*.spec.ts`. Follow `e2e/system.spec.ts` for role-based locators, retrying assertions, and checks against the live API.
- Use `pnpm test:e2e:list` to discover tests. Use `pnpm test:e2e:ui` for interactive debugging when a display is available.
- On failure, inspect traces and screenshots in `test-results/`. Use `pnpm test:e2e:report` to serve the HTML report from `playwright-report/`.
- For UI changes, also perform the interactive browser checks under Frontend and UI Development.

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
