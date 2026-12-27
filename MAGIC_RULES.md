# Magic System

This is the authoritative reference for shared magic mechanics in Hex Tactics. Apply it alongside [general combat](COMBAT_RULES.md) and the relevant [class specification](#class-documentation-index).

**Implementation status.** The Wizard and Cleric use the reduced capacity below. The Wizard and Cleric have MP bars. Mana persists between encounters and recovers through [scheduled rests](REST_RULES.md). Current actions are listed in the class files. Spell selection, reactions, modifiers and the spellbook remain planned.

## Table of Contents

1. [Magic System Design Philosophy](#magic-system-design-philosophy)
1. [Spellcasting Attributes](#spellcasting-attributes)
1. [Mana System](#mana-system)
   - [Mana Progression](#mana-progression)
   - [Mana Recovery](#mana-recovery)
   - [Spell Availability Reference](#spell-availability-reference)
1. [Spell Knowledge and Progression](#spell-knowledge-and-progression)
   - [Spell Progression Table](#spell-progression-table)
1. [Hybrid Cantrip System](#hybrid-cantrip-system)
1. [Spell Upcasting](#spell-upcasting)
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
1. [Spell Rank Selection](#spell-rank-selection)
1. [Magic System Architecture](#magic-system-architecture)
1. [Testing Requirements](#testing-requirements)
   - [Mana Recovery Tests](#mana-recovery-tests)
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
- Resource management across encounters.
- Permanent spell knowledge.

### Core Rules

- Each class defines its own spellcasting attribute.
- Mana (MP) is the primary spellcasting resource.
- Choose active cantrips and leveled spells during [preparation](#preparation).
- No daily casting limits.
- No spell cooldowns by default.
- Cantrips cost zero mana.
- Spells consume action points and mana independently.
- Unspent mana carries forward across encounters.
- Spellcasting follows the established combat rules in [COMBAT_RULES.md](COMBAT_RULES.md).

Do not consume preparation slots when casting.

## Spellcasting Attributes

| Class                       | Spellcasting attribute |
| --------------------------- | ---------------------- |
| [Wizard](classes/WIZARD.md) | Intelligence (INT)     |
| [Cleric](classes/CLERIC.md) | Wisdom (WIS)           |

Use the permanent attribute score for maximum MP. Class level and spell level are distinct. Class-specific rules may explicitly override these defaults, including the attribute and mana progression.

`Spellcasting Modifier = floor((Spellcasting Attribute - 10) / 2)`

`Spell Attack Bonus = Spellcasting Modifier + Proficiency Bonus + applicable spell accuracy bonuses`

`Spell Attack Roll = 1d20 + Spell Attack Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty + other applicable modifiers`

`Spell Save DC = 8 + Spellcasting Modifier + Proficiency Bonus + applicable DC bonuses`

## Mana System

### Mana Progression

The Wizard (INT) and Cleric (WIS) share this standard. The reduced pool makes the choice between spending now and saving for a later encounter consequential. Cantrips provide sustained offense while leveled spells buy damage, healing, control and utility. Martial characters retain an endurance advantage. Casters should mix cantrips with high-impact casts and budget for healing and consumables. Fixed growth limits late-game inflation and makes upcasting a deliberate investment. The existing short and long rests still govern recovery.

- `Spellcasting Modifier = floor((Spellcasting Attribute - 10) / 2)`
- `Starting Maximum Mana = 6 + Spellcasting Modifier`
- `Additional Mana Per Class Level = 3`
- `Base Maximum Mana = 6 + Spellcasting Modifier + ((Class Level - 1) × 3)`
- `Total Maximum Mana = Base Maximum Mana + Applicable Equipment Mana Bonuses + Applicable Class Feature Mana Bonuses + Other Explicit Maximum Mana Modifiers`

```js
function calculateBaseMaximumMana(classLevel, spellcastingModifier) {
  return 6 + spellcastingModifier + (classLevel - 1) * 3;
}
```

Apply the permanent modifier once. Increasing INT from 16 (+3) to 18 (+4) permanently adds 1 MP of capacity at any level. Each additional class level independently adds 3 MP. Never multiply the modifier by level or recalculate past gains with a higher rate.

Keep current MP between zero and total maximum. A lower maximum clamps current MP. Raising capacity, changing equipment, recomputing stats or leveling up never restores spent MP. Only a separate recovery rule can grant MP. Classes without mana gain none. Future classes may explicitly define exceptions in their class sheets.

#### Standard Full-Caster Mana Progression

Hold the score at 16 (+3) with no bonuses. Short rest shows the allowance before clamping to missing MP. Long rest shows final MP. [REST_RULES.md](REST_RULES.md#5-mana-recovery) governs recovery.

| Class Level | Maximum Mana | Short Rest Recovery | Long Rest Maximum |
| ----------- | ------------ | ------------------- | ----------------- |
| 1           | 9            | 4                   | 9                 |
| 2           | 12           | 6                   | 12                |
| 3           | 15           | 7                   | 15                |
| 4           | 18           | 9                   | 18                |
| 5           | 21           | 10                  | 21                |
| 6           | 24           | 12                  | 24                |
| 7           | 27           | 13                  | 27                |
| 8           | 30           | 15                  | 30                |
| 9           | 33           | 16                  | 33                |
| 10          | 36           | 18                  | 36                |
| 11          | 39           | 19                  | 39                |
| 12          | 42           | 21                  | 42                |
| 13          | 45           | 22                  | 45                |
| 14          | 48           | 24                  | 48                |
| 15          | 51           | 25                  | 51                |
| 16          | 54           | 27                  | 54                |
| 17          | 57           | 28                  | 57                |
| 18          | 60           | 30                  | 60                |
| 19          | 63           | 31                  | 63                |
| 20          | 66           | 33                  | 66                |

#### Starting Mana by Spellcasting Attribute

| Spellcasting Attribute | Modifier | Level 1 Maximum Mana |
| ---------------------- | -------- | -------------------- |
| 8                      | -1       | 5                    |
| 10                     | +0       | 6                    |
| 12                     | +1       | 7                    |
| 14                     | +2       | 8                    |
| 16                     | +3       | 9                    |
| 18                     | +4       | 10                   |
| 20                     | +5       | 11                   |

#### Mana Progression by Attribute

| Level | +2 Modifier | +3 Modifier | +4 Modifier | +5 Modifier |
| ----- | ----------- | ----------- | ----------- | ----------- |
| 1     | 8           | 9           | 10          | 11          |
| 2     | 11          | 12          | 13          | 14          |
| 3     | 14          | 15          | 16          | 17          |
| 5     | 20          | 21          | 22          | 23          |
| 10    | 35          | 36          | 37          | 38          |
| 15    | 50          | 51          | 52          | 53          |
| 20    | 65          | 66          | 67          | 68          |

#### Mana Economy and Balancing Reference

For a level 1 caster with a +3 modifier and no bonuses, assume the full short-rest allowance fits below the cap. The budget ends before the long rest.

| Resource                                  | Value |
| ----------------------------------------- | ----- |
| Maximum Mana                              | 9     |
| Standard Level 1 Spell Cost               | 3     |
| Standard Spells from Full Mana            | 3     |
| Short Rest Mana Recovery                  | 4     |
| Maximum Mana Available Across Two Waves   | 13    |
| Standard Level 1 Spells Across Two Waves  | 4     |
| Remaining Mana After Four Standard Spells | 1     |

These figures guide encounter balance. Actual cast counts depend on spell costs, equipment, class features, consumables and explicit recovery. A Cleric spending MP on offense has less available for healing.

### Mana Recovery

Begin a fresh development session with full MP. Spend mana when a spell is successfully committed. Mana persists through turns, rounds, enemy defeats and encounter boundaries without passive regeneration. Prepared cantrips remain available at zero MP. Explicit effects such as mana potions or class abilities may restore MP.

The temporary scheduler requests a [rest](REST_RULES.md#5-mana-recovery) after each successful wave. A short rest adds 50% of current maximum MP and a long rest fills MP. Use the applicable maximum after permanent level and attribute changes and relevant equipment bonuses. Changing equipment grants no MP. See the [Wizard example](classes/WIZARD.md#wizard-resource-management-example).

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

### Spell Availability Reference

At each existing rank unlock, a caster with a constant +3 modifier starts at full MP without bonuses and casts once at the standard cost. Higher ranks take a growing share of the pool. Spell overrides and upcasting prices still apply.

| Class Level | Maximum Spell Rank | Maximum Mana | Highest Rank Cost | Remaining MP After One Cast |
| ----------- | ------------------ | ------------ | ----------------- | --------------------------- |
| 1           | 1                  | 9            | 3                 | 6                           |
| 3           | 2                  | 15           | 5                 | 10                          |
| 5           | 3                  | 21           | 8                 | 13                          |
| 7           | 4                  | 27           | 12                | 15                          |
| 9           | 5                  | 33           | 17                | 16                          |
| 11          | 6                  | 39           | 23                | 16                          |
| 13          | 7                  | 45           | 30                | 15                          |
| 15          | 8                  | 51           | 38                | 13                          |
| 17          | 9                  | 57           | 47                | 10                          |

## Spell Knowledge and Progression

### Starting Full Caster

Both the Wizard and Cleric use this progression by default.

- 3 known cantrips.
- 6 known level 1 spells.

### Preparation

Before wave 1 and after each nonfinal victory's scheduled recovery, choose active cantrips and leveled spells independently for each caster. Use the 2014 SRD [Wizard](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard) and [Cleric](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/cleric/) daily slots per rank as the maximum number of distinct active spells of that rank. Both classes have two rank-1 choices at level 1, three at level 2 and four from level 3. Only implemented known spells can be selected. Use the same tables’ Cantrips Known column as a separate preparation cap of three at levels 1–3, four at 4–9 and five from 10. This adapts the SRD knowledge count to active selections. All three starting cantrips default to active.

Changes are free and retained across waves. Only active spells can be cast, including during intermission. Changing selections does not refund mana. Lock choices during combat. Restart defaults to Magic Missile and Burning Hands for the Wizard and Healing Word and Cure Wounds for the Cleric.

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

## Hybrid Cantrip System

Prepared level 0 spells are repeatable at zero MP, including with an empty mana pool. No leveled slot, focus, wand, staff, holy symbol or weapon switch is required. Category determines default AP. Resolution separately determines MAP. Melee and ranged spell attacks remain spells and inherit no weapon accuracy, damage, range, on-hit effects or mastery. Apply eligible magical equipment bonuses.

### Cantrip action costs

| Cantrip Category           | AP  | MP  |
| -------------------------- | --- | --- |
| Single-Target Damage       | 2   | 0   |
| Multi-Target Damage        | 2   | 0   |
| Area Damage                | 2   | 0   |
| Melee Damage               | 2   | 0   |
| Support                    | 1   | 0   |
| Utility                    | 1   | 0   |
| Empowered Damaging Cantrip | 3   | 0   |

Explicit exceptions override these defaults. Only eligible Wizard spells can be empowered.

### Cantrip damage progression

Use [character power tier](COMBAT_RULES.md#character-power-tiers) + 1 dice. Use d6 for standard damage and d4 for reduced damage or added utility.

| Character Level | Power Tier | Standard Damage | Reduced Damage |
| --------------- | ---------- | --------------- | -------------- |
| 1–4             | 1          | 2d6             | 2d4            |
| 5–10            | 2          | 3d6             | 3d4            |
| 11–16           | 3          | 4d6             | 4d4            |
| 17–20           | 4          | 5d6             | 5d4            |

| Character Level | Standard Average | Reduced Average |
| --------------- | ---------------- | --------------- |
| 1–4             | 7                | 5               |
| 5–10            | 10.5             | 7.5             |
| 11–16           | 14               | 10              |
| 17–20           | 17.5             | 12.5            |

Scale automatically at levels 5, 11 and 17 independently of spell rank. Scaling changes no AP, MP, accuracy or DC. Range and secondary effects stay fixed unless specified. Add no casting attribute to damage by default. Cantrips have no ordinary mana upcast.

Starting dice draw inspiration from [Ignition](https://2e.aonprd.com/Spells.aspx?ID=1565), [Electric Arc](https://2e.aonprd.com/Spells.aspx?ID=1509) and [Telekinetic Projectile](https://2e.aonprd.com/Spells.aspx?ID=1718). Use the custom milestones above.

## Spell Upcasting

Rank means spell level. Full casters unlock ranks through `min(9, ceil(class level / 2))` as shown in the [progression table](#spell-progression-table). Total character level separately controls cantrip tier. Unlocking a rank restores no mana.

Keep the learned base rank available. A higher cast requires a known eligible leveled spell, a selected rank between base and unlocked maximum, a defined benefit and price at that rank, and sufficient AP and MP. No duplicate learning or permanent change occurs. Pay the [selected rank price](#standard-spell-mana-costs) once. Custom-cost spells retain their base cost and need explicit higher prices or a configured pricing policy.

Keep AP, accuracy, DC, range, area and duration unchanged by default. Definitions may grant dice, targets, projectiles, area, duration, temporary HP or other explicit effects. Leave undefined ranks unavailable, especially for repeated effects, unusual riders, projectiles or complex targeting. Upcasting and class modifiers are independent design features pending implementation.

### Chromatic Orb

Standard direct damage adds one primary die per rank above base. Chromatic Orb starts at rank 1 with 3d8.

| Selected Rank | Mana | AP  | Damage | Average |
| ------------- | ---- | --- | ------ | ------- |
| 1             | 3    | 2   | 3d8    | 13.5    |
| 2             | 5    | 2   | 4d8    | 18      |
| 3             | 8    | 2   | 5d8    | 22.5    |
| 4             | 12   | 2   | 6d8    | 27      |
| 5             | 17   | 2   | 7d8    | 31.5    |
| 6             | 23   | 2   | 8d8    | 36      |
| 7             | 30   | 2   | 9d8    | 40.5    |
| 8             | 38   | 2   | 10d8   | 45      |
| 9             | 47   | 2   | 11d8   | 49.5    |

### Cure Wounds

Standard direct healing adds one primary die per rank above base. Apply WIS once (+3 here). Averages precede HP limits.

| Selected Rank | Mana | AP  | Healing | Average |
| ------------- | ---- | --- | ------- | ------- |
| 1             | 3    | 2   | 1d8 + 3 | 7.5     |
| 2             | 5    | 2   | 2d8 + 3 | 12      |
| 3             | 8    | 2   | 3d8 + 3 | 16.5    |
| 4             | 12   | 2   | 4d8 + 3 | 21      |
| 5             | 17   | 2   | 5d8 + 3 | 25.5    |
| 6             | 23   | 2   | 6d8 + 3 | 30      |
| 7             | 30   | 2   | 7d8 + 3 | 34.5    |
| 8             | 38   | 2   | 8d8 + 3 | 39      |
| 9             | 47   | 2   | 9d8 + 3 | 43.5    |

## Spell Action Economy

All spells use the existing three-action combat system.

| Spell Category             | Default AP Cost                 |
| -------------------------- | ------------------------------- |
| Damaging Cantrip           | 2                               |
| Support or Utility Cantrip | 1                               |
| Variable-Action Spell      | 1–3                             |
| Quick Spell                | 1                               |
| Standard Spell             | 2                               |
| Powerful Spell             | 3                               |
| Reaction Spell             | Reaction                        |
| Modified Spell             | Base AP plus specified modifier |

Individual spells may override their default AP costs.

### Casting Requirements

The caster must meet all of the following requirements.

- Know the selected spell. Every class can cast learned spells without equipping a focus, wand, staff or holy symbol, freeing a hand or switching weapons.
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

`Spell Attack Roll = 1d20 + Spell Attack Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty + other applicable modifiers`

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

- Apply [shared MAP](COMBAT_RULES.md#multiple-attack-penalty) before incrementing for each eligible attack, including melee and ranged attack-roll cantrips. Saving throw cantrips, healing and non-attack support neither incur nor advance MAP. No cast resets it.
- Specify multi-roll behavior per spell. Off-turn reactions are exempt unless stated. Upcasting and class modifiers preserve the original counting rules.
- Missed spell attacks still increment the counter.
- Saving throw spells do not increase or suffer the multiple attack penalty.
- Automatic-hit spells do not increase or suffer the multiple attack penalty.
- Utility and defensive spells do not increase the attack counter.
- Reset the attack counter at the beginning of each character's turn.

Spell attack critical successes deal double total damage unless explicitly overridden.

Do not automatically add the spellcasting modifier to spell damage unless specified by the spell.

## Spell Saving Throws

`Saving Throw = 1d20 + Relevant Attribute Modifier + Applicable Proficiency Bonus + Other Valid Modifiers`

`Spell Save DC = 8 + Caster Spellcasting Modifier + Caster Proficiency Bonus + applicable DC bonuses`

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

| Class  | Modifier                                             | Purpose                 |
| ------ | ---------------------------------------------------- | ----------------------- |
| Wizard | [Empowered Spell](classes/WIZARD.md#empowered-spell) | Increase spell damage   |
| Cleric | [Divine Grace](classes/CLERIC.md#divine-grace)       | Increase direct healing |

Allow at most one modifier per cast unless explicitly overridden. Validate ownership, eligibility and the modified costs before commitment. Reject costs above the caster's available AP or MP. Use the modified definition for both previews and resolution.

Both modifiers cost +1 AP and +0 MP with a total ceiling of 3 AP. Apply one extra primary die after scaling. Each example costs 2 AP normally or 3 AP modified. Accuracy, DC and MAP behavior stay unchanged.

### Empowered Spell

Eligible Wizard damage gains one die. Fire Bolt costs zero MP.

| Character Level | Normal Fire Bolt | Empowered Fire Bolt |
| --------------- | ---------------- | ------------------- |
| 1–4             | 2d6              | 3d6                 |
| 5–10            | 3d6              | 4d6                 |
| 11–16           | 4d6              | 5d6                 |
| 17–20           | 5d6              | 6d6                 |

| Chromatic Orb Rank | Mana | Normal Damage | Empowered Damage |
| ------------------ | ---- | ------------- | ---------------- |
| 1                  | 3    | 3d8           | 4d8              |
| 2                  | 5    | 4d8           | 5d8              |
| 3                  | 8    | 5d8           | 6d8              |
| 4                  | 12   | 6d8           | 7d8              |
| 5                  | 17   | 7d8           | 8d8              |

### Divine Grace

Eligible Cleric direct healing gains one die. Exclude temporary HP and individual ongoing ticks. These examples assume WIS +3.

| Cure Wounds Rank | Mana | Normal Healing | Divine Grace |
| ---------------- | ---- | -------------- | ------------ |
| 1                | 3    | 1d8 + 3        | 2d8 + 3      |
| 2                | 5    | 2d8 + 3        | 3d8 + 3      |
| 3                | 8    | 3d8 + 3        | 4d8 + 3      |
| 4                | 12   | 4d8 + 3        | 5d8 + 3      |
| 5                | 17   | 5d8 + 3        | 6d8 + 3      |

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

Classes and monsters can declare one defense per damage type in `defenses`. Each instance inherits its class defenses with monster overrides. Unlisted types deal normal damage. Apply immunity (zero), resistance (half, rounded down) or vulnerability (double) after critical or save adjustments. Magic Missile applies the defense to the combined damage per target. See [SRD damage modifiers](https://www.5esrd.com/gamemastering/special-abilities/).

### Burning Hands

The Wizard can select [Burning Hands](https://www.5esrd.com/database/spell/burning-hands/) for 2 AP and 3 MP. Select the highlighted casting hex first, then choose a direction using any other hex, including empty ground. The cone must include a visible enemy. Preview affected units and confirm before spending. A different casting hex adds the normal path and movement AP cost. Include centers within 30 degrees on either side of that direction, up to three hexes away. Full cover and solid edges block propagation. Partial and heavy cover grant no save bonus. The caster is excluded. Allies can be hit.

Roll 3d6 fire once. Each affected creature rolls its own basic DEX save against the caster’s spell DC. Use the current DEX modifier without additional save proficiencies. Apply the four outcomes above. This cast neither uses nor changes the multiple attack penalty.

## Magical Conditions

### Implemented combat effects

Hover or focus a unit to inspect its effects. Up and down markers distinguish benefits and penalties. Remaining turns count down at the end of the affected unit’s turn. Next-roll bonuses expire when the relevant roll occurs, even on failure. Previews never consume an effect.

| Source          | Effect                                 | Expires                             |
| --------------- | -------------------------------------- | ----------------------------------- |
| Frost Bolt      | Reduced movement speed                 | After one recipient turn            |
| Shocking Grasp  | Reactions disabled                     | After one recipient turn            |
| Guiding Bolt    | Increased accuracy against this target | Next attack roll against the target |
| Resistance      | Bonus to saves                         | Next saving throw                   |
| Bless           | Bonus to attacks and saves             | After three recipient turns         |
| Shield of Faith | Increased AC                           | After three recipient turns         |

These effects end when their recipient leaves combat or the encounter ends. The combat log reports expiration and use. Weapon swaps preserve these spell effects. For stacking restrictions see [starting spell interactions](#starting-spell-interactions).

### Condition roadmap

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

1. Validate the caster and known base definition. Determine character tier.
2. Apply automatic cantrip scaling or validate the selected leveled rank and apply its defined benefits.
3. Validate and apply the selected class modifier.
4. Include eligible equipment and ability bonuses. Apply each contribution exactly once.
5. Validate final AP or reaction availability and total selected-rank MP.

6. Validate the selected target.
7. Validate range.
8. Validate line of sight.
9. Determine applicable cover.
10. Determine affected hexes and characters.
11. Calculate spell attack bonuses or saving throw DC.
12. Commit the cast.
13. Consume AP or the available reaction and the listed MP.
14. Resolve spell attacks or saving throws.
15. Roll the assembled damage or healing expression once per defined component.
16. Apply critical success or saving throw modifiers.
17. Apply resistances, vulnerabilities, and immunities.
18. Apply damage or healing, then secondary effects.
19. Update applicable attack counters.
20. Resolve defeated characters.
21. Update combat logs and presentation.
22. Check combat and wave completion.
23. Hand completed encounters to the [encounter transition](COMBAT_RULES.md#encounter-completion-and-resting).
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

Show actual MP gained in the [rest summary](REST_RULES.md#12-rest-user-interface).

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

Show active counts and limits for each rank in preparation.

### Spell Hotbar

- Allow players to assign learned spells to a customizable hotbar.
- Hotbar changes consume no AP or mana.
- Removing a spell from the hotbar does not remove spell knowledge.
- The spellbook can display inactive spells for inspection.
- Grey out unavailable spells.
- Display why a spell cannot currently be cast.

### Modifier Controls

Offer only the caster's eligible class modifiers. Show the active modifier, revised AP and MP costs, dice, expected damage or healing and other affected properties. Disable unaffordable choices and explain why.

#Both modifiers cost +1 AP and +0 MP with a total ceiling of 3 AP. Apply one extra primary die after scaling. Each example costs 2 AP normally or 3 AP modified. Accuracy, DC and MAP behavior stay unchanged.

### Empowered Spell

Eligible Wizard damage gains one die. Fire Bolt costs zero MP.

| Character Level | Normal Fire Bolt | Empowered Fire Bolt |
| --------------- | ---------------- | ------------------- |
| 1–4             | 2d6              | 3d6                 |
| 5–10            | 3d6              | 4d6                 |
| 11–16           | 4d6              | 5d6                 |
| 17–20           | 5d6              | 6d6                 |

| Chromatic Orb Rank | Mana | Normal Damage | Empowered Damage |
| ------------------ | ---- | ------------- | ---------------- |
| 1                  | 3    | 3d8           | 4d8              |
| 2                  | 5    | 4d8           | 5d8              |
| 3                  | 8    | 5d8           | 6d8              |
| 4                  | 12   | 6d8           | 7d8              |
| 5                  | 17   | 7d8           | 8d8              |

### Divine Grace

Eligible Cleric direct healing gains one die. Exclude temporary HP and individual ongoing ticks. These examples assume WIS +3.

| Cure Wounds Rank | Mana | Normal Healing | Divine Grace |
| ---------------- | ---- | -------------- | ------------ |
| 1                | 3    | 1d8 + 3        | 2d8 + 3      |
| 2                | 5    | 2d8 + 3        | 3d8 + 3      |
| 3                | 8    | 3d8 + 3        | 4d8 + 3      |
| 4                | 12   | 4d8 + 3        | 5d8 + 3      |
| 5                | 17   | 5d8 + 3        | 6d8 + 3      |

## Spell Targeting Preview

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

## Spell Rank Selection

Offer the original rank and unlocked, defined higher ranks. Show each price and benefit. Disable unaffordable options. Remember the last selection where helpful while requiring clear selection before any extra MP spend. Update the [preview](COMBAT_RULES.md#damage-preview) immediately without extra confirmation dialogs.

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
- Route rest recovery through [RestManager](REST_RULES.md#13-resting-architecture). ManaSystem never listens for wave completion.
- Prevent duplicate wave completion events from restoring resources multiple times.
- Keep spell resolution independent of Babylon.js rendering.
- Keep gameplay independent of animations and particle effects.
- Missing visual effects must never prevent a spell from resolving.
- Support deterministic testing.
- Support future server-authoritative combat.

## Testing Requirements

Cover the following cases when implementing magic.

### Mana

Use these regression cases at +3 with no bonuses.

| Class Level | Expected Maximum Mana |
| ----------- | --------------------- |
| 1           | 9                     |
| 2           | 12                    |
| 3           | 15                    |
| 5           | 21                    |
| 10          | 36                    |
| 15          | 51                    |
| 20          | 66                    |

- Check level 1 modifiers +2, +3, +4 and +5 against 8, 9, 10 and 11 MP. A change from +3 to +4 adds exactly 1 capacity at any level. Gaining a level at fixed modifier adds exactly 3.
- Verify equipment bonuses, clamping on removal and no free MP from repeated swaps, leveling or stat recalculation. Check both bounds, including zero.
- Verify unchanged spell prices, overrides, unlocks, upcasting prices, cantrip AP and damage progression. Empowered Spell and Divine Grace add no MP cost. Channel Divinity works at zero MP with a charge and valid target.
- Spellcasting modifier changes.
- Level-up mana progression.
- Spell-specific mana costs.
- Insufficient mana.
- Zero-mana cantrip casting.
- Maximum mana limits.
- Invalid casts consuming no mana.

### Mana Recovery Tests

- Verify short-rest gains of 4, 7 and 10 MP from empty pools of 9, 15 and 21. At 7/9 gain only 2. A long rest fills the pool.

- Full MP on a fresh session and carryover into subsequent encounters.
- Mana remaining unchanged between normal turns.
- Mana remaining unchanged between rounds.
- Individual enemy defeats not restoring mana.
- Wave completion alone granting no MP. Verify partial short-rest and full long-rest gains.
- Rest resolution finishing before the next wave without a second refill on entry or equipment changes.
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
- Access to prepared cantrips and leveled spells.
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

### Verify Cantrips

- Damaging cantrips costing 2 AP.
- Utility cantrips costing 1 AP.
- Support cantrips costing 1 AP.
- Zero mana consumption.
- Correct d4 and d6 scaling.
- Correct damage at all power tier boundaries.
- Automatic scaling without spending mana.
- No cantrip upcasting through normal spell ranks.
- Correct empowered cantrip damage.
- Correct scaling against injured Toll the Dead targets.

### Verify Spell Upcasting

- Minimum spell rank validation.
- Maximum unlocked spell rank validation.
- Insufficient mana.
- Correct selected-rank mana cost.
- No double charging of mana.
- Correct additional damage dice.
- Correct additional healing dice.
- Correct interaction with Empowered Spell.
- Correct interaction with Divine Grace.
- Spells without upcasting definitions remaining unaffected.
- Original-rank casting remaining available.
- Invalid or cancelled upcasting consuming no resources.

## Class Documentation Index

Each class file owns its attributes, proficiencies, progression, abilities, starting loadout and spell library. Add future classes to this index when adding their specifications.

### Martial Classes

The [Fighter](classes/FIGHTER.md) and [Ranger](classes/RANGER.md) currently have no MP or playable spells. Their class files cover weapon attacks and progression.

### Wizard Spell Library

See [Wizard](classes/WIZARD.md) and its [spell library](classes/WIZARD.md#wizard-spell-library) for arcane spells and Empowered Spell.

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

## Starting spell interactions

- The fixed playable grants are in the [Wizard](classes/WIZARD.md) and [Cleric](classes/CLERIC.md) sheets. Preparation is enabled. Upcasting and class modifiers remain pending.
- Select a spell before choosing a target. Chromatic Orb requires an element. Blink Step chooses an open visible destination directly. Bless previews a primary ally and up to two additional eligible allies from the casting position.
- The implementation counts the stated one or three turns on the recipient's turn counter. Resistance and Guiding Bolt use the next relevant roll. Shocking Grasp records reaction suppression, but the encounter has no reaction actions.
- Support currently targets other living allies. Duplicate active conditions and the overlapping Bless and Resistance save bonuses are unavailable pending stacking decisions. These implementation limits do not establish stacking or concentration rules.
- Wizard Armor awaits a duration and removal rules. Grease awaits duration, save triggers and outcomes, friendly fire and prone recovery. Neither spell is granted yet.

## Unresolved Mechanics

These questions require design decisions. Do not infer answers from tabletop defaults.

- **Level-up selections.** Combat leveling is automatic. Decide how to select spells and cantrips, including when the available library cannot supply all 44 leveled spells.
- **Targeting and effects.** Define missing durations, concentration, saving throw outcomes, friendly fire and stacking per spell. See the open decisions for the [Wizard](classes/WIZARD.md#open-decisions-and-future-expansion) and [Cleric](classes/CLERIC.md#open-decisions-and-future-expansion).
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
