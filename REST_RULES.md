# Resting and resource recovery

[Configuration, future exploration and tests](docs/rules/rest-design.md) · [Victory and intermission](COMBAT_RULES.md#encounter-completion-and-resting)

## Resource Recovery Table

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

## Health Recovery

For eligible characters with positive maximum HP, short rests add `max(1, floor(maxHP / 4))`. Long rests fill HP. Clamp to the current maximum. Apply explicit healing restrictions. Rest grants neither temporary HP nor a higher maximum.

**Prototype ruling.** After victory, fallen party members recover from zero HP using the same allowance as surviving allies. They stay off the completed battlefield and return on the next deployment if they have positive HP. A level gain alone never revives a character.

Death and revival follow their own rules. Rest alone cannot resurrect the dead.

## Mana Recovery

Use the [current maximum](MAGIC_RULES.md#mana-progression). For positive maximum MP, short rests add `max(1, floor(maxMP / 2))`. Long rests fill MP. Clamp to maximum. Noncasters gain no MP. Cantrips remain available at zero MP.

HP and MP recover through rests or explicit effects. Turns, rounds, kills, equipment swaps and encounter boundaries grant no passive recovery.

## Class Resource Recovery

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

The [Fighter’s Second Wind](classes/FIGHTER.md#baseline-abilities) uses short-rest recovery. Wave entry alone preserves its charge.

### Healing Potion

Each hero starts a fresh run with one Healing Potion charge. Only a long rest refills it to one (`LONG_REST`). Short rests and wave entry preserve the remaining charge. Unused charges never accumulate. Combat and intermission share this charge. Drinking after a rest spends the charge for the next wave as well. Inventory consumables remain separate and do not restock.

### Channel Divinity

Level 1 Clerics share one charge between Turn Undead and Divine Restoration when available. Either rest fills the pool independently of MP. No passive recharge.

## Temporary Effects and Conditions

Clear combat counters, pending actions, selections, restrictions and temporary combat effects. Each effect defines expiration at turn end, next turn start, round end, encounter end, short rest, long rest, explicit removal or permanent duration. A long rest includes short-rest expirations. Preserve persistent conditions unless their own policy removes them.

## Temporary Wave-Based Rest System

Start a new run at wave 1 with full standard resources. After a completed victory, apply progression first. Request exactly one rest for the party, short on odd waves and long on even waves by default. No rest for incomplete or failed waves. Keep the schedule configurable and separate from recovery. Replays of the same completion event, loading saves and entering a wave must never duplicate recovery.

## Example Resource Management

### Level 1 Wizard

At fixed maxima of 8 HP and 9 MP, a short rest takes 3 HP and 3 MP to 5 HP and 7 MP. A long rest fills both.

### Level 1 Cleric

At fixed maxima of 10 HP and 9 MP, a short rest takes 4 HP and 3 MP to 6 HP and 7 MP, restoring an expended Channel Divinity charge.

## Rest Resolution Order

1. Validate permission, type, completion and uniqueness. Finish pending actions and identify eligible allies.
2. Determine modifiers, expire effects and recalculate maxima and derived statistics.
3. Apply HP, MP, class resources and eligible charges in order. Reset combat state and clamp values.
4. Commit the receipt and state atomically. Update the UI, persist both where supported and continue. Interrupted or invalid requests grant nothing.

## Equipment and Resting

Preserve armor, active set, inventory and permanent bonuses. Apply explicit rules only for ammunition or repairs. Allow free between-wave configuration without reapplying recovery.

## Rest User Interface

Show wave, rest type, names, before and after values, actual gains, restored charges and cleared or persistent conditions. Hide MP for noncasters. Show next wave and scheduled rest only when another wave remains. Keep the original receipt alongside live resources during intermission healing. Avoid extra confirmations and delays.

## Resting Architecture

The combat manager finalizes victory. The scheduler selects a rest. `RestManager` resolves it once and returns the original summary on repeat requests. Keep simulation independent of rendering. Classes define pools and recharge categories. Centralize formulas and defaults in [rest-manager.ts](apps/frontend/src/lib/hex/rest-manager.ts).
