# Wizard

This is the authoritative Wizard specification for Hex Tactics. Use the [shared magic rules](../MAGIC_RULES.md) for casting and the [combat rules](../COMBAT_RULES.md) for combat and leveling.

**Implementation status.** Seven of the nine default spells are playable. The fixed loadout includes Fire Bolt, Frost Bolt, Shocking Grasp, Magic Missile, Burning Hands, Chromatic Orb and Blink Step. Wizard Armor and Grease remain pending under [unresolved mechanics](../MAGIC_RULES.md#unresolved-mechanics). Spell selection, upcasting and Empowered Spell remain planned.

## Starting Equipment

Following the [Wizard reference](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard), the Wizard carries a quarterstaff (1d6 + STR bludgeoning), a spellbook and a scholar’s pack. Unarmored AC is 10 + DEX (11 at level 1). The Wizard has one Healing Potion charge that [refills only on a long rest](../REST_RULES.md#healing-potion). The quarterstaff is the only equipped weapon. Its melee attack costs 1 AP and uses STR. Fire Bolt, Magic Missile and Burning Hands remain separate spell actions with no focus or weapon switch required.

## Table of Contents

1. [Class Overview](#class-overview)
   - [Class Identity](#class-identity)
1. [Spellcasting and Progression](#spellcasting-and-progression)
   - [Wizard Mana Progression](#wizard-mana-progression)
   - [Wizard Resource Management Example](#wizard-resource-management-example)
1. [Wizard Resource Recovery](#wizard-resource-recovery)
1. [Empowered Spell](#empowered-spell)
   - [Empowered Spell Rules](#empowered-spell-rules)
   - [Eligible Spells](#eligible-spells)
   - [Ineligible Spells](#ineligible-spells)
   - [Action Costs](#action-costs)
   - [Damage Examples](#damage-examples)
   - [Special Damage Rules](#special-damage-rules)
   - [Example Turns](#example-turns)
   - [Empowered Spell Interface](#empowered-spell-interface)
1. [Wizard Weapon Mastery](#wizard-weapon-mastery)
1. [Wizard Spell Library](#wizard-spell-library)
   - [Cantrips (Level 0)](#cantrips-level-0)
     - [Wizard Cantrip Progression](#wizard-cantrip-progression)
   - [Level 1 Offensive Spells](#level-1-offensive-spells)
   - [Level 1 Defensive Spells](#level-1-defensive-spells)
   - [Level 1 Battlefield Control Spells](#level-1-battlefield-control-spells)
   - [Level 1 Utility and Mobility Spells](#level-1-utility-and-mobility-spells)
1. [Default Starting Wizard Loadout](#default-starting-wizard-loadout)
   - [Starting Cantrips](#starting-cantrips)
   - [Starting Level 1 Spells](#starting-level-1-spells)
1. [Wizard Testing Requirements](#wizard-testing-requirements)
   - [Modifier Tests](#modifier-tests)
1. [Open Decisions and Future Expansion](#open-decisions-and-future-expansion)

## Class Overview

The Wizard is an Intelligence-based spontaneous spellcaster inspired by the D&D Wizard, adapted to Hex Tactics.

### Class Identity

| Property                           | Value               |
| ---------------------------------- | ------------------- |
| Primary and spellcasting attribute | Intelligence (INT)  |
| Hit die                            | 1d6                 |
| Primary role                       | Magical damage      |
| Secondary role                     | Battlefield control |
| Signature modifier                 | Empowered Spell     |

The current level 1 Wizard has STR 8, DEX 12, CON 12, INT 18, WIS 14 and CHA 12. INT determines accuracy, save DC and MP. It does not add damage unless the individual spell says so. No further proficiencies are specified here.

### Level 1 Derived Statistics

The playable Wizard starts with 7 HP (6 + 1 CON), AC 11, +1 initiative, 6 hexes of movement per Move, 3 AP and one Healing Potion charge that [refills only on a long rest](../REST_RULES.md#healing-potion). With INT 18 and +2 proficiency, the Wizard has +6 spell attack and spell save DC 14. The reduced capacity is 10 MP, with 5 MP recoverable on a short rest.

## Spellcasting and Progression

Use the [standard mana progression](../MAGIC_RULES.md#mana-progression) with INT and Wizard level. Apply [automatic leveling](../COMBAT_RULES.md#automatic-leveling) to attributes and HP. Use the updated INT modifier for the entire MP calculation before [rest recovery](../REST_RULES.md#5-mana-recovery).

Start with three cantrips and six level 1 spells. Learn two more spells per additional Wizard level and one more cantrip at each of levels 4 and 10. Follow the [full-caster progression](../MAGIC_RULES.md#spell-progression-table). Choose two active rank-1 spells at level 1 during [preparation](../MAGIC_RULES.md#preparation). Prepare up to three cantrips separately, rising to four at level 4 and five at level 10. Empowered Spell is a class ability outside these counts.

### Wizard Mana Progression

Use the [shared capacity calculation](../MAGIC_RULES.md#mana-progression) with Intelligence as the primary spellcasting attribute.

- `Intelligence Modifier = floor((Intelligence - 10) / 2)`
- `Starting Maximum Mana = 6 + Intelligence Modifier`
- `Base Maximum Mana = 6 + Intelligence Modifier + ((Wizard Level - 1) × 3)`

Each additional Wizard level grants 3 MP of capacity. Add equipment, class feature and other explicit bonuses separately. Apply [rest recovery](../REST_RULES.md#5-mana-recovery) after recalculation.

The standard level 1 example uses 16 Intelligence.

| Statistic                        | Value |
| -------------------------------- | ----- |
| Intelligence                     | 16    |
| Intelligence Modifier            | +3    |
| Proficiency Bonus                | +2    |
| Spell Attack Bonus               | +5    |
| Spell Save DC                    | 13    |
| Maximum Mana                     | 9     |
| Mana Gained Per Additional Level | 3     |
| Short Rest Mana Recovery         | 4     |
| Long Rest Mana Recovery          | Full  |
| Action Points                    | 3     |

### Wizard Resource Management Example

Hold level 1 and Intelligence 16 (+3) constant to isolate spending. These examples include planned abilities and assume eligible targets and the listed spells available in each wave. They show selected actions across turns and need not spend every AP.

#### Wave 1

| Turn  | Action              | Mana Spent | Remaining MP |
| ----- | ------------------- | ---------- | ------------ |
| Start | Full resources      | 0          | 9            |
| 1     | Chromatic Orb       | 3          | 6            |
| 2     | Fire Bolt           | 0          | 6            |
| 3     | Burning Hands       | 3          | 3            |
| 4     | Empowered Fire Bolt | 0          | 3            |
| Rest  | Short Rest          | Recover 4  | 7            |

#### Wave 2

| Turn  | Action              | Mana Spent | Remaining MP |
| ----- | ------------------- | ---------- | ------------ |
| Start | Previous resources  | 0          | 7            |
| 1     | Arcane Blast        | 4          | 3            |
| 2     | Frost Bolt          | 0          | 3            |
| 3     | Chromatic Orb       | 3          | 0            |
| 4     | Empowered Fire Bolt | 0          | 0            |
| Rest  | Long Rest           | Recover 9  | 9            |

## Wizard Resource Recovery

Follow the [standard rest rules](../REST_RULES.md). Mana persists across encounters. See the [level 1 Wizard example](../REST_RULES.md#level-1-wizard).

| Resource | Short Rest     | Long Rest |
| -------- | -------------- | --------- |
| Health   | 25% maximum HP | Full      |
| Mana     | 50% maximum MP | Full      |

Budget MP across encounters. Prepared cantrips remain available at zero MP. Empowered Spell costs no extra mana and needs no recharge. Rests preserve all learned spells and active selections.

## Empowered Spell

Empowered Spell is the Wizard's equivalent to Power Attack.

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
| Fire Bolt      | 2d6           | 3d6              |
| Frost Bolt     | 2d4           | 3d4              |
| Arcane Bolt    | 2d4           | 3d4              |
| Shocking Grasp | 2d6           | 3d6              |
| Acid Splash    | 2d4           | 3d4              |
| Poison Spray   | 2d6           | 3d6              |

| Burning Hands | 3d6 | 4d6 |
| Chromatic Orb | 3d8 | 4d8 |
| Thunderwave | 2d8 | 3d8 |
| Acid Arrow | 2d8 | 3d8 |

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

| Situation                | Actions                        | AP  | MP  |
| ------------------------ | ------------------------------ | --- | --- |
| Mobile offense           | Move + Fire Bolt               | 3   | 0   |
| Defensive offense        | Fire Bolt + Take Cover         | 3   | 0   |
| Maximum cantrip damage   | Empowered Fire Bolt            | 3   | 0   |
| Area damage              | Move + Burning Hands           | 3   | 3   |
| Elemental attack         | Move + Chromatic Orb           | 3   | 3   |
| Empowered offense        | Empowered Chromatic Orb        | 3   | 3   |
| Rank 2 offense           | Move + Rank 2 Chromatic Orb    | 3   | 5   |
| Rank 2 empowered offense | Empowered Rank 2 Chromatic Orb | 3   | 5   |
| Single-target burst      | Arcane Blast                   | 3   | 4   |

Assume known spells and unlocked ranks. Empowered Burning Hands also costs 3 AP and 3 MP. Arcane Blast already costs 3 AP and cannot be empowered.

### Empowered Spell Interface

Provide an Empowered Spell toggle for eligible spells.

When empowerment is enabled, apply these changes.

- Update displayed AP cost.
- Update displayed damage dice.
- Update expected damage.
- Keep mana cost unchanged.
- Clearly indicate empowered status.
- Disable the modifier when insufficient AP remains.

## Wizard Weapon Mastery

The Wizard gains no automatic [mastery](../COMBAT_RULES.md#weapon-mastery). Proficiency, equipment bonuses, magical weapons and explicitly granted feats still apply where eligible.

## Wizard Spell Library

These tables define the Wizard spell library for cantrips and level 1 spells. Higher spell levels have progression rules but no entries here.

Access to the spell library does not automatically grant knowledge of every spell.

All distances are measured in hexes.

These are custom spell adaptations for this game.

### Cantrips (Level 0)

| Cantrip        | AP  | MP  | Range | Base Damage   | Resolution          | MAP | Effect                                       |
| -------------- | --- | --- | ----- | ------------- | ------------------- | --- | -------------------------------------------- |
| Fire Bolt      | 2   | 0   | 8     | 2d6 Fire      | Ranged Spell Attack | Yes | Direct fire damage                           |
| Frost Bolt     | 2   | 0   | 6     | 2d4 Cold      | Ranged Spell Attack | Yes | Reduce movement by 1 hex for one turn on hit |
| Arcane Bolt    | 2   | 0   | 8     | 2d4 Force     | Ranged Spell Attack | Yes | Ignore partial cover                         |
| Shocking Grasp | 2   | 0   | 1     | 2d6 Lightning | Melee Spell Attack  | Yes | Prevent reactions for one turn on hit        |
| Acid Splash    | 2   | 0   | 5     | 2d4 Acid      | DEX Save            | No  | Affect up to two adjacent hostile targets    |
| Poison Spray   | 2   | 0   | 2     | 2d6 Poison    | CON Save            | No  | Release poisonous gas at one target          |
| Wizard Hand    | 1   | 0   | 5     | None          | Utility             | No  | Interact with eligible distant objects       |
| Light          | 1   | 0   | Touch | None          | Utility             | No  | Illuminate a 4-hex radius                    |

#### Wizard Cantrip Progression

Use [automatic tier scaling](../MAGIC_RULES.md#hybrid-cantrip-system) and [shared MAP](../COMBAT_RULES.md#multiple-attack-penalty). Attack rolls advance the counter once even on a miss. Saves and non-attack effects preserve it. No focus or set change is required.

| Cantrip        | Levels 1–4 | Levels 5–10 | Levels 11–16 | Levels 17–20 |
| -------------- | ---------- | ----------- | ------------ | ------------ |
| Fire Bolt      | 2d6        | 3d6         | 4d6          | 5d6          |
| Frost Bolt     | 2d4        | 3d4         | 4d4          | 5d4          |
| Arcane Bolt    | 2d4        | 3d4         | 4d4          | 5d4          |
| Shocking Grasp | 2d6        | 3d6         | 4d6          | 5d6          |
| Acid Splash    | 2d4        | 3d4         | 4d4          | 5d4          |
| Poison Spray   | 2d6        | 3d6         | 4d6          | 5d6          |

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

[Chromatic Orb](../MAGIC_RULES.md#chromatic-orb) adds one d8 per rank above 1, reaching 11d8 at rank 9. [Empowered Spell](../MAGIC_RULES.md#empowered-spell) adds one more d8 for 3 AP total at the same rank price. Other upcasts remain pending.

#### Chromatic Orb damage options

- Acid
- Cold
- Fire
- Lightning
- Poison
- Thunder

#### Magic Missile special rules

Assign one projectile per selection, including repeat selections of the same enemy. Use the projectile count in the spell definition. Undo removes the last assignment. Only Confirm commits the complete allocation, including any planned approach. Recheck resources, target identity, occupancy, range and sight before payment. Spend the spell cost once and apply the separately rolled damage together per enemy.

- Automatically hits valid targets.
- Cannot bypass full cover.
- Cannot critically hit.
- Does not increase the multiple attack penalty.
- Each projectile has its own damage roll.
- Empowerment must not increase every projectile independently.

### Level 1 Defensive Spells

| Spell           | AP       | MP  | Range | Effect                                                   |
| --------------- | -------- | --- | ----- | -------------------------------------------------------- |
| Wizard Armor    | 2        | 3   | Touch | Base AC becomes 13 + DEX modifier while unarmored        |
| Shield          | Reaction | 2   | Self  | Gain +4 AC until the beginning of the caster's next turn |
| False Life      | 2        | 2   | Self  | Gain 1d4+4 temporary HP                                  |
| Absorb Elements | Reaction | 2   | Self  | Halve incoming elemental damage                          |
| Arcane Ward     | 2        | 3   | 5     | Grant an ally 1d6+INT modifier temporary HP              |
| Protection      | 2        | 3   | 5     | Grant an ally +2 AC for 3 turns                          |

Wizard Armor replaces the normal unarmored base AC calculation. It does not grant an additional +13 AC.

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

## Default Starting Wizard Loadout

Use this selection when a new Wizard has not been assigned a custom starting spell selection.

### Starting Cantrips

- Fire Bolt
- Frost Bolt
- Shocking Grasp

### Starting Level 1 Spells

- Magic Missile
- Burning Hands
- Chromatic Orb
- Wizard Armor
- Grease
- Blink Step

The nine starting spells describe knowledge. Preparation limits active cantrips and leveled spells. See implementation status above for current availability.

## Wizard Testing Requirements

Use the [shared tests](../MAGIC_RULES.md#testing-requirements). Check INT scaling, starting knowledge and unlocks. Verify Fire Bolt at zero MP, individual Magic Missile rolls, split targeting and full cover. Check Arcane Bolt against partial and enhanced cover. Verify that Wizard Armor replaces the unarmored base.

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
- **Areas and targeting.** For future spells, specify friendly fire, exact cone footprints, secondary explosion propagation, trap placement and triggers, and the order for distributing Sleep’s HP pool.
- **Timing and effects.** Define missing durations, expiration boundaries, repeat costs and damage for Witch Bolt, any concentration requirements, non-damage save outcomes, repeat saves, stacking, temporary HP interactions and removal rules.

Define which effects qualify for Absorb Elements. Higher-level spells, spell research and additional learning sources remain future work. The current library contains 8 cantrips and 29 level 1 spells.
