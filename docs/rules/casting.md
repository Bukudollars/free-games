# Casting costs and rolls

## Spell Upcasting

Rank means spell level. Full casters unlock ranks through `min(9, ceil(class level / 2))` as shown in the [progression table](../../MAGIC_RULES.md#spell-progression-table). Total character level separately controls cantrip tier. Unlocking a rank restores no mana.

Keep the learned base rank available. A higher cast requires a known eligible leveled spell, a selected rank between base and unlocked maximum, a defined benefit and price at that rank, and sufficient AP and MP. No duplicate learning or permanent change occurs. Pay the [selected rank price](../../MAGIC_RULES.md#standard-spell-mana-costs) once. Custom-cost spells retain their base cost and need explicit higher prices or a configured pricing policy.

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

Reaction spells use the [shared reaction pool](../../COMBAT_RULES.md#reactions). No reaction spells are currently playable. A reaction replaces the AP payment and still requires the listed MP.

## Spell Attack Rolls

`Spell Attack Roll = 1d20 + Spell Attack Bonus - Multiple Attack Penalty - Adjacent Hostile Penalty + other applicable modifiers`

Resolve against the target's effective AC. Use the [adjacent hostile penalty](attacks.md#ranged-attacks-in-melee) once for ranged spell attack rolls (2 when threatened, otherwise 0). Melee spells, saving throws, automatic hits and healing are unaffected. This changes neither save DC nor resource costs.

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

- Apply [shared MAP](attacks.md#multiple-attack-penalty) before incrementing for each eligible attack, including melee and ranged attack-roll cantrips. Saving throw cantrips, healing and non-attack support neither incur nor advance MAP. No cast resets it.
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

Use the caster’s [spellcasting proficiency](../../MAGIC_RULES.md#spellcasting-proficiency) to calculate the spell save DC.

Add the target’s [level-based proficiency bonus](../../COMBAT_RULES.md#bounded-accuracy) once if its class grants proficiency in the save attribute. Untrained saves use the attribute modifier alone before temporary effects. Classless monsters have no save proficiencies. Party details shows the trained saves with their bonuses before temporary effects.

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

| Class  | Modifier                                                   | Purpose                 |
| ------ | ---------------------------------------------------------- | ----------------------- |
| Wizard | [Empowered Spell](../../classes/WIZARD.md#empowered-spell) | Increase spell damage   |
| Cleric | [Divine Grace](../../classes/CLERIC.md#divine-grace)       | Increase direct healing |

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
