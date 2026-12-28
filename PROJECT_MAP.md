# Project map

Start with the row for your change. Follow linked rules only for affected mechanics. Use `rg -n '^#{2,4} ' <file>` to locate a section before reading a long specification.

## Application

For [GitHub Pages](README.md#standalone-github-pages-build), start with `apps/frontend/pages/index.html`, `src/pages.tsx` and `vite.pages.config.ts` in the frontend. See [publication workflow](.github/workflows/pages.yml) and [production smoke test](e2e/pages.smoke.ts).

Paths in this table are relative to [apps/frontend/src](apps/frontend/src/) unless shown otherwise.

| Task                              | Entry points                                                                                                                                     | Guide                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Launch or close Hex Tactics       | `routes/index.tsx` → `App.tsx` → `components/hex-combat.tsx`, `components/game-dialog.tsx`                                                       | [UI conventions](docs/frontend.md)                                                 |
| Settings, theme or service status | `routes/settings.tsx`, `index.css`, `components/system-status.tsx`, `hooks/use-health.ts`, `lib/health.ts`                                       | [Services](docs/services.md)                                                       |
| Routes or data fetching           | `router.ts`, `routes/`, `lib/query-client.ts`, `lib/api.ts`                                                                                      | [Frontend](docs/frontend.md)                                                       |
| Contracts, endpoints or storage   | [Shared schemas](packages/shared/src/), [Hono app](apps/backend/src/app.ts), [routes](apps/backend/src/routes/), [Drizzle](apps/backend/src/db/) | [API and migrations](docs/api.md)                                                  |
| Local setup or CI                 | [Compose](compose.yaml), [dev container](.devcontainer/), [CI](.github/workflows/ci.yml)                                                         | [Setup](README.md), [environment](docs/environment.md), [testing](docs/testing.md) |

## Hex Tactics

Simulation files live under [lib/hex](apps/frontend/src/lib/hex/). React controls live under [components](apps/frontend/src/components/). Read [Hex conventions](docs/hex.md) for gameplay changes. Verify planned mechanics against the current implementation.

| Task                          | Start in                                                                                | Rules                                                                                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Commands, turns, AP, leveling | `combat-manager.ts`, `turn-manager.ts`, `character.ts`, `config.ts`                     | [Combat](COMBAT_RULES.md)                                                                                                                |
| Class stats and loadouts      | `classes.ts`                                                                            | [Fighter](classes/FIGHTER.md), [Ranger](classes/RANGER.md), [Wizard](classes/WIZARD.md), [Cleric](classes/CLERIC.md)                     |
| Gear, switching and feats     | `equipment.ts`, `feats.ts`, `hex-weapon-sets.tsx`                                       | [Weapon sets](docs/rules/weapons.md), [attacks](docs/rules/attacks.md)                                                                   |
| Movement, sight and cover     | `hex-grid.ts`, `pathfinder.ts`, `cover.ts`, `board.ts`                                  | [Movement](docs/rules/attacks.md#movement), [cover](docs/rules/cover.md)                                                                 |
| Attacks, saves and damage     | `combat-calculator.ts`, `damage.ts`                                                     | [Attack rolls](docs/rules/attacks.md#attack-rolls), [casting](docs/rules/casting.md), [damage types](docs/rules/effects.md#damage-types) |
| Mana and preparation          | `preparation.ts`, `classes.ts`, `hex-intermission.tsx`                                  | [Magic](MAGIC_RULES.md), [active limits](MAGIC_RULES.md#preparation)                                                                     |
| Spell behavior and targeting  | `spells.ts`, `status-effects.ts`, `combat-manager.ts`, `hex-missile-controls.tsx`       | [Effects](docs/rules/effects.md), [Wizard spells](classes/wizard-spells.md), [Cleric spells](classes/cleric-spells.md)                   |
| Monsters and placement        | `monsters.ts`, `encounters.ts`                                                          | [Encounters](docs/rules/encounters.md)                                                                                                   |
| Enemy AI                      | `enemy-ai.ts`, `enemy-memory.ts`, `enemy-planner.ts`                                    | [Enemy AI](docs/rules/enemy-ai.md)                                                                                                       |
| Victory, recovery and healing | `combat-manager.ts`, `rest-manager.ts`, `hex-intermission.tsx`                          | [Transition](COMBAT_RULES.md#encounter-completion-and-resting), [rest](REST_RULES.md)                                                    |
| HUD, actions and previews     | `hex-combat.tsx`, `hex-character-sheet.tsx`, `hex-hotbar.tsx`, `hotbar.ts`, `index.css` | [Combat UI](docs/rules/combat-ui.md), [spell UI](docs/rules/magic-ui.md)                                                                 |

## Rendering

`scene.ts` creates the Babylon scene. Check `grid-mesh.ts` for tiles, `models.ts` for rigs, `animation-controller.ts` and `../animations.ts` for clips, `mannequin.ts` for appearance, and `kaykit.ts` and `weapon-models.ts` for gear. Local and Pages builds share the [reviewed assets](docs/asset-licenses.md). Pages verifies the [inventory](apps/frontend/pages/runtime-assets.json) before deployment. Asset preparation scripts live in [apps/frontend/scripts](apps/frontend/scripts/).

## Verification

- [Frontend tests](apps/frontend/tests/) use `hex-fixture.ts` and `lib/hex/test-mode.ts` for repeatable encounters. [Browser tests](e2e/) share `hex-skirmish.ts`. Dashboard checks are in `system.spec.ts` and `fullscreen.spec.ts`.
- [Backend tests](apps/backend/tests/) and [shared tests](packages/shared/tests/) cover routes and schemas. See [test commands](docs/testing.md).
- For design reviews only, consult [combat architecture](docs/rules/combat-design.md), [spell architecture](docs/rules/magic-design.md), [open spell decisions](docs/rules/magic-plans.md) or the [combat](docs/rules/combat-tests.md), [magic](docs/rules/magic-tests.md) and [rest](docs/rules/rest-design.md) verification requirements.
