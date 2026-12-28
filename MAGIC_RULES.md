# Hex Tactics magic

[Casting](docs/rules/casting.md) · [Effects](docs/rules/effects.md) · [Magic UI](docs/rules/magic-ui.md) · [Magic design](docs/rules/magic-design.md) · [Magic tests](docs/rules/magic-tests.md) · [Magic plans](docs/rules/magic-plans.md)

This is the authoritative reference for shared magic mechanics in Hex Tactics. Apply it alongside [general combat](COMBAT_RULES.md) and the relevant [class specification](#class-documentation-index).

**Implementation status.** The Wizard and Cleric use the reduced capacity below. The Wizard and Cleric have MP bars. Mana persists between encounters and recovers through [scheduled rests](REST_RULES.md). Current actions are listed in the class files. See [preparation](#preparation) for active spell limits. Reaction spells, modifiers and the spellbook remain planned.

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

### Spellcasting Proficiency

The Wizard and Cleric are proficient spellcasters. The current Fighter and Ranger have no spellcasting. A monster inherits its class training unless its template explicitly overrides it. Classless monsters default to untrained.

Add the [character proficiency bonus](COMBAT_RULES.md#bounded-accuracy) once to spell attacks and spell save DCs for trained casters. Untrained casters use zero for this contribution. Training is independent of weapon and saving throw proficiencies. It does not grant spells or change MP, healing or damage rolls.

`Spell Attack Bonus = Spellcasting Modifier + Spellcasting Proficiency Bonus + applicable spell accuracy bonuses`

`Spell Attack Roll = 1d20 + Spell Attack Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty + other applicable modifiers`

`Spell Save DC = 8 + Spellcasting Modifier + Spellcasting Proficiency Bonus + applicable DC bonuses`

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

Hold the score at 16 (+3) with no bonuses. Short rest shows the allowance before clamping to missing MP. Long rest shows final MP. [REST_RULES.md](REST_RULES.md#mana-recovery) governs recovery.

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

The temporary scheduler requests a [rest](REST_RULES.md#mana-recovery) after each successful wave. A short rest adds 50% of current maximum MP and a long rest fills MP. Use the applicable maximum after permanent level and attribute changes and relevant equipment bonuses. Changing equipment grants no MP. See the [Wizard example](classes/WIZARD.md#wizard-resource-management-example).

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

## Class Documentation Index

Each class file owns its attributes, proficiencies, progression, abilities, starting loadout and spell library. Add future classes to this index when adding their specifications.

### Martial Classes

The [Fighter](classes/FIGHTER.md) and [Ranger](classes/RANGER.md) currently have no MP or playable spells. Their class files cover weapon attacks and progression.

### Wizard Spell Library

See [Wizard](classes/WIZARD.md) and its [spell library](classes/wizard-spells.md#wizard-spell-library) for arcane spells and Empowered Spell.

### Cleric Spell Library

See [Cleric](classes/CLERIC.md) and its [spell library](classes/cleric-spells.md#cleric-spell-library) for divine spells, Divine Grace and Channel Divinity.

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
