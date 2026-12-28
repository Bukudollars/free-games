# Workspace instructions

Use [PROJECT_MAP.md](PROJECT_MAP.md) to find the affected code, tests and rules. Read only the relevant sections, including cross-system dependencies. Inspect existing implementations and tests first.

- Work in the Node 24 dev container. Use pinned pnpm, the sole pnpm lockfile and project-local tools. Preserve install safeguards. Never edit generated files manually.
- Prefer scoped searches and targeted patches. Follow existing patterns, strict TypeScript and shared contracts. Add regression coverage for fixes. Preserve unrelated changes.
- Leave credentials, host resources, security settings and user data alone. Ask before destructive operations, deployment, publishing or pushing. Use normal approval for sandbox failures.
- Check running services before starting anything. Avoid duplicate servers and watchers.

## Task guides

| When changing                                      | Read                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| React, routing, styles, queries or browser flows   | [Frontend](docs/frontend.md)                                                          |
| Contracts, Hono, OpenAPI, PostgreSQL or migrations | [API and database](docs/api.md)                                                       |
| Test suites or CI                                  | [Testing](docs/testing.md)                                                            |
| Container, service or sandbox setup                | [Services](docs/services.md)                                                          |
| Hex simulation, presentation or gameplay tests     | [Hex conventions](docs/hex.md) and affected [rule topics](PROJECT_MAP.md#hex-tactics) |

## Gameplay documentation

| File                                     | Responsibility                                   |
| ---------------------------------------- | ------------------------------------------------ |
| [FEATS.md](FEATS.md)                     | Shared feats, eligibility and feat mechanics     |
| [classes/FIGHTER.md](classes/FIGHTER.md) | Fighter statistics, abilities and progression    |
| [classes/RANGER.md](classes/RANGER.md)   | Ranger statistics, Hunt Prey and specializations |

Consult FEATS.md for shared feats and the relevant class file for class abilities. Link to authoritative shared rules instead of duplicating them. Verify implementation independently of documentation. Preserve established gameplay decisions during refactoring.

## Rules precedence

Follow explicit user instructions, then applicable class exceptions, rest rules, shared magic rules, general combat and external guidance, in that order. Preserve established mechanics and balance. Update affected docs for requested gameplay changes. For new or ambiguous mechanics follow [research requirements](COMBAT_RULES.md#research-requirements) and [reference assignments](COMBAT_RULES.md#external-rules-references).

## E2E testing in the dev container

Run Playwright with X11 to avoid WebGL startup failures in headless Chromium under Wayland. Scope the workaround to each command.

- For [E2E tests](docs/testing.md#end-to-end-tests-with-playwright), run `env -u WAYLAND_DISPLAY XDG_SESSION_TYPE=x11 pnpm test:e2e`. Append any test filters as usual.
- For full validation, run `env -u WAYLAND_DISPLAY XDG_SESSION_TYPE=x11 pnpm validate:full`.

## Completion

From the root, run `pnpm exec biome check --write <changed source paths>` and review fixes. Run `pnpm validate` (check, build, typecheck, tests). For user flows, integrations or E2E changes use the [full validation command above](#e2e-testing-in-the-dev-container) to include Playwright. Never suppress failures. Review the Git diff and report changes, files, checks, blockers and assumptions.
