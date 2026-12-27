# Spell architecture

## Magic System Architecture

Use existing project equivalents wherever available. These responsibilities do not require separate classes.

| Component               | Responsibility                                                                    |
| ----------------------- | --------------------------------------------------------------------------------- |
| `SpellDefinition`       | Define identity, costs, targeting, effects and presentation keys.                 |
| `SpellRegistry`         | Resolve stable spell IDs and validate definitions.                                |
| `Spellbook`             | Track permanent knowledge and legal learning choices independently of the hotbar. |
| `SpellcastingSystem`    | Validate casts and coordinate commitment and resolution.                          |
| `ManaSystem`            | Calculate maximum MP, enforce bounds and manage spending.                         |
| `RestManager`           | Coordinate MP recovery once per eligible rest.                                    |
| `SpellTargetingSystem`  | Validate logical range, target types, cover and sight lines.                      |
| `AreaOfEffectSystem`    | Compute shared hex footprints, obstruction and affected units.                    |
| `SpellModifierSystem`   | Apply eligible modifiers once to cost and damage.                                 |
| `SavingThrowCalculator` | Resolve target saves, degrees and damage adjustments.                             |
| `StatusEffectSystem`    | Track sources, stacking, expiration and removal.                                  |
| `WaveManager`           | Publish a single authoritative wave completion event with a stable wave identity. |
| `CombatCalculator`      | Share attack, damage, penalty and probability calculations.                       |
| `CombatManager`         | Own combat state, validate turn resources and apply results.                      |
| `AnimationController`   | Play casting and reaction animations.                                             |
| `SpellEffectRenderer`   | Render visual effects from resolved events.                                       |
| `CombatUI`              | Present resources, spell selection, targeting, previews and logs.                 |

### Spell Data

Playable spells have one definition per stable action ID in [spells.ts](../../apps/frontend/src/lib/hex/spells.ts). The [class loadouts](../../apps/frontend/src/lib/hex/classes.ts) list known spell IDs separately. Keep costs, range, dice and effect type in the registry. Use the current caster’s spellcasting modifier when a spell calls for it. For example, Healing Word and Cure Wounds share healing logic while their definitions determine reach, cost and die size. Assigning an existing spell to another caster requires a loadout entry and class documentation, with no copy of the spell.

Support equivalent fields in the project's data model.

| Group               | Fields                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------- |
| Identity            | `id`, `name`, `description`, `spellLevel`, `category`                                   |
| Cost                | `manaCost`, `actionCost`                                                                |
| Geometry            | `range`, `minimumRange`, `targetType`, `areaShape`, `areaRadius`                        |
| Resolution          | `damageDice`, `damageType`, `attackType`, `savingThrowAttribute`, `savingThrowBehavior` |
| Target restrictions | `requiresLineOfSight`, `affectedByCover`, `ignoresPartialCover`, `allowsFriendlyFire`   |
| Modifiers           | `eligibleModifiers`, `modifierParameters`, `attackCounterIncrement`                     |
| Effects             | `duration`, `statusEffects`, `secondaryEffects`                                         |
| Presentation        | `animationKey`, `visualEffectKey`, `soundEffectKey`                                     |

SpellcastingSystem combines CantripScalingSystem (tier dice), SpellUpcastingSystem (rank benefits and prices) and SpellModifierSystem (class eligibility and extra dice). Reuse existing equivalents and keep character level, class level, tier, proficiency and casting rank distinct.

Extend the definition above with equivalent fields for these groups.

- Classification — `baseSpellRank` (existing spell level), `isCantrip`, `resolutionType`, `requiresAttackRoll`, `affectedByMultipleAttackPenalty`.
- Dice — `baseDamageDice`, `damageDieType`, `primaryDamageComponent`, `secondaryDamageComponents`, `cantripScalingProfile`.
- Rank — `canUpcast`, `upcastScalingProfile`, `additionalDicePerRank`, `customRankCosts`, `customRankEffects`.
- Eligibility and geometry — `canBeEmpowered`, `eligibleForDivineGrace`, `areaOfEffect`.

### Architectural Requirements

- Use data-driven spell definitions.
- Avoid hardcoding individual spells throughout combat logic.
- Centralize mana calculations and resource validation.
- Centralize standard capacity in `ManaSystem` with `baseStartingMana: 6`, `spellcastingModifierContribution: 1` and `manaPerAdditionalClassLevel: 3`. Class definitions supply the attribute and any explicit exception. Use one shared calculation.
- Keep mana recovery separate from spellcasting calculations.
- Route rest recovery through [RestManager](../../REST_RULES.md#resting-architecture). ManaSystem never listens for wave completion.
- Prevent duplicate wave completion events from restoring resources multiple times.
- Keep spell resolution independent of Babylon.js rendering.
- Keep gameplay independent of animations and particle effects.
- Missing visual effects must never prevent a spell from resolving.
- Support deterministic testing.
- Support future server-authoritative combat.
