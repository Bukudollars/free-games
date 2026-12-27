# Magic System

This is the authoritative reference for shared magic mechanics in Hex Tactics. Apply it alongside [general combat](COMBAT_RULES.md) and the relevant [class specification](#class-documentation-index).

**Implementation status.** The Mage and Cleric have MP bars and wave recovery. Current actions are listed in the class files. Spell selection, reactions, modifiers and the spellbook remain planned.

## Table of Contents

1. [Magic System Design Philosophy](#magic-system-design-philosophy)
1. [Spellcasting Attributes](#spellcasting-attributes)
1. [Mana System](#mana-system)
   - [Mana Progression](#mana-progression)
   - [Wave-Based Mana Recovery](#wave-based-mana-recovery)
1. [Spell Knowledge and Progression](#spell-knowledge-and-progression)
   - [Spell Progression Table](#spell-progression-table)
1. [Spell Action Economy](#spell-action-economy)
1. [Spell Attack Rolls](#spell-attack-rolls)
1. [Degrees of Success](#degrees-of-success)
1. [Multiple Attack Penalties](#multiple-attack-penalties)
1. [Spell Saving Throws](#spell-saving-throws)
1. [Spell Modifiers](#spell-modifiers)
1. [Spell Targeting](#spell-targeting)
   - [Cover and Line of Sight](#cover-and-line-of-sight)
   - [Area-of-Effect Geometry](#area-of-effect-geometry)
1. [Damage Types](#damage-types)
1. [Magical Conditions](#magical-conditions)
1. [Spell Resolution Order](#spell-resolution-order)
1. [Magic User Interface](#magic-user-interface)
1. [Magic System Architecture](#magic-system-architecture)
1. [Testing Requirements](#testing-requirements)
   - [Wave-Based Mana Recovery](#wave-based-mana-recovery)
1. [Class Documentation Index](#class-documentation-index)
1. [External References](#external-references)
1. [Unresolved Mechanics](#unresolved-mechanics)
1. [Future Expansion](#future-expansion)

## Magic System Design Philosophy

The design combines the following systems.

- D&D-style ability scores and bounded accuracy.
- Pathfinder-style three-action economy.
- Pathfinder-style four degrees of success.
- Mana-based spellcasting.
- Tactical hex-grid positioning.
- Wave-based resource management.
- Permanent spell knowledge.

### Core Rules

- Each class defines its own spellcasting attribute.
- Mana (MP) is the primary spellcasting resource.
- All learned spells are immediately available.
- No prepared spells.
- No spell slots.
- No daily casting limits.
- No spell cooldowns by default.
- Cantrips cost zero mana.
- Spells consume action points and mana independently.
- Mana fully restores at the end of each completed combat wave.
- Spellcasting follows the established combat rules in [COMBAT_RULES.md](COMBAT_RULES.md).

Do not introduce prepared spells, Vancian magic, spell slots, or rest-based spellcasting restrictions unless explicitly requested.

## Spellcasting Attributes

| Class                       | Spellcasting attribute |
| --------------------------- | ---------------------- |
| [Mage](classes/MAGE.md)     | Intelligence (INT)     |
| [Cleric](classes/CLERIC.md) | Wisdom (WIS)           |

Use the permanent attribute score for maximum MP. Class level and spell level are distinct. Class-specific rules may explicitly override these defaults, including the attribute and mana progression.

`Spellcasting Modifier = floor((Spellcasting Attribute - 10) / 2)`

`Spell Attack Bonus = Spellcasting Modifier + Proficiency Bonus`

`Spell Attack Roll = 1d20 + Spellcasting Modifier + Proficiency Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty`

`Spell Save DC = 8 + Spellcasting Modifier + Proficiency Bonus`

`Starting Maximum Mana = 10 + (Spellcasting Modifier × 2)`

`Additional Mana Per Class Level = 3 + Spellcasting Modifier`

`Maximum Mana = 10 + (Spellcasting Modifier × 2) + ((Class Level - 1) × (3 + Spellcasting Modifier))`

Recalculate maximum mana when the spellcasting attribute permanently changes.

Current mana must never fall below zero or exceed maximum mana.

## Mana System

### Mana Progression

This progression holds the spellcasting attribute at 16.

| Class Level | Maximum Mana |
| ----------- | ------------ |
| 1           | 16           |
| 2           | 22           |
| 3           | 28           |
| 4           | 34           |
| 5           | 40           |
| 6           | 46           |
| 7           | 52           |
| 8           | 58           |
| 9           | 64           |
| 10          | 70           |
| 11          | 76           |
| 12          | 82           |
| 13          | 88           |
| 14          | 94           |
| 15          | 100          |
| 16          | 106          |
| 17          | 112          |
| 18          | 118          |
| 19          | 124          |
| 20          | 130          |

### Wave-Based Mana Recovery

The current recovery policy is wave-based. A round is one pass through initiative within a wave. Only a wave victory triggers recovery, including the final victory.

- Characters begin combat with full mana.
- Mana is consumed when spells are successfully committed.
- Mana does not automatically regenerate at the beginning of a turn.
- Mana does not automatically regenerate at the end of a turn.
- Mana does not automatically regenerate between rounds.
- Restore all eligible player characters to maximum mana at the end of each successfully completed combat wave.
- Mana recovery occurs after wave resolution and before the next wave begins.
- Mana recovery must occur exactly once per completed wave.
- Defeating an individual enemy does not restore mana unless that defeat completes the wave.
- Completing a wave restores mana regardless of how much mana was spent.
- Mana recovery must not automatically restore HP or remove conditions unless separate combat rules specify those effects.
- Mana potions and class abilities may restore mana during combat when implemented.
- Cantrips remain usable when mana reaches zero.
- No short-rest or long-rest system is required for mana recovery.

Apply permanent level and attribute changes before restoring MP to the updated maximum. Starting the next wave at full MP does not trigger a second grant. See the [worked example](classes/MAGE.md#wave-example).

Keep mana recovery configurable so the game can support alternative recovery systems in the future without rewriting spellcasting logic.

Future recovery systems are not part of the current specification.

### Standard Spell Mana Costs

| Spell Level | Default Mana Cost |
| ----------- | ----------------- |
| Cantrip     | 0                 |
| 1           | 3                 |
| 2           | 5                 |
| 3           | 8                 |
| 4           | 12                |
| 5           | 17                |
| 6           | 23                |
| 7           | 30                |
| 8           | 38                |
| 9           | 47                |

Individual spells may override these costs based on their power, utility, duration, area of effect, and targeting requirements.

Explicit spell-specific mana costs take precedence over the standard mana cost table.

## Spell Knowledge and Progression

### Starting Full Caster

Both the Mage and Cleric use this progression by default.

- 3 known cantrips.
- 6 known level 1 spells.
- All known spells are available for casting.
- No preparation requirements.
- No spell slot restrictions.
- No limit on how many learned spells can be accessed during combat.

### Learning New Spells

- Learn two additional spells per class level after level 1.
- Select new spells from any unlocked spell level.
- Gain an additional cantrip at class levels 4 and 10.
- Previously learned spells remain permanently available.

Future learning methods may include the following.

- Consuming spell scrolls.
- Purchasing training from NPCs.
- Discovering spellbooks.
- Completing quests.
- Class-specific rewards.
- Dungeon exploration rewards.

Externally acquired spells do not count against normal level-up spell selections.

Prevent duplicate spell knowledge.

Prevent learning spells above the character's unlocked spell level unless explicitly permitted.

### Spell Progression Table

| Class Level | Cantrips Known | Spells Known | Maximum Spell Level |
| ----------- | -------------- | ------------ | ------------------- |
| 1           | 3              | 6            | 1                   |
| 2           | 3              | 8            | 1                   |
| 3           | 3              | 10           | 2                   |
| 4           | 4              | 12           | 2                   |
| 5           | 4              | 14           | 3                   |
| 6           | 4              | 16           | 3                   |
| 7           | 4              | 18           | 4                   |
| 8           | 4              | 20           | 4                   |
| 9           | 4              | 22           | 5                   |
| 10          | 5              | 24           | 5                   |
| 11          | 5              | 26           | 6                   |
| 12          | 5              | 28           | 6                   |
| 13          | 5              | 30           | 7                   |
| 14          | 5              | 32           | 7                   |
| 15          | 5              | 34           | 8                   |
| 16          | 5              | 36           | 8                   |
| 17          | 5              | 38           | 9                   |
| 18          | 5              | 40           | 9                   |
| 19          | 5              | 42           | 9                   |
| 20          | 5              | 44           | 9                   |

`Maximum Spell Level = min(9, ceil(Class Level / 2))`

Spells Known excludes cantrips and equals `6 + 2 × (Class Level − 1)`. These are baseline values before additional spells acquired through exploration or rewards.

## Spell Action Economy

All spells use the existing three-action combat system.

| Spell Category | Default AP Cost                 |
| -------------- | ------------------------------- |
| Cantrip        | 1                               |
| Quick Spell    | 1                               |
| Standard Spell | 2                               |
| Powerful Spell | 3                               |
| Reaction Spell | Reaction                        |
| Modified Spell | Base AP plus specified modifier |

Individual spells may override their default AP costs.

### Casting Requirements

The caster must meet all of the following requirements.

- Know the selected spell.
- Have sufficient mana.
- Have sufficient AP or an available reaction.
- Have a valid target.
- Be within casting range.
- Satisfy line-of-sight requirements.
- Be capable of casting under current conditions.

Invalid or cancelled casts consume no resources.

Once a valid spell is committed, mana and AP are consumed regardless of whether the attack misses or the target succeeds on a saving throw.

Reaction spells require reaction support. Until that system exists, their entries specify intended behavior only. A reaction replaces the AP payment and still requires the listed MP.

## Spell Attack Rolls

`Spell Attack Roll = 1d20 + Spellcasting Modifier + Proficiency Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty`

Resolve against the target's effective AC. Use the [adjacent hostile penalty](COMBAT_RULES.md#ranged-attacks-in-melee) once for ranged spell attack rolls (2 when threatened, otherwise 0). Melee spells, saving throws, automatic hits and healing are unaffected. This changes neither save DC nor resource costs.

## Degrees of Success

Compare the total to effective AC. For saves, substitute the spell save DC.

| Result           | Requirement                |
| ---------------- | -------------------------- |
| Critical Success | Result >= AC + 10          |
| Success          | Result >= AC and < AC + 10 |
| Failure          | Result < AC and > AC - 10  |
| Critical Failure | Result <= AC - 10          |

Natural 20 improves the result by one degree.

Natural 1 reduces the result by one degree.

Clamp results between Critical Failure and Critical Success.

## Multiple Attack Penalties

Spell attacks share the existing attack counter with weapon attacks. The table shows signed adjustments. Subtract only the magnitude in the roll formula, exactly once.

| Attack               | Penalty |
| -------------------- | ------- |
| First                | 0       |
| Second               | -5      |
| Third and subsequent | -10     |

- Spell attack rolls increment the attack counter.
- Missed spell attacks still increment the counter.
- Saving throw spells do not increase or suffer the multiple attack penalty.
- Automatic-hit spells do not increase or suffer the multiple attack penalty.
- Utility and defensive spells do not increase the attack counter.
- Reset the attack counter at the beginning of each character's turn.

Spell attack critical successes deal double total damage unless explicitly overridden.

Do not automatically add the spellcasting modifier to spell damage unless specified by the spell.

## Spell Saving Throws

`Saving Throw = 1d20 + Relevant Attribute Modifier + Applicable Proficiency Bonus + Other Valid Modifiers`

`Spell Save DC = 8 + Caster Spellcasting Modifier + Caster Proficiency Bonus`

Resolve saving throws from the target’s perspective. Use the four thresholds in [Degrees of Success](#degrees-of-success), substituting spell save DC for effective AC.

### Basic Damage Saving Throws

| Saving Throw Result | Damage Received |
| ------------------- | --------------- |
| Critical Success    | No damage       |
| Success             | Half damage     |
| Failure             | Full damage     |
| Critical Failure    | Double damage   |

Round fractional damage down.

Apply existing natural 20 and natural 1 rules.

### Saving Throw Attributes

| Attribute | Typical Uses                                    |
| --------- | ----------------------------------------------- |
| STR       | Forced movement, restraints, crushing effects   |
| DEX       | Explosions, area attacks, environmental hazards |
| CON       | Poison, disease, endurance effects              |
| INT       | Mental puzzles, illusions, intellectual attacks |
| WIS       | Fear, charm, mental influence                   |
| CHA       | Possession, banishment, supernatural influence  |

Non-damaging spells must define their own saving throw outcomes where applicable.

Do not automatically double condition durations on critical failures.

## Spell Modifiers

Modifiers belong to individual classes. Apply them to a cast without creating a second spell definition. Each modifier specifies any changes to AP, MP, damage, healing, range or other properties. Accuracy and save DC remain unchanged unless explicitly overridden.

| Class  | Modifier                                           | Purpose                 |
| ------ | -------------------------------------------------- | ----------------------- |
| Mage   | [Empowered Spell](classes/MAGE.md#empowered-spell) | Increase spell damage   |
| Cleric | [Divine Grace](classes/CLERIC.md#divine-grace)     | Increase direct healing |

Allow at most one modifier per cast unless explicitly overridden. Validate ownership, eligibility and the modified costs before commitment. Reject costs above the caster's available AP or MP. Use the modified definition for both previews and resolution.

## Spell Targeting

Support the following targeting types.

- Self.
- Touch.
- Single hostile target.
- Single friendly target.
- Multiple selected targets.
- Ground-targeted hex.
- Cone.
- Line.
- Radius.
- Persistent area.
- Directional effect.
- Teleport destination.
- Interactable object.

### Range

- Use logical hex distance.
- Calculate range from the caster to the target or selected origin hex.
- Calculate area radius from the selected origin.
- Measure cone length from the caster.
- Touch range normally includes the caster's hex and adjacent eligible targets.
- Teleportation requires a valid, unoccupied destination.
- Teleportation does not require a walkable path unless explicitly specified.

### Cover and Line of Sight

Follow [Directional Cover](COMBAT_RULES.md#directional-cover) and [Line of Sight](COMBAT_RULES.md#line-of-sight-los). Resolve Take Cover upgrades before partial-cover exceptions.

- Ranged spell attacks are affected by partial and heavy cover.
- Partial cover grants +2 AC.
- Heavy cover grants +4 AC.
- Full cover prevents direct targeting.
- Melee spell attacks follow melee cover rules.
- Automatic-hit spells still require valid targeting.
- Saving throw spells do not target AC.
- Do not automatically apply AC cover bonuses to saving throws.
- Physical barriers must be considered when determining area-effect propagation.
- Vision obstruction and physical obstruction are separate concepts.
- Vision-obscuring magic may block vision without blocking physical movement.
- Spell-specific exceptions must be explicitly documented.

### Area-of-Effect Geometry

- Use logical hex geometry.
- Preview every affected hex before casting.
- Highlight affected friendly and hostile characters.
- Support individual saving throws for each affected target.
- Use identical area calculations for previews and resolution.
- Resolve obstruction using logical terrain data.
- Do not use Babylon.js particle collisions to determine damage.
- Define friendly-fire behavior for each spell.
- Do not assume all area spells exclude allies.

## Damage Types

- Fire
- Cold
- Lightning
- Thunder
- Acid
- Poison
- Force
- Psychic
- Necrotic
- Radiant
- Piercing
- Slashing
- Bludgeoning

Integrate with existing damage resistance, vulnerability, and immunity rules when available.

## Magical Conditions

Support the following conditions where applicable.

- Burning
- Slowed
- Immobilized
- Prone
- Blinded
- Frightened
- Charmed
- Sleeping
- Poisoned
- Obscured
- Temporary HP
- Armor Class Bonus
- Movement Speed Bonus
- Reactions Disabled

Track these properties for each condition.

- Source.
- Duration.
- Magnitude.
- Expiration timing.
- Stacking rules.
- Removal conditions.
- Applicable saving throws.

Do not invent missing spell durations, concentration requirements, saving throw outcomes, or stacking behavior.

See [Unresolved Mechanics](#unresolved-mechanics) before implementing incomplete entries.

## Spell Resolution Order

Apply the [combat resolution rules](COMBAT_RULES.md#attack-resolution-order) within this sequence. Validate before committing. For a spell attack, end the attacker’s Take Cover protection on commitment and apply the current penalty before rolling.

1. Validate the caster.
2. Validate spell knowledge.
3. Validate available AP or reaction.
4. Validate available mana.
5. Validate the selected class modifier and final resource costs.
6. Validate the selected target.
7. Validate range.
8. Validate line of sight.
9. Determine applicable cover.
10. Determine affected hexes and characters.
11. Calculate spell attack bonuses or saving throw DC.
12. Commit the cast.
13. Consume AP or the available reaction and the listed MP.
14. Resolve spell attacks or saving throws.
15. Calculate base and modified damage or healing.
16. Apply critical success or saving throw modifiers.
17. Apply resistances, vulnerabilities, and immunities.
18. Apply damage and secondary effects.
19. Update applicable attack counters.
20. Resolve defeated characters.
21. Update combat logs and presentation.
22. Check combat and wave completion.
23. Restore mana if the wave has successfully completed.
24. Continue the appropriate turn or wave transition.

Invalid casts must never consume resources, change combat state, or roll dice.

## Magic User Interface

### Caster HUD

- Current and maximum HP.
- Current and maximum mana.
- Remaining AP.
- Spell attack bonus.
- Spell save DC.
- Active magical effects.
- Available reactions when implemented.

Mana should have a visually distinct resource bar.

Update the mana display immediately when mana is spent or restored.

Display mana restoration when a combat wave is completed.

### Spellbook

Display all learned spells.

Provide the following filters.

- Cantrip.
- Spell level.
- Offensive.
- Defensive.
- Battlefield control.
- Utility.
- Damage type.
- Mana cost.
- Action cost.

Do not create a spell preparation interface.

### Spell Hotbar

- Allow players to assign learned spells to a customizable hotbar.
- Hotbar changes consume no AP or mana.
- Removing a spell from the hotbar does not remove spell knowledge.
- All learned spells remain available through the spellbook.
- Grey out unavailable spells.
- Display why a spell cannot currently be cast.

### Modifier Controls

Offer only the caster's eligible class modifiers. Show the active modifier, revised AP and MP costs, dice, expected damage or healing and other affected properties. Disable unaffordable choices and explain why.

### Spell Targeting Preview

Show the following details when applicable.

- Spell name.
- Spell level.
- AP cost.
- Mana cost.
- Remaining mana after casting.
- Range.
- Damage or healing dice.
- Damage type.
- Area of effect.
- Spell attack modifier.
- Saving throw attribute.
- Spell save DC.
- Hit probability.
- Critical hit probability.
- Applicable cover.
- Affected targets.
- Status effects.
- Effect duration.

Previews must use the same gameplay calculations as actual spell resolution.

Previews must never consume resources or random numbers.

## Magic System Architecture

Use existing project equivalents wherever available. These responsibilities do not require separate classes.

| Component               | Responsibility                                                                    |
| ----------------------- | --------------------------------------------------------------------------------- |
| `SpellDefinition`       | Define identity, costs, targeting, effects and presentation keys.                 |
| `SpellRegistry`         | Resolve stable spell IDs and validate definitions.                                |
| `Spellbook`             | Track permanent knowledge and legal learning choices independently of the hotbar. |
| `SpellcastingSystem`    | Validate casts and coordinate commitment and resolution.                          |
| `ManaSystem`            | Calculate maximum MP, enforce bounds and manage spending.                         |
| `ManaRecoverySystem`    | Apply the configured recovery policy once per eligible wave victory.              |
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

Playable spells have one definition per stable action ID in [spells.ts](apps/frontend/src/lib/hex/spells.ts). The [class loadouts](apps/frontend/src/lib/hex/classes.ts) list known spell IDs separately. Keep costs, range, dice and effect type in the registry. Use the current caster’s spellcasting modifier when a spell calls for it. For example, Healing Word and Cure Wounds share healing logic while their definitions determine reach, cost and die size. Assigning an existing spell to another caster requires a loadout entry and class documentation, with no copy of the spell.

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

### Architectural Requirements

- Use data-driven spell definitions.
- Avoid hardcoding individual spells throughout combat logic.
- Centralize mana calculations and resource validation.
- Keep mana recovery separate from spellcasting calculations.
- Trigger wave-based mana restoration through the existing wave completion lifecycle.
- Prevent duplicate wave completion events from restoring resources multiple times.
- Keep spell resolution independent of Babylon.js rendering.
- Keep gameplay independent of animations and particle effects.
- Missing visual effects must never prevent a spell from resolving.
- Support deterministic testing.
- Support future server-authoritative combat.

## Testing Requirements

Cover the following cases when implementing magic.

### Mana

- Starting mana calculations.
- Spellcasting modifier changes.
- Level-up mana progression.
- Spell-specific mana costs.
- Insufficient mana.
- Zero-mana cantrip casting.
- Maximum mana limits.
- Invalid casts consuming no mana.

### Wave-Based Mana Recovery

- Starting combat with full mana.
- Mana remaining unchanged between normal turns.
- Mana remaining unchanged between rounds.
- Individual enemy defeats not restoring mana.
- Completing a wave restoring all eligible characters to full mana.
- Mana restoration occurring before the next wave.
- Duplicate wave completion events not triggering duplicate recovery.
- Mana recovery respecting current maximum mana.
- Mana recovery not unintentionally restoring HP.
- Mana recovery not unintentionally removing conditions.

### Spell Knowledge

- Starting spell selection.
- Learning new spells.
- Preventing duplicate spells.
- Spell level restrictions.
- External spell acquisition.
- Access to all known spells without preparation.
- Hotbar changes preserving spell knowledge.

### Spell Combat

- Spell attack calculations.
- Spell save DC calculations.
- Multiple attack penalties.
- All four degrees of success.
- Natural 20 and natural 1 adjustments.
- Critical spell damage.
- Saving throw damage calculations.
- Automatic-hit spells.
- Cover and line-of-sight restrictions.
- Area-of-effect targeting.
- Resource consumption on misses.
- Invalid casts consuming no resources.

### Modifier Tests

Verify class access, eligibility, mutual exclusion, final resource costs, AP limits and preview accuracy. Check that properties outside a modifier's scope remain unchanged.

## Class Documentation Index

Each class file owns its attributes, proficiencies, progression, abilities, starting loadout and spell library. Add future classes to this index when adding their specifications.

### Martial Classes

The [Fighter](classes/FIGHTER.md) and [Ranger](classes/RANGER.md) currently have no MP or playable spells. Their class files cover weapon attacks and progression.

### Mage Spell Library

See [Mage](classes/MAGE.md) and its [spell library](classes/MAGE.md#mage-spell-library) for arcane spells and Empowered Spell.

### Cleric Spell Library

See [Cleric](classes/CLERIC.md) and its [spell library](classes/CLERIC.md#cleric-spell-library) for divine spells, Divine Grace and Channel Divinity.

### Shared Spells

Light and Detect Magic are available to both classes. Access still requires learning the spell. Keep their statistics and behavior identical unless a class file explicitly defines a variation. Use a common registry definition with configurable class eligibility for each shared spell.

## External References

Consult these references when researching new magical mechanics.

### [D&D 5e SRD](https://www.5esrd.com/)

- Spell inspiration.
- Spell damage.
- Magical effects.
- Saving throw attributes.
- Ability score scaling.
- Spell level progression.

### [Pathfinder 2e — Archives of Nethys](https://2e.aonprd.com/)

- Tactical spellcasting.
- Action economy.
- Four degrees of success.
- Area-of-effect mechanics.
- Spell modifiers.
- Conditions.
- Battlefield control.

### Rules Precedence

Follow the [project rules hierarchy](AGENTS.md#rules-precedence). Class exceptions apply within their stated scope. Shared combat mechanics remain in [COMBAT_RULES.md](COMBAT_RULES.md).

Do not automatically import tabletop mechanics that conflict with the custom game design.

Use original game-facing spell descriptions and verify applicable licensing requirements before incorporating third-party content.

## Unresolved Mechanics

These questions require design decisions. Do not infer answers from tabletop defaults.

- **Level-up selections.** Combat leveling is automatic. Decide how to select spells and cantrips, including when the available library cannot supply all 44 leveled spells.
- **Targeting and effects.** Define missing durations, concentration, saving throw outcomes, friendly fire and stacking per spell. See the open decisions for the [Mage](classes/MAGE.md#open-decisions-and-future-expansion) and [Cleric](classes/CLERIC.md#open-decisions-and-future-expansion).
- **Reactions and recovery.** Define reaction triggers, refresh timing and eligibility of fallen or otherwise unavailable characters for recovery.

## Future Expansion

Design the magic system to accommodate future additions.

- Higher-level spells.
- Additional spellcasting classes.
- Magical equipment.
- Mana potions.
- Elemental specialization.
- Spell scrolls.
- Spell research.
- Spell upgrades.
- Additional spell modifiers.
- Magical summons.
- Persistent magical terrain.
- Counterspells.
- Enemy spellcasters.
- Alternative mana recovery systems.

These are future design considerations and must not be treated as implemented features or current requirements.
