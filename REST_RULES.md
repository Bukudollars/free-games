# Resting and Resource Recovery System

This is the authoritative Hex Tactics recovery specification. The prototype applies automatic short and long rests after successful waves. Permanent rest locations and persistent conditions remain planned.

## Table of Contents

- [1. Design Philosophy](#1-design-philosophy)
- [2. Rest Types](#2-rest-types)
- [3. Resource Recovery Table](#3-resource-recovery-table)
- [4. Health Recovery](#4-health-recovery)
- [5. Mana Recovery](#5-mana-recovery)
- [6. Class Resource Recovery](#6-class-resource-recovery)
- [7. Temporary Effects and Conditions](#7-temporary-effects-and-conditions)
- [8. Temporary Wave-Based Rest System](#8-temporary-wave-based-rest-system)
- [9. Example Resource Management](#9-example-resource-management)
- [10. Rest Resolution Order](#10-rest-resolution-order)
- [11. Equipment and Resting](#11-equipment-and-resting)
- [12. Rest User Interface](#12-rest-user-interface)
- [13. Resting Architecture](#13-resting-architecture)
- [14. Configurable Rest Settings](#14-configurable-rest-settings)
- [15. Future Permanent Resting System](#15-future-permanent-resting-system)
- [16. Testing Requirements](#16-testing-requirements)

## 1. Design Philosophy

The resting system controls character resource recovery between encounters.

The system is inspired by tabletop RPG resting mechanics and adapted to the project's custom mana-based, turn-based combat system.

Use the [5e SRD](https://www.5esrd.com/) and [Archives of Nethys](https://2e.aonprd.com/) under the [project reference policy](COMBAT_RULES.md#external-rules-references). Custom percentages and scheduling take precedence. Neither HP nor MP regenerates passively. No Hit Dice, supplies or spell preparation are required.

- Resource management should matter across multiple encounters.
- Characters should not automatically recover all resources after every combat encounter.
- Short rests provide partial recovery.
- Long rests provide full recovery of standard renewable resources.
- Martial characters should generally have greater sustained endurance.
- Spellcasters should manage mana expenditure across encounters.
- Healing abilities and consumables should remain valuable.
- Resting mechanics must be independent of combat presentation and wave management.
- Resting behavior must be configurable.
- Temporary development mechanics must remain separate from permanent gameplay rules.

## 2. Rest Types

The two rest types share one resolution process.

### Short Rest

A short rest represents a brief opportunity for characters to recover between encounters.

- Restores 25% of maximum HP.
- Restores 50% of maximum mana.
- Restores all short-rest class resources.
- Restores all short-rest ability charges.
- Restores Channel Divinity charges.
- Resets temporary combat action state.
- Removes temporary combat effects designated to expire during a short rest.
- Does not automatically remove persistent conditions.
- Does not restore consumed inventory items.
- Does not restore long-rest-only resources.

### Long Rest

A long rest represents an extended period of recovery.

- Restores 100% of maximum HP.
- Restores 100% of maximum mana.
- Restores all short-rest resources.
- Restores all long-rest resources.
- Restores Channel Divinity charges.
- Restores eligible class ability charges.
- Resets temporary combat action state.
- Removes temporary combat effects.
- Removes conditions explicitly designated to expire during a long rest.
- Does not automatically remove permanent conditions, curses, or other effects requiring specific treatment.
- Does not restore consumed inventory items.

A long rest includes all applicable short-rest recovery benefits.

Do not execute a short rest followed by a long rest when only a long rest is required.

## 3. Resource Recovery Table

| Resource                    | Short Rest     | Long Rest           |
| --------------------------- | -------------- | ------------------- |
| Health (HP)                 | 25% maximum HP | 100% maximum HP     |
| Mana (MP)                   | 50% maximum MP | 100% maximum MP     |
| Channel Divinity            | Full           | Full                |
| Short-rest ability charges  | Full           | Full                |
| Long-rest ability charges   | None           | Full                |
| Action points               | Full           | Full                |
| Reaction availability       | Reset          | Reset               |
| Multiple attack penalty     | Reset          | Reset               |
| Temporary HP                | Clear          | Clear               |
| Take Cover                  | Clear          | Clear               |
| Raise Shield                | Clear          | Clear               |
| Temporary combat buffs      | Clear          | Clear               |
| Temporary combat debuffs    | Clear          | Clear               |
| Persistent conditions       | Remain         | Condition-dependent |
| Permanent character bonuses | Unchanged      | Unchanged           |
| Equipment                   | Unchanged      | Unchanged           |
| Equipped weapon set         | Unchanged      | Unchanged           |
| Healing Potion charge       | Unchanged      | Refill to 1         |
| Inventory consumables       | No recovery    | No recovery         |
| Learned spells              | Unchanged      | Unchanged           |
| Experience points           | Unchanged      | Unchanged           |
| Currency                    | Unchanged      | Unchanged           |

Both rests reset AP outside combat. Normal AP refresh at turn start always applies independently. Temporary effects follow their explicit durations. Entries for future mechanics describe handling only when available.

Specific abilities and conditions may explicitly override their normal recovery behavior.

## 4. Health Recovery

### Short Rest Health Recovery

A short rest restores 25% of the character's maximum HP.

Recovery is additive and calculated from maximum HP.

Default integer calculation for eligible characters with a positive maximum after applying recovery restrictions.

```text
allowance = max(1, floor(maxHP / 4))
newHP = min(maxHP, currentHP + allowance)
actualGain = newHP - currentHP
```

The table shows the allowance before clamping. The UI reports the actual gain.

For eligible living characters with a positive maximum HP, restore a minimum of 1 HP when the calculated recovery would otherwise round to zero.

| Maximum HP | Current HP | Allowance | Final HP |
| ---------- | ---------- | --------- | -------- |
| 8          | 3          | 2         | 5        |
| 10         | 4          | 2         | 6        |
| 12         | 5          | 3         | 8        |
| 16         | 13         | 4         | 16       |
| 20         | 8          | 5         | 13       |
| 40         | 10         | 10        | 20       |
| 100        | 60         | 25        | 85       |

Recovery must never increase HP beyond maximum HP.

### Long Rest Health Recovery

`New HP = Maximum HP`

A long rest restores eligible characters to their current maximum HP.

### Health Recovery Restrictions

- Resting cannot increase maximum HP by itself.
- Resting does not grant temporary HP.
- Resting cannot generate overhealing.
- Resting must respect explicit conditions that modify or prevent healing.
- Resting does not automatically resurrect dead characters.
- Defeated, unconscious, dying, and dead character recovery must follow the established defeat and revival mechanics.

**Prototype ruling.** After victory, fallen party members recover from zero HP using the same allowance as surviving allies. They stay off the completed battlefield and return on the next deployment if they have positive HP. A level gain alone never revives a character.

## 5. Mana Recovery

Mana recovery uses the character's current applicable maximum mana.

Maximum mana remains determined by class level, the permanent spellcasting modifier and explicit equipment, class feature and other bonuses as documented in [the magic rules](MAGIC_RULES.md#mana-progression).

### Short Rest Mana Recovery

A short rest restores 50% of maximum mana.

Default integer calculation for eligible characters with a positive maximum after applying recovery restrictions.

```text
allowance = max(1, floor(maxMP / 2))
newMP = min(maxMP, currentMP + allowance)
actualGain = newMP - currentMP
```

The table shows the allowance before clamping. The UI reports the actual gain.

For eligible characters with a positive maximum mana value, restore a minimum of 1 MP when the calculated recovery would otherwise round to zero.

Characters without mana do not gain mana through resting.

| Maximum MP | Current MP | Calculated Recovery | Actual Recovery | Final MP |
| ---------- | ---------- | ------------------- | --------------- | -------- |
| 9          | 0          | 4                   | 4               | 4        |
| 9          | 2          | 4                   | 4               | 6        |
| 9          | 3          | 4                   | 4               | 7        |
| 9          | 7          | 4                   | 2               | 9        |
| 9          | 9          | 4                   | 0               | 9        |
| 12         | 3          | 6                   | 6               | 9        |
| 15         | 2          | 7                   | 7               | 9        |
| 21         | 5          | 10                  | 10              | 15       |
| 36         | 10         | 18                  | 18              | 28       |
| 66         | 20         | 33                  | 33              | 53       |

### Long Rest Mana Recovery

`New Mana = Maximum Mana`

### Mana Recovery Restrictions

- Mana does not automatically regenerate at the beginning of a turn.
- Mana does not automatically regenerate at the end of a turn.
- Mana does not automatically regenerate between rounds.
- Mana does not automatically regenerate when an individual enemy is defeated.
- Mana does not automatically regenerate when combat ends.
- Mana does not automatically regenerate when a wave ends.
- Mana recovery occurs through the resting system or explicit resource-restoring effects.
- Mana potions, feats, equipment effects, and abilities may restore mana when specifically designed to do so.
- Cantrips remain available at zero mana.

Changing equipment must not cause unintended mana restoration.

## 6. Class Resource Recovery

Class-specific resources must define their recovery behavior independently.

Support the following recovery categories.

| Recovery Category | Behavior                                          |
| ----------------- | ------------------------------------------------- |
| TURN_START        | Restores at the beginning of the character's turn |
| ROUND_START       | Restores at the beginning of a combat round       |
| ENCOUNTER_START   | Restores at the beginning of an encounter         |
| SHORT_REST        | Restores during a short or long rest              |
| LONG_REST         | Restores during a long rest only                  |
| MANUAL            | Restores through an explicitly defined effect     |
| NONE              | No automatic recovery                             |

These categories describe potential resource behaviors.

Do not assign recovery behavior to future classes or abilities without an established design decision.

### Current Class Resource Rules

See the [Wizard](classes/WIZARD.md#wizard-resource-recovery) and [Cleric](classes/CLERIC.md#cleric-resource-recovery) for spell and ability details. The [Fighter](classes/FIGHTER.md) and [Ranger](classes/RANGER.md) use standard HP recovery without MP.

### Healing Potion

Each hero starts a fresh run with one Healing Potion charge. Only a long rest refills it to one (`LONG_REST`). Short rests and wave entry preserve the remaining charge. Unused charges never accumulate. Combat and intermission share this charge. Drinking after a rest spends the charge for the next wave as well. Inventory consumables remain separate and do not restock.

### Class recovery summary

| Class  | Resource         | Short Rest  | Long Rest |
| ------ | ---------------- | ----------- | --------- |
| Wizard | Mana             | 50% maximum | Full      |
| Cleric | Mana             | 50% maximum | Full      |
| Cleric | Channel Divinity | Full        | Full      |

### Channel Divinity

- Channel Divinity is independent of mana.
- Level 1 Clerics have one maximum Channel Divinity charge.
- Turn Undead and Divine Restoration share the same charge pool.
- A short rest restores Channel Divinity to its maximum.
- A long rest restores Channel Divinity to its maximum.
- Channel Divinity does not inherently regenerate when a wave ends.
- Channel Divinity does not regenerate between turns or rounds.
- Channel Divinity cannot exceed its maximum charges.
- Restoring Channel Divinity does not independently restore mana.

## 7. Temporary Effects and Conditions

Separate permanent character state, persistent conditions, and temporary combat effects.

### Temporary Combat State

Clear the following during rest when applicable.

- Multiple attack penalties.
- Current attack counters.
- Take Cover.
- Raise Shield.
- Temporary HP.
- Temporary combat accuracy bonuses.
- Temporary combat defense bonuses.
- Temporary movement modifiers.
- Temporary spell effects limited to the current combat.
- Unresolved targeting selections.
- Pending combat actions.
- Temporary combat restrictions.

### Rest-Based Condition Expiration

Assign each effect an explicit expiration policy.

- End of turn.
- Beginning of next turn.
- End of round.
- End of encounter.
- Short rest.
- Long rest.
- Explicit removal.
- Permanent.

Short rests remove conditions designated to expire on a short rest or earlier.

Long rests remove conditions designated to expire on a short rest, long rest, or earlier.

Do not remove persistent effects merely because combat has ended.

### Persistent Conditions

Check individual definitions for conditions such as these.

- Curses.
- Diseases.
- Permanent injuries.
- Magical afflictions.
- Quest-related conditions.
- Long-duration poisons.
- Equipment-related effects.

Do not assume all conditions are removed by long rests.

Respect individual condition definitions.

## 8. Temporary Wave-Based Rest System

### Development Status

The [development encounter schedule](COMBAT_RULES.md#encounter-completion-and-resting) is temporary and exists to support combat development, testing, and balancing.

It simulates multiple encounters between long rests.

The wave manager determines when a rest should be requested.

The rest manager determines what resources are restored.

### Current Development Rules

- Characters begin a new development combat session with full standard resources.
- Wave numbering begins at 1.
- Completing an odd-numbered wave triggers a short rest.
- Completing an even-numbered wave triggers a long rest.
- A long rest replaces the short rest on even-numbered waves.
- Only one rest may occur per successfully completed wave.
- Resting occurs after the wave has been fully resolved.
- Resting occurs before the next wave begins.
- All eligible party members receive the applicable rest.
- Individual enemy defeat does not trigger recovery.
- An incomplete wave does not trigger recovery.
- A failed wave does not grant a successful wave completion rest.
- Reloading a save must not trigger duplicate rest recovery.
- Reprocessing a wave completion event must not trigger additional recovery.
- Beginning the next wave must not independently refill resources.

### Wave Recovery Schedule

| Wave          | Rest Type         | HP Recovery | Mana Recovery | Channel Divinity |
| ------------- | ----------------- | ----------- | ------------- | ---------------- |
| Session Start | Initial Resources | Full        | Full          | Full             |
| Wave 1        | Short Rest        | 25%         | 50%           | Full             |
| Wave 2        | Long Rest         | Full        | Full          | Full             |
| Wave 3        | Short Rest        | 25%         | 50%           | Full             |
| Wave 4        | Long Rest         | Full        | Full          | Full             |
| Wave 5        | Short Rest        | 25%         | 50%           | Full             |
| Wave 6        | Long Rest         | Full        | Full          | Full             |
| Wave 7        | Short Rest        | 25%         | 50%           | Full             |
| Wave 8        | Long Rest         | Full        | Full          | Full             |
| Wave 9        | Short Rest        | 25%         | 50%           | Full             |
| Wave 10       | Long Rest         | Full        | Full          | Full             |

The pattern continues indefinitely while the temporary development system is enabled.

### Conceptual Scheduling Logic

The default interval is two. Validate a positive integer interval before enabling scheduling.

```text
onWaveCompleted(session, wave):
    if !developmentRestScheduleEnabled or !automaticRestAfterWave: return
    if wave.number < 1 or !wave.finalized or !wave.victory: return
    key = (session.id, wave.number)
    type = LONG if wave.number % longRestWaveInterval == 0 else SHORT
    await restManager.resolveOnce(key, type)
```

Include the final victory. The rest manager checks the stable key and commits the receipt and resource changes together. A retry returns the recorded result. Loading a save preserves that receipt. Starting a fresh run creates a new session.

## 9. Example Resource Management

These examples hold maxima constant to isolate recovery. The illustrative Wizard uses the INT 16 example in [Wizard progression](classes/WIZARD.md#spellcasting-and-progression). The playable INT 18 Wizard starts with 7 HP and a documented capacity of 10 MP. In a run, apply victory progression before resting and use the resulting maxima.

### Level 1 Wizard

- INT 16 (+3).
- Maximum HP: 8.
- Maximum Mana: 9.

| Event        | HP  | MP  |
| ------------ | --- | --- |
| Start Wave 1 | 8/8 | 9/9 |
| End Wave 1   | 3/8 | 3/9 |
| Short Rest   | 5/8 | 7/9 |
| Start Wave 2 | 5/8 | 7/9 |
| End Wave 2   | 2/8 | 0/9 |
| Long Rest    | 8/8 | 9/9 |
| Start Wave 3 | 8/8 | 9/9 |

### Level 1 Cleric

- WIS 16 (+3).
- Maximum HP: 10.
- Maximum Mana: 9.
- Maximum Channel Divinity Charges: 1.

| Event        | HP    | MP  | Channel Divinity |
| ------------ | ----- | --- | ---------------- |
| Start Wave 1 | 10/10 | 9/9 | 1/1              |
| End Wave 1   | 4/10  | 3/9 | 0/1              |
| Short Rest   | 6/10  | 7/9 | 1/1              |
| Start Wave 2 | 6/10  | 7/9 | 1/1              |
| End Wave 2   | 3/10  | 1/9 | 0/1              |
| Long Rest    | 10/10 | 9/9 | 1/1              |
| Start Wave 3 | 10/10 | 9/9 | 1/1              |

### Example Martial Character

- Maximum HP: 12.
- No mana resource.

| Event        | HP    |
| ------------ | ----- |
| Start Wave 1 | 12/12 |
| End Wave 1   | 5/12  |
| Short Rest   | 8/12  |
| Start Wave 2 | 8/12  |
| End Wave 2   | 3/12  |
| Long Rest    | 12/12 |

Characters without a mana resource must remain fully compatible with the resting system.

## 10. Rest Resolution Order

Resolve resting in a consistent order.

1. Validate that resting is permitted.
2. Determine the requested rest type.
3. Verify that the rest has not already been processed.
4. Ensure previous combat actions and wave resolution are complete when applicable.
5. Identify eligible party members.
6. Determine applicable recovery modifiers.
7. Remove effects that expire during the selected rest.
8. Recalculate affected maximum resources and derived statistics.
9. Calculate HP recovery.
10. Calculate mana recovery.
11. Restore eligible class-specific resources.
12. Restore eligible ability charges.
13. Reset applicable temporary combat state.
14. Clamp resources to their valid minimum and maximum values.
15. Record the completed rest.
16. Update character state and user interface.
17. Display the recovery summary.
18. Persist the updated state through the existing save system when applicable.
19. Continue to the appropriate exploration or wave transition.

Rest resolution must be atomic from the gameplay simulation's perspective.

Invalid or interrupted rest requests must not result in partial or duplicated resource recovery.

## 11. Equipment and Resting

Resting must respect the currently applicable equipment configuration.

- Preserve equipped armor.
- Preserve the active weapon set.
- Preserve inventory contents.
- Preserve permanent equipment bonuses.
- Recalculate maximum HP and mana when applicable.
- Equipment changes do not independently trigger rest recovery.
- Repeated equipment switching must not generate free health or mana.
- Consumable items are not replenished by resting.
- Expended ammunition is not automatically replenished unless a separate equipment rule permits it.
- Equipment durability is not automatically restored unless explicitly defined.

Temporary development rules continue to permit equipment configuration between completed waves.

Between-wave equipment configuration must not cause duplicate recovery.

## 12. Rest User Interface

### Temporary Development Interface

After completing a wave, display the applicable rest type and a concise resource recovery summary.

Illustrative party with fixed example maxima.

```text
WAVE 1 COMPLETE
SHORT REST

Party Recovery

Fighter
HP: 5/12 → 8/12 (+3)

Wizard
HP: 3/8 → 5/8 (+2)
MP: 3/9 → 7/9 (+4)

Cleric
HP: 4/10 → 6/10 (+2)
MP: 3/9 → 7/9 (+4)
Channel Divinity: 0/1 → 1/1

Next Encounter: Wave 2
Next Recovery: Long Rest
```

Omit next-wave information after the final victory. Include the following details where applicable.

- Completed wave number.
- Rest type.
- Character name.
- HP before and after recovery.
- Mana before and after recovery.
- Restored class resources.
- Restored ability charges.
- Removed conditions.
- Remaining persistent conditions.
- Next wave number.
- Next scheduled rest type.

Use actual recovery amounts after maximum resource limits have been applied.

Do not display mana information for characters without mana.

When another wave remains, keep the original gains visible alongside live party resources during [intermission healing](COMBAT_RULES.md#encounter-completion-and-resting). Healing uses the post-rest totals and never reapplies the rest.

The temporary recovery interface should avoid unnecessary confirmation windows and excessive delays between waves.

## 13. Resting Architecture

Reuse existing equivalents for these responsibilities. Keep the simulation deterministic and independent of rendering and animation.

| Component              | Responsibility                                                         |
| ---------------------- | ---------------------------------------------------------------------- |
| RestManager            | Coordinate a single atomic rest and return its summary.                |
| RestConfiguration      | Supply validated rates, rounding and scheduling defaults.              |
| ResourceRecoverySystem | Calculate bounded gains and actual deltas.                             |
| WaveManager            | Request the development rest and wait for completion.                  |
| CombatManager          | Finalize the encounter and publish its outcome.                        |
| Character              | Retain current resources, derived maxima and class identity.           |
| ManaSystem             | Provide current MP limits and apply authorized changes.                |
| ClassResourceSystem    | Match pools to recharge categories and refill each eligible pool once. |
| StatusEffectSystem     | Evaluate eligibility, modifiers and expiration policies.               |
| EquipmentManager       | Supply active bonuses and preserve sets and inventory.                 |
| SaveManager            | Persist resources and the corresponding completion receipt together.   |
| RestUI                 | Present the committed summary without granting recovery.               |

### RestManager Responsibilities

- Validate rest eligibility.
- Process short rests.
- Process long rests.
- Coordinate resource recovery.
- Coordinate condition expiration.
- Coordinate class resource recovery.
- Prevent duplicate recovery.
- Produce recovery summaries.

### WaveManager Responsibilities

- Manage combat wave progression.
- Determine successful wave completion.
- Request the appropriate rest during development.
- Wait for rest resolution before beginning the next wave.

The WaveManager must not directly calculate HP recovery, mana recovery, or class resource restoration.

### CombatManager Responsibilities

- Resolve combat actions.
- Determine combat outcomes.
- Finalize encounter state.
- Notify the appropriate system of encounter completion.

The CombatManager must not automatically restore all party resources when combat ends.

### Class Responsibilities

Define these properties in each class specification.

- Available resource types.
- Maximum resources.
- Resource progression.
- Recovery category.
- Explicit recovery modifiers.
- Class-specific recharge requirements.

Individual classes must not duplicate the general short-rest and long-rest recovery algorithms.

## 14. Configurable Rest Settings

Use these defaults for the development configuration.

| Configuration                    | Default |
| -------------------------------- | ------- |
| shortRestHealthRecoveryPercent   | 0.25    |
| shortRestManaRecoveryPercent     | 0.50    |
| longRestHealthRecoveryPercent    | 1.00    |
| longRestManaRecoveryPercent      | 1.00    |
| minimumPositiveResourceRecovery  | 1       |
| recoveryRoundingMode             | FLOOR   |
| developmentRestScheduleEnabled   | true    |
| automaticRestAfterWave           | true    |
| longRestWaveInterval             | 2       |
| initialSessionFullResources      | true    |
| automaticTurnManaRegeneration    | false   |
| automaticRoundManaRegeneration   | false   |
| automaticTurnHealthRegeneration  | false   |
| automaticRoundHealthRegeneration | false   |

These are configuration requirements, not mandatory implementation property names.

Recovery percentages and scheduling intervals must remain centralized and configurable.

Avoid hardcoding recovery values throughout combat, character, spellcasting, or wave management logic.

## 15. Future Permanent Resting System

**Future scope only.**

The temporary wave-based resting schedule will eventually be replaced by a permanent resting system integrated with exploration and world progression.

### Possible locations

- Campsites.
- Inns.
- Taverns.
- Safe zones.
- Player-owned housing.
- Designated dungeon checkpoints.
- Other protected locations.

### Possible mechanics

- Manual short rests.
- Manual long rests.
- Rest supplies.
- Camping equipment.
- Food consumption.
- Time progression.
- Resting costs.
- Environmental restrictions.
- Enemy interruption.
- Limited resting opportunities.
- Dungeon-specific resting restrictions.
- Difficulty-based recovery modifiers.

These are design possibilities and must not be treated as current implementation requirements.

The permanent resting system must be able to reuse the existing short-rest and long-rest recovery behavior.

Keep these systems independent of scheduler changes.

- Health calculations.
- Mana calculations.
- Class resources.
- Spellcasting.
- Combat actions.
- Equipment bonuses.
- Resource recovery formulas.

## 16. Testing Requirements

Future implementation tests must cover these cases.

### Short Rest

- Correct 25% HP recovery.
- Correct 50% mana recovery.
- Integer rounding.
- Minimum positive recovery.
- Maximum HP clamping.
- Maximum mana clamping.
- Full-health characters.
- Full-mana characters.
- Characters without mana.
- Short-rest ability restoration.
- Channel Divinity restoration.
- Long-rest-only resources remaining depleted.

### Long Rest

- Full HP restoration.
- Full mana restoration.
- Short-rest resource restoration.
- Long-rest resource restoration.
- Channel Divinity restoration.
- Appropriate condition removal.
- Persistent conditions remaining when required.
- Verify a spent Healing Potion stays empty through a short rest and wave entry. A long rest restores exactly one charge. Drinking during preparation leaves zero on entry.
- Inventory consumables remaining unchanged.

### Wave-Based Development Recovery

- Wave 1 triggers a short rest.
- Wave 2 triggers a long rest.
- Wave 3 triggers a short rest.
- Wave 4 triggers a long rest.
- Correct behavior at higher wave numbers.
- Exactly one rest per successfully completed wave.
- No recovery from individual enemy defeats.
- No recovery from unfinished waves.
- No recovery from failed waves.
- No duplicate recovery after loading a save.
- No duplicate recovery when a wave completion event repeats.
- No unintended resource refill at the beginning of the next wave.
- Disabling the temporary scheduling system.
- Configuring a different long-rest interval.

### Equipment and Conditions

- Maximum HP equipment bonuses.
- Maximum mana equipment bonuses.
- Equipment switching not restoring resources.
- Temporary effects expiring correctly.
- Persistent effects remaining correctly.
- Active weapon set persistence.
- Inventory persistence.
- Consumable persistence.

### Architecture

- Rest resolution independent of rendering.
- Rest resolution independent of animations.
- Rest resolution independent of wave presentation.
- Recovery calculations remain deterministic.
- Rest requests can originate outside the wave system.
- Resource recovery remains functional without the temporary development scheduler.
