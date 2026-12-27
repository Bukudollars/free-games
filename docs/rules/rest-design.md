# Recovery configuration and verification

## Resting Architecture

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

## Configurable Rest Settings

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

## Future Permanent Resting System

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

## Testing Requirements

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
