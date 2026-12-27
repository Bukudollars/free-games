# Agent Development Instructions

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

## Turn-Based Combat System

This section is the authoritative design specification for Hex Tactics. Apply it to
the tactical simulation in `apps/frontend/src/lib/hex/` and its combat UI. Rune
Arena is a separate encounter with its own rules.

**Current implementation.** Hex Tactics supports Move, Basic Attack, Power Attack, Aimed Shot, Defend, Drink Potion, and End Turn.
The Ranger's Pistol Shot, Mage's Magic Bolt, and Cleric's Holy Light are ranged
basic attacks costing 1 AP. They use DEX, INT, and WIS respectively. Holy Light
uses the six-hex bolt range and alternates Suzie's embedded `SpellCast` and
`Blessing` animations without adding a status effect. The spell actions below are planned.
Each wave starts a new combat with a fresh initiative roll. A round is one pass
through the initiative order within that combat.

### Design Philosophy

The game uses a custom turn-based tactical RPG combat system inspired by D&D 5e and Pathfinder 2e.

- D&D 5e-style bounded accuracy and attribute modifiers.
- Pathfinder 2e-style three-action economy.
- Pathfinder 2e-style degrees of success.
- Pathfinder 2e-style multiple attack penalties.
- Tactical positioning using a hexagonal grid.
- Gradual numerical progression.
- Character customization through future feats and abilities.
- These are design inspirations. Do not automatically introduce additional tabletop rules unless explicitly requested.

### External Rules References

Use these sources for design guidance when researching, implementing, or expanding Hex Tactics. The topics below assign a primary reference to each mechanic. Listing a topic does not authorize its implementation.

#### Pathfinder 2e — Archives of Nethys

Use [Archives of Nethys](https://2e.aonprd.com/) for tactical mechanics and action economy. Prefer Pathfinder 2e Remastered rules unless the project explicitly specifies otherwise.

- Three-action economy, combat actions, multiple attack penalties, and action-based spellcasting.
- Four degrees of success, critical successes and failures, and natural 20 and natural 1 adjustments.
- Tactical combat and positioning, flanking, cover, concealment, and difficult terrain.
- Reactions, attacks of opportunity, and special combat maneuvers.
- Character feats, weapon traits, conditions, and status effects.

#### Dungeons & Dragons 5e — 5e SRD

Use the [5e SRD](https://www.5esrd.com/) for character statistics and numerical scaling. Prefer the 2014-era rules unless explicitly instructed otherwise.

- Core ability scores and modifiers, bounded accuracy, Armor Class, proficiency bonus progression, and initiative.
- Hit points, hit dice, weapon damage dice, saving throws, and skill checks.
- Character level progression and experience points.
- Equipment and armor statistics, damage types, resistances, and immunities.
- Monster statistics and baseline numerical balancing.

### Rules Precedence

Resolve gameplay decisions in descending order of authority.

1. Explicit user instructions.
2. Established custom rules in `AGENTS.md`.
3. Existing intentional project-specific design decisions.
4. The designated external reference for the mechanic.
5. A proposed custom solution consistent with the design philosophy.

External references never automatically override established project rules. If the sources disagree, use the tactical and numerical responsibilities above. Avoid combining incompatible bonuses, progression systems, or calculations. For example, the automatic leveling rule below takes precedence over external XP and proficiency tables.

### Research Requirements

For a new gameplay mechanic or an ambiguous rule, first check for a project override. When web access is available, consult the designated site and verify the specific rule, action, condition, feat, spell, item, or creature entry before implementation. If a reference is inaccessible, disclose the limitation and identify any unverified claims.

Document significant deviations from the source and include direct entry URLs in design documentation where useful. Routine refactoring and changes that leave gameplay rules intact require no external research.

### Hybrid Ruleset Restrictions

Require an explicit design decision before introducing any of these mechanics.

- Pathfinder's level-based proficiency scaling or full numerical progression.
- D&D's standard action, bonus action, and movement economy.
- D&D's automatic critical hits or advantage and disadvantage system.
- Square-grid movement assumptions or tabletop mechanics that conflict with existing game systems.

### Digital Game Adaptation

Adapt mechanics to the Babylon.js turn-based browser game. Convert spatial measurements to hex distances using a configurable conversion. Preserve the three-action economy, bounded accuracy, and consistent numerical scaling.

Keep calculations deterministic, testable, and independent of rendering and animation. Automate tabletop bookkeeping and avoid complexity that adds no gameplay value.

### Content and Licensing

Use both websites as rules and design references. Write original implementation code and game-facing descriptions. Do not indiscriminately copy site content, artwork, character descriptions, lore, or proprietary assets. Verify applicable licensing and attribution requirements before incorporating third-party content.

Keep game data independent of website availability. Never introduce a runtime dependency on either reference website without explicit authorization.

### Core Attributes

Every character has six core attributes.

- STR — Strength
- DEX — Dexterity
- CON — Constitution
- INT — Intelligence
- WIS — Wisdom
- CHA — Charisma

Calculate each modifier with `Math.floor((attributeScore - 10) / 2)`.

| Score    | 8   | 10  | 12  | 14  | 16  | 18  | 20  |
| -------- | --- | --- | --- | --- | --- | --- | --- |
| Modifier | -1  | +0  | +1  | +2  | +3  | +4  | +5  |

### Derived Statistics

Every character must support the following statistics.

- Current HP
- Maximum HP
- Armor Class (AC)
- Movement Speed
- Initiative
- Proficiency Bonus
- Attack Bonus
- Weapon Damage
- Attack Range
- Maximum Action Points
- Remaining Action Points
- Attacks Made This Turn

Use bounded accuracy. Do not automatically add character level to attack rolls, defenses, or skill checks.

Starting proficiency bonus is +2.

### Automatic Leveling

- Heroes start each run at level 1. Award one level to every party member on each wave victory, including the final victory and fallen allies. Defeat and individual kills grant no levels.
- Use fixed class HP gains plus the Constitution modifier, with a minimum gain of 1 max HP. Knight uses Fighter (6), Mage uses Wizard (4), Ranger uses Ranger (6), and [Cleric](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/cleric/) uses 5. Configure these values in `lib/hex/config.ts`.
- Each victory automatically adds 2 to the hero's primary attack score up to 20 (Knight STR, Mage INT, Ranger DEX, Cleric WIS). Once the primary is capped, subsequent victories raise CON by 2 up to 20. This adapts the [5e SRD ability score improvement](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard) to the short wave schedule.
- Recalculate attack, damage, and AC from the new modifiers. Use updated DEX for the next initiative roll. Apply the new CON modifier to the current level's HP gain and future gains only. Preserve current HP and defeated status until the next wave restores the party to its new maximum. Keep enemy scaling independent.
- Show automatic gains on victory and in the combat log. Carry levels into the next wave. Restart and Play Again start a fresh run.
- Keep leveling deterministic. No XP tracking, manual choices, or extra combat rolls are required.

### Hexagonal Grid

- Use a horizontal, pointy-top hexagonal grid on the Babylon.js XZ plane.
- Use axial coordinates `(q, r)` for logical positioning.
- Each hex has six neighbor directions. Exclude neighbors outside the grid.
- Default hex radius is 1 world unit.
- Default test grid is 12x12.
- Grid dimensions and hex size must be configurable.
- Movement and attack ranges are measured in hexes.
- Use hex distance for all gameplay ranges.
- Use A* pathfinding.
- Characters cannot move through blocked or occupied hexes.
- Only one living character may occupy a hex.
- Logical grid coordinates are authoritative.
- World positions are derived from grid coordinates.

### Initiative and Turn Order

- Initiative = 1d20 + Dexterity modifier.
- Roll initiative at the beginning of combat.
- Characters act in descending initiative order.
- Maintain initiative order throughout combat.
- Each living character receives one turn per round.
- Skip defeated characters.
- Begin a new round after all eligible characters have acted.

### Action Economy

Each character receives 3 action points (AP) at the beginning of their turn.

The table gives the default costs in AP.

| Action         | AP Cost |
| -------------- | ------- |
| Move           | 1       |
| Basic Attack   | 1       |
| Defend         | 1       |
| Drink Potion   | 1       |
| Power Attack   | 2       |
| Aimed Shot     | 2       |
| Standard Spell | 2       |
| Powerful Spell | 3       |
| End Turn       | 0       |

- Characters may perform actions in any valid order.
- Characters may repeat actions when sufficient AP remains.
- Unused AP does not carry over.
- Automatically end the turn when AP reaches zero and the current action finishes.
- Players may voluntarily end their turn.
- Invalid or cancelled actions do not consume AP.
- Action costs must be configurable.
- Defend gives +2 AC until the start of the defender’s next turn. It costs 1 AP,
  cannot stack, and leaves attack penalties unchanged. All classes can defend
  without equipment. This adapts the timing of [Raise a Shield](https://2e.aonprd.com/Actions.aspx?ID=2316)
  with a fixed configurable bonus.
- Drink Potion costs 1 AP. Every combatant starts each wave with one charge.
  Stamina uses Constitution. Adapt the [Healing Potion](https://2e.aonprd.com/Equipment.aspx?ID=2943)
  with fixed healing of 5 + CON modifier (minimum 1), capped at missing HP.
  Only injured living characters can drink. Enemies drink at or below 25% HP.
- Aimed Shot is a Ranger-only 2 AP pistol attack with +2 to hit, normal range
  and damage, and one attack toward subsequent penalties, hit or miss. This
  adapts [Hunter’s Aim](https://2e.aonprd.com/Feats.aspx?ID=4867) from level 1.
  Any hostile qualifies because hunted prey, cover and concealment are absent.
  Move to Aimed Shot costs 3 AP for one move and one shot.
- Power Attack costs 2 AP and requires melee range when the strike resolves. Adapt
  [Vicious Swing](https://2e.aonprd.com/Feats.aspx?ID=4775) with one attack roll at
  the current penalty and one extra weapon die on a hit, without level scaling.
  Add the damage modifier once and double the whole result on a critical hit.
  Hit or miss, count two attacks for subsequent penalties.
- Spell actions are reserved for future implementation.

### Movement

- Default movement speed is 6 hexes per Move action.
- A Move action costs 1 AP regardless of distance traveled within the movement allowance.
- Movement may be repeated if AP remains.
- Tile clicks preview actions and AP costs. Confirming Move to attack bundles ordinary
  [moves](https://2e.aonprd.com/Actions.aspx?ID=2305) and one
  [attack](https://2e.aonprd.com/Actions.aspx?ID=2306) only when the entire sequence is affordable.
  Choose a reachable landing hex for precise positioning or an enemy for the shortest
  approach into ability range. An enemy already in range offers a direct attack.
  All targeted abilities, including Power Attack, use this shared planner.
  Reserve the full movement and ability cost before offering the sequence.
  Move to Power Attack costs 3 AP for one move and one strike. Self actions stay stationary.
- Validate the complete path before committing movement.
- Preview reachable tiles and movement paths.
- Rotate characters toward their movement direction.
- Animate movement smoothly between hex centers.

### Attack Rolls

Resolve a default melee attack with `1d20 + STR modifier + proficiency bonus - multiple attack penalty`.

- Compare the final result against the target's AC.
- Default melee attack range is 1 hex.
- Validate range, target, occupancy, and available AP before attacking.
- Attack attributes must be configurable to support future ranged, finesse, and magical weapons.

### Multiple Attack Penalty

| Attack This Turn     | Penalty |
| -------------------- | ------- |
| First                | 0       |
| Second               | -5      |
| Third and subsequent | -10     |

- Count all committed attacks, including misses.
- Movement does not reset the penalty.
- Reset the attack counter at the beginning of each character's turn.
- Apply the penalty exactly once. The table shows signed adjustments. When subtracting the penalty in the attack formula, use its magnitude (0, 5, or 10).

### Degrees of Success

Use the final attack total to determine the initial degree of success.

- Critical Success — `Result >= AC + 10`
- Success — `Result >= AC and < AC + 10`
- Failure — `Result > AC - 10 and < AC`
- Critical Failure — `Result <= AC - 10`

Apply natural dice adjustments to the initial degree.

- Natural 20 improves the result by one degree.
- Natural 1 reduces the result by one degree.
- Clamp the result between Critical Failure and Critical Success.

### Damage

Default melee weapon damage is `1d8 + STR modifier`.

- Successful attacks deal normal damage.
- Critical successes deal double total damage.
- Failures and critical failures deal no damage.
- Minimum damage on a successful attack is 1.
- Weapon damage dice must be configurable.
- HP cannot fall below zero.
- Defeated characters are removed from active combat and release their occupied hex.

### Combat Presentation

Use Babylon.js for 3D rendering and GLB character models.

Support the animation mappings `Idle`, `Walk`, `Attack1`, `Attack2`, `Hit`, and `Death`.

- Use Babylon.js `AnimationGroup` objects.
- Alternate between available attack animations.
- Rotate characters toward their attack target.
- Prevent overlapping actions and duplicate input.
- Gameplay calculations must remain independent of animation playback.
- Missing animations must never prevent combat from progressing.

### Grid Highlighting

- White — Hovered hex.
- Yellow — Selected character.
- Blue — Reachable movement tiles.
- Red — Valid attack targets.
- Display a movement path preview before confirmation.
- Right-click or Escape cancels the current selection.

### Combat Interface

The combat HUD should provide the following information and controls.

- Active character name.
- Current and maximum HP.
- Three action point indicators.
- Available actions.
- Initiative order.
- End Turn button.
- Combat log.
- Dice roll breakdowns.
- Damage results.
- Victory and defeat notifications.

### Enemy AI

- Enemy characters follow the same combat rules as players.
- Enemies use the same action economy, movement, attack calculations, and penalties.
- Basic melee enemies approach the nearest reachable hostile target.
- Attack when within range.
- End the turn when no useful legal action remains.
- Prevent infinite AI decision loops.

### Architecture and Development Rules

Keep these responsibilities separate.

| Component             | Responsibility                                              |
| --------------------- | ----------------------------------------------------------- |
| `HexGrid`             | Coordinate conversion, neighbors, and distances             |
| `HexTile`             | Tile coordinates, blocking, and occupancy                   |
| `Pathfinder`          | Reachable tiles and legal routes                            |
| `CombatManager`       | Authoritative combat state, action validation, and outcomes |
| `TurnManager`         | Initiative order, rounds, and turn resets                   |
| `Character`           | Attributes and derived statistics                           |
| `CombatCalculator`    | Dice, attack penalties, degrees of success, and damage      |
| `AnimationController` | Animation mapping and playback                              |
| `EnemyAI`             | Selection of legal enemy actions                            |
| `CombatUI`            | Input, HUD, and combat feedback                             |

Adapt these responsibilities to the existing project architecture without unnecessarily duplicating systems.

- Keep combat logic independent of Babylon.js rendering.
- Keep combat rules centralized and configurable.
- Avoid hardcoded character-specific behavior.
- Use a centralized dice rolling utility.
- Support seeded randomness for deterministic testing.
- Validate actions before modifying game state.
- Maintain a single authoritative combat state.
- Never use animation state as the source of truth for gameplay.
- Design combat logic so it can be moved to an authoritative server in the future.
- Do not introduce real-time combat mechanics, attack cooldowns, or stamina-based action systems unless explicitly requested.

### Future Expansion

Allow for the following additions without implementing them prematurely.

- Character classes
- Feats
- Equipment
- Expanded ranged combat beyond the current basic attacks
- Spellcasting
- Status effects
- Reactions
- Attacks of opportunity
- Difficult terrain
- Elevation
- Cover
- Area-of-effect abilities
- Damage types and resistances
- Multiplayer combat

### Testing Requirements

When modifying combat-related code, cover the following cases.

- Hex coordinate conversion.
- Hex distance and neighboring tiles.
- Pathfinding around obstacles.
- Occupied tile restrictions.
- Action point consumption and reset.
- Initiative and round progression.
- Multiple attack penalties.
- All four degrees of success.
- Natural 1 and natural 20 adjustments.
- Damage calculation.
- Character death and tile release.
- Enemy turn completion.
- Victory and defeat conditions.
- One level per victorious wave, class HP gains, carryover, and reset on replay.

### Change Management

Treat these combat rules as the project's established design decisions.

- Preserve these mechanics during refactoring.
- Do not silently change combat formulas or balancing rules.
- When the user explicitly changes a combat mechanic, update `AGENTS.md` alongside the implementation.
- Clearly distinguish implemented features from planned features.
- Do not assume that documenting a feature means it has already been implemented.
