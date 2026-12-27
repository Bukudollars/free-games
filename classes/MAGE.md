# Mage

This is the authoritative Mage specification for Hex Tactics. Use the [shared magic rules](../MAGIC_RULES.md) for casting and the [combat rules](../COMBAT_RULES.md) for combat and leveling.

**Implementation status.** The playable Mage has Fire Bolt and Magic Missile as fixed actions. The recommended loadout, other spells, spell selection and Empowered Spell describe planned functionality.

## Starting Equipment

Following the [Wizard reference](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard), the Mage carries a quarterstaff (1d6 + STR bludgeoning), an arcane focus, a spellbook and a scholar’s pack. Unarmored AC is 10 + DEX (11 at level 1). The Mage has one Healing Potion per wave. The primary set readies the focus for Fire Bolt. Switching to the quarterstaff gives a melee basic attack while keeping Fire Bolt and Magic Missile available.

## Table of Contents

1. [Class Overview](#class-overview)
   - [Class Identity](#class-identity)
1. [Spellcasting and Progression](#spellcasting-and-progression)
   - [Wave Example](#wave-example)
1. [Empowered Spell](#empowered-spell)
   - [Empowered Spell Rules](#empowered-spell-rules)
   - [Eligible Spells](#eligible-spells)
   - [Ineligible Spells](#ineligible-spells)
   - [Action Costs](#action-costs)
   - [Damage Examples](#damage-examples)
   - [Special Damage Rules](#special-damage-rules)
   - [Example Turns](#example-turns)
   - [Empowered Spell Interface](#empowered-spell-interface)
1. [Mage Spell Library](#mage-spell-library)
   - [Cantrips (Level 0)](#cantrips-level-0)
   - [Level 1 Offensive Spells](#level-1-offensive-spells)
   - [Level 1 Defensive Spells](#level-1-defensive-spells)
   - [Level 1 Battlefield Control Spells](#level-1-battlefield-control-spells)
   - [Level 1 Utility and Mobility Spells](#level-1-utility-and-mobility-spells)
1. [Default Starting Mage Loadout](#default-starting-mage-loadout)
   - [Starting Cantrips](#starting-cantrips)
   - [Starting Level 1 Spells](#starting-level-1-spells)
1. [Mage Testing Requirements](#mage-testing-requirements)
   - [Modifier Tests](#modifier-tests)
1. [Open Decisions and Future Expansion](#open-decisions-and-future-expansion)

## Class Overview

The Mage is an Intelligence-based spontaneous spellcaster inspired by the D&D Wizard, adapted to Hex Tactics.

### Class Identity

| Property                           | Value               |
| ---------------------------------- | ------------------- |
| Primary and spellcasting attribute | Intelligence (INT)  |
| Hit die                            | 1d6                 |
| Primary role                       | Magical damage      |
| Secondary role                     | Battlefield control |
| Signature modifier                 | Empowered Spell     |

The current level 1 Mage has STR 8, DEX 12, CON 12, INT 18, WIS 14 and CHA 12. INT determines accuracy, save DC and MP. It does not add damage unless the individual spell says so. No further proficiencies are specified here.

### Level 1 Derived Statistics

The playable Mage starts with 7 HP (6 + 1 CON), AC 11, +1 initiative, 6 hexes of movement per Move, 3 AP and one Healing Potion per wave. With INT 18 and +2 proficiency, the Mage has 18 MP, +6 spell attack and spell save DC 14.

## Spellcasting and Progression

Use the [standard mana progression](../MAGIC_RULES.md#mana-progression) with INT and Mage level. Apply [automatic leveling](../COMBAT_RULES.md#automatic-leveling) to attributes and HP. Use the updated INT modifier for the entire MP calculation before [wave recovery](../MAGIC_RULES.md#wave-based-mana-recovery).

Start with three cantrips and six level 1 spells. Learn two more spells per additional Mage level and one more cantrip at each of levels 4 and 10. Follow the [full-caster progression](../MAGIC_RULES.md#spell-progression-table). All known spells are immediately available without preparation. Empowered Spell is a class ability outside these counts.

The following example uses a level 1 Mage with 16 Intelligence.

| Statistic             | Value |
| --------------------- | ----- |
| Intelligence          | 16    |
| Intelligence Modifier | +3    |
| Proficiency Bonus     | +2    |
| Spell Attack Bonus    | +5    |
| Spell Save DC         | 13    |
| Maximum Mana          | 16    |
| Action Points         | 3     |

### Wave Example

A level 1 Mage begins Wave 1 with 16/16 MP. Across several turns the Mage casts Chromatic Orb (3 MP), Burning Hands (3 MP), Magic Missile (3 MP) and Arcane Blast (4 MP). The remaining balance is `16 − 3 − 3 − 3 − 4 = 3 MP`.

When Wave 1 is completed, mana automatically returns to 16/16 MP before Wave 2 begins.

This example holds level and Intelligence constant to isolate recovery. Apply permanent level and INT changes when computing the new maximum. Restore to that maximum once. Starting the next wave with full MP is the result of recovery, not a second grant.

## Empowered Spell

Empowered Spell is the Mage's equivalent to Power Attack.

It allows a caster to spend an additional action point to increase the damage of an eligible offensive spell.

Empowered Spell is a casting modifier. It does not require separate versions of existing spells.

### Empowered Spell Rules

| Property                   | Value                  |
| -------------------------- | ---------------------- |
| Additional AP              | 1                      |
| Additional Mana            | 0                      |
| Additional Damage          | One primary damage die |
| Accuracy Bonus             | None                   |
| Range                      | Unchanged              |
| Area of Effect             | Unchanged              |
| Saving Throw DC            | Unchanged              |
| Attack Counter             | Same as original spell |
| Cooldown                   | None                   |
| Maximum Modifiers Per Cast | 1                      |

### Eligible Spells

- Damaging cantrips.
- Damaging leveled spells.
- Eligible single-target offensive spells.
- Eligible area-of-effect damage spells.

### Ineligible Spells

- Healing spells.
- Defensive spells.
- Utility spells.
- Non-damaging spells.
- Reaction spells.
- Spells already costing 3 AP.
- Spells explicitly marked as ineligible.

### Action Costs

| Base AP | Empowered AP |
| ------- | ------------ |
| 1       | 2            |
| 2       | 3            |
| 3       | Unavailable  |

### Damage Examples

| Spell          | Normal Damage | Empowered Damage |
| -------------- | ------------- | ---------------- |
| Fire Bolt      | 1d10          | 2d10             |
| Frost Bolt     | 1d8           | 2d8              |
| Arcane Bolt    | 1d8           | 2d8              |
| Shocking Grasp | 1d10          | 2d10             |
| Poison Spray   | 1d12          | 2d12             |
| Burning Hands  | 3d6           | 4d6              |
| Chromatic Orb  | 3d8           | 4d8              |
| Thunderwave    | 2d8           | 3d8              |
| Acid Arrow     | 2d8           | 3d8              |

### Special Damage Rules

- Add one die of the primary damage die type.
- Do not duplicate the entire damage expression.
- Do not increase every projectile independently.
- Do not increase every damage-over-time tick.
- Do not increase secondary explosion damage unless explicitly specified.
- Area spells increase their shared damage roll before individual saving throws.
- Multi-projectile spells must define how the bonus die is allocated or be marked ineligible.
- Critical successes double total damage after empowerment.
- Saving throw damage adjustments occur after empowerment.

### Example Turns

- Move + Empowered Fire Bolt = 3 AP.
- Empowered Burning Hands = 3 AP.
- Empowered Chromatic Orb = 3 AP.
- Empowered Frost Bolt + Take Cover = 3 AP.
- Empowered Arcane Blast = Invalid.

The modified cost cannot exceed 3 AP. This modifier belongs to the Mage and is not automatically granted to other classes.

### Empowered Spell Interface

Provide an Empowered Spell toggle for eligible spells.

When empowerment is enabled, apply these changes.

- Update displayed AP cost.
- Update displayed damage dice.
- Update expected damage.
- Keep mana cost unchanged.
- Clearly indicate empowered status.
- Disable the modifier when insufficient AP remains.

## Mage Spell Library

These tables define the Mage spell library for cantrips and level 1 spells. Higher spell levels have progression rules but no entries here.

Access to the spell library does not automatically grant knowledge of every spell.

All distances are measured in hexes.

These are custom spell adaptations for this game.

### Cantrips (Level 0)

All cantrips cost 0 MP.

| Spell          | AP  | Range | Damage         | Resolution         | Effect                                       |
| -------------- | --- | ----- | -------------- | ------------------ | -------------------------------------------- |
| Fire Bolt      | 1   | 8     | 1d10 Fire      | Spell Attack       | Basic ranged magical attack                  |
| Frost Bolt     | 1   | 6     | 1d8 Cold       | Spell Attack       | Reduce movement by 1 hex for one turn on hit |
| Arcane Bolt    | 1   | 8     | 1d8 Force      | Spell Attack       | Ignore partial cover                         |
| Shocking Grasp | 1   | 1     | 1d10 Lightning | Melee Spell Attack | Prevent reactions for one turn on hit        |
| Acid Splash    | 1   | 5     | 1d6 Acid       | DEX Save           | Affect up to two adjacent hostile targets    |
| Poison Spray   | 1   | 2     | 1d12 Poison    | CON Save           | Release poisonous gas at one target          |
| Mage Hand      | 1   | 5     | None           | Utility            | Interact with eligible distant objects       |
| Light          | 1   | Touch | None           | Utility            | Illuminate a 4-hex radius                    |

### Level 1 Offensive Spells

| Spell         | AP  | MP  | Range | Damage            | Resolution   | Effect                                                         |
| ------------- | --- | --- | ----- | ----------------- | ------------ | -------------------------------------------------------------- |
| Magic Missile | 2   | 3   | 8     | 3 × (1d4+1) Force | Automatic    | Three projectiles that may be divided between targets          |
| Burning Hands | 2   | 3   | 3     | 3d6 Fire          | DEX Save     | 3-hex cone                                                     |
| Chromatic Orb | 2   | 3   | 7     | 3d8 Elemental     | Spell Attack | Select elemental damage type                                   |
| Thunderwave   | 2   | 3   | Self  | 2d8 Thunder       | CON Save     | 2-hex radius, push targets 2 hexes on failed save              |
| Ice Knife     | 2   | 3   | 6     | 1d10 Piercing     | Spell Attack | Secondary 2d6 Cold explosion in a 1-hex radius using DEX saves |
| Witch Bolt    | 2   | 3   | 5     | 1d12 Lightning    | Spell Attack | Establish a magical connection for repeat damage               |
| Acid Arrow    | 2   | 3   | 7     | 2d8 Acid          | Spell Attack | Additional 1d6 Acid damage next turn on hit                    |
| Arcane Blast  | 3   | 4   | 8     | 4d8 Force         | Spell Attack | Powerful single-target magical attack                          |

#### Chromatic Orb damage options

- Acid
- Cold
- Fire
- Lightning
- Poison
- Thunder

#### Magic Missile special rules

- Automatically hits valid targets.
- Cannot bypass full cover.
- Cannot critically hit.
- Does not increase the multiple attack penalty.
- Each projectile has its own damage roll.
- Empowerment must not increase every projectile independently.

### Level 1 Defensive Spells

| Spell           | AP       | MP  | Range | Effect                                                   |
| --------------- | -------- | --- | ----- | -------------------------------------------------------- |
| Mage Armor      | 2        | 3   | Touch | Base AC becomes 13 + DEX modifier while unarmored        |
| Shield          | Reaction | 2   | Self  | Gain +4 AC until the beginning of the caster's next turn |
| False Life      | 2        | 2   | Self  | Gain 1d4+4 temporary HP                                  |
| Absorb Elements | Reaction | 2   | Self  | Halve incoming elemental damage                          |
| Arcane Ward     | 2        | 3   | 5     | Grant an ally 1d6+INT modifier temporary HP              |
| Protection      | 2        | 3   | 5     | Grant an ally +2 AC for 3 turns                          |

Mage Armor replaces the normal unarmored base AC calculation. It does not grant an additional +13 AC.

### Level 1 Battlefield Control Spells

| Spell          | AP  | MP  | Range | Effect                                                            |
| -------------- | --- | --- | ----- | ----------------------------------------------------------------- |
| Sleep          | 2   | 3   | 6     | Affect a 2-hex radius using a 5d8 HP pool                         |
| Grease         | 2   | 2   | 6     | Create slippery terrain in a 2-hex radius, DEX save or fall prone |
| Fog Cloud      | 2   | 2   | 8     | Create a 3-hex radius cloud that blocks normal vision             |
| Color Spray    | 2   | 2   | 3     | Blind affected creatures in a cone for one turn                   |
| Cause Fear     | 2   | 3   | 6     | Frighten one target on a failed WIS save                          |
| Charm Person   | 2   | 3   | 5     | Prevent a humanoid from attacking the caster on a failed WIS save |
| Entangling Ice | 2   | 3   | 6     | Immobilize one target on a failed STR save                        |
| Arcane Snare   | 2   | 2   | 5     | Place a magical trap that immobilizes an enemy                    |

### Level 1 Utility and Mobility Spells

| Spell               | AP       | MP  | Range | Effect                                                |
| ------------------- | -------- | --- | ----- | ----------------------------------------------------- |
| Blink Step          | 1        | 3   | 3     | Teleport to a visible, unoccupied, valid hex          |
| Expeditious Retreat | 1        | 2   | Self  | Increase movement speed by 3 hexes for 3 turns        |
| Jump                | 1        | 2   | Touch | Allow a target to leap across obstacles up to 4 hexes |
| Feather Fall        | Reaction | 1   | 6     | Negate falling damage                                 |
| Detect Magic        | 1        | 1   | Self  | Reveal magical objects and effects within 8 hexes     |
| Identify            | 2        | 1   | Touch | Reveal an item's magical properties                   |
| Alarm               | 2        | 1   | 5     | Alert the party when an enemy enters a protected area |

## Default Starting Mage Loadout

Use this selection when a new Mage has not been assigned a custom starting spell selection.

### Starting Cantrips

- Fire Bolt
- Frost Bolt
- Shocking Grasp

### Starting Level 1 Spells

- Magic Missile
- Burning Hands
- Chromatic Orb
- Mage Armor
- Grease
- Blink Step

All nine starting spells are immediately available without preparation.

## Mage Testing Requirements

Use the [shared tests](../MAGIC_RULES.md#testing-requirements). Check INT scaling, starting knowledge and unlocks. Verify Fire Bolt at zero MP, individual Magic Missile rolls, split targeting and full cover. Check Arcane Bolt against partial and enhanced cover. Verify that Mage Armor replaces the unarmored base.

### Modifier Tests

- Correct additional AP cost.
- Unchanged mana cost.
- Correct additional damage die.
- Critical damage calculations.
- Saving throw interactions.
- Multi-projectile restrictions.
- Damage-over-time restrictions.
- Ineligible spells.
- Preventing spells from exceeding 3 AP.
- Accurate targeting previews.

## Open Decisions and Future Expansion

- **Empowerment.** Define bonus-die allocation or explicit ineligibility for Magic Missile. Do not multiply the bonus by the projectile count.
- **Areas and targeting.** Specify friendly fire per spell, exact cone footprints, secondary explosion propagation, trap placement and triggers, and the order for distributing Sleep’s HP pool.
- **Timing and effects.** Define missing durations, expiration boundaries, repeat costs and damage for Witch Bolt, any concentration requirements, non-damage save outcomes, repeat saves, stacking, temporary HP interactions and removal rules.

Define which effects qualify for Absorb Elements. Higher-level spells, spell research and additional learning sources remain future work. The current library contains 8 cantrips and 29 level 1 spells.
