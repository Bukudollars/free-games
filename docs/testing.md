# Testing and CI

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
