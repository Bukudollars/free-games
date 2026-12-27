# Magic System

This document is the authoritative design specification for Hex Tactics spellcasting, mana, magical abilities, progression and the Mage spell library. It extends [COMBAT_RULES.md](COMBAT_RULES.md), which governs shared combat mechanics.

**Implementation status.** The Mage has Fire Bolt and Magic Missile as fixed actions. Both the Mage and Cleric have MP bars and recover to their recalculated maximum at wave victory. The Cleric uses the same mana formula with WIS and Cleric level. Holy Light remains a free ranged basic attack. Other spells, spell selection, empowerment, reactions and the spellbook remain design specifications.

## Table of Contents

1. [Design Philosophy](#design-philosophy)
1. [Spellcasting Statistics](#spellcasting-statistics)
1. [Mana System](#mana-system)
1. [Spell Knowledge and Progression](#spell-knowledge-and-progression)
1. [Spell Action Economy](#spell-action-economy)
1. [Spell Attack Rolls](#spell-attack-rolls)
1. [Spell Saving Throws](#spell-saving-throws)
1. [Empowered Spell](#empowered-spell)
1. [Mage Spell Library](#mage-spell-library)
   - [Cantrips (Level 0)](#cantrips-level-0)
   - [Level 1 Offensive Spells](#level-1-offensive-spells)
   - [Level 1 Defensive Spells](#level-1-defensive-spells)
   - [Level 1 Battlefield Control Spells](#level-1-battlefield-control-spells)
   - [Level 1 Utility and Mobility Spells](#level-1-utility-and-mobility-spells)
1. [Default Starting Mage Loadout](#default-starting-mage-loadout)
1. [Spell Targeting](#spell-targeting)
1. [Damage Types and Conditions](#damage-types-and-conditions)
1. [Spell Resolution Order](#spell-resolution-order)
1. [Magic User Interface](#magic-user-interface)
1. [Magic System Architecture](#magic-system-architecture)
1. [Testing Requirements](#testing-requirements)
1. [External References](#external-references)
1. [Unresolved Mechanics](#unresolved-mechanics)
1. [Future Expansion](#future-expansion)

## Design Philosophy

The Mage is an Intelligence-based spontaneous spellcaster inspired by the D&D Wizard, adapted to Hex Tactics.

The design combines the following systems.

- D&D-style ability scores and bounded accuracy.
- Pathfinder-style three-action economy.
- Pathfinder-style four degrees of success.
- Mana-based spellcasting.
- Tactical hex-grid positioning.
- Wave-based resource management.
- Permanent spell knowledge.

### Core Rules

- Intelligence is the Mage's primary spellcasting attribute.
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

## Spellcasting Statistics

Use the current permanent INT modifier across the entire maximum MP formula. Mage level and spell level are distinct.

`INT Modifier = floor((Intelligence - 10) / 2)`

`Spell Attack Bonus = INT Modifier + Proficiency Bonus`

`Spell Attack Roll = 1d20 + INT Modifier + Proficiency Bonus - Multiple Attack Penalty`

`Spell Save DC = 8 + INT Modifier + Proficiency Bonus`

`Starting Maximum Mana = 10 + (INT Modifier × 2)`

`Additional Mana Per Mage Level = 3 + INT Modifier`

`Maximum Mana = 10 + (INT Modifier × 2) + ((Mage Level - 1) × (3 + INT Modifier))`

Recalculate maximum mana when Intelligence permanently changes.

Current mana must never fall below zero or exceed maximum mana.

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

## Mana System

### Mana Progression

This progression holds Intelligence at 16.

| Mage Level | Maximum Mana |
| ---------- | ------------ |
| 1          | 16           |
| 2          | 22           |
| 3          | 28           |
| 4          | 34           |
| 5          | 40           |
| 6          | 46           |
| 7          | 52           |
| 8          | 58           |
| 9          | 64           |
| 10         | 70           |
| 11         | 76           |
| 12         | 82           |
| 13         | 88           |
| 14         | 94           |
| 15         | 100          |
| 16         | 106          |
| 17         | 112          |
| 18         | 118          |
| 19         | 124          |
| 20         | 130          |

### Mana Recovery — Current Wave-Based System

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

#### Wave example

A level 1 Mage begins Wave 1 with 16/16 MP. Across several turns the Mage casts Chromatic Orb (3 MP), Burning Hands (3 MP), Magic Missile (3 MP) and Arcane Blast (4 MP). The remaining balance is `16 − 3 − 3 − 3 − 4 = 3 MP`.

When Wave 1 is completed, mana automatically returns to 16/16 MP before Wave 2 begins.

This example holds level and Intelligence constant to isolate recovery. Apply permanent level and INT changes when computing the new maximum. Restore to that maximum once. Starting the next wave with full MP is the result of recovery, not a second grant.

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

### Starting Mage

- 3 known cantrips.
- 6 known level 1 spells.
- All known spells are available for casting.
- No preparation requirements.
- No spell slot restrictions.
- No limit on how many learned spells can be accessed during combat.

### Learning New Spells

- Learn two additional spells per Mage level after level 1.
- Select new spells from any unlocked spell level.
- Gain an additional cantrip at Mage levels 4 and 10.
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

| Mage Level | Cantrips Known | Spells Known | Maximum Spell Level |
| ---------- | -------------- | ------------ | ------------------- |
| 1          | 3              | 6            | 1                   |
| 2          | 3              | 8            | 1                   |
| 3          | 3              | 10           | 2                   |
| 4          | 4              | 12           | 2                   |
| 5          | 4              | 14           | 3                   |
| 6          | 4              | 16           | 3                   |
| 7          | 4              | 18           | 4                   |
| 8          | 4              | 20           | 4                   |
| 9          | 4              | 22           | 5                   |
| 10         | 5              | 24           | 5                   |
| 11         | 5              | 26           | 6                   |
| 12         | 5              | 28           | 6                   |
| 13         | 5              | 30           | 7                   |
| 14         | 5              | 32           | 7                   |
| 15         | 5              | 34           | 8                   |
| 16         | 5              | 36           | 8                   |
| 17         | 5              | 38           | 9                   |
| 18         | 5              | 40           | 9                   |
| 19         | 5              | 42           | 9                   |
| 20         | 5              | 44           | 9                   |

`Maximum Spell Level = min(9, ceil(Mage Level / 2))`

Spells Known excludes cantrips and equals `6 + 2 × (Mage Level − 1)`. These are baseline values before additional spells acquired through exploration or rewards.

## Spell Action Economy

All spells use the existing three-action combat system.

| Spell Category  | Default AP Cost |
| --------------- | --------------- |
| Cantrip         | 1               |
| Quick Spell     | 1               |
| Standard Spell  | 2               |
| Powerful Spell  | 3               |
| Reaction Spell  | Reaction        |
| Empowered Spell | Base AP + 1     |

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

`Spell Attack Roll = 1d20 + INT Modifier + Proficiency Bonus - Multiple Attack Penalty`

Resolve against the target's effective AC.

Use the established four degrees of success.

| Result           | Requirement                |
| ---------------- | -------------------------- |
| Critical Success | Result >= AC + 10          |
| Success          | Result >= AC and < AC + 10 |
| Failure          | Result < AC and > AC - 10  |
| Critical Failure | Result <= AC - 10          |

Natural 20 improves the result by one degree.

Natural 1 reduces the result by one degree.

Clamp results between Critical Failure and Critical Success.

### Multiple Attack Penalty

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

Do not automatically add Intelligence to spell damage unless specified by the spell.

## Spell Saving Throws

`Saving Throw = 1d20 + Relevant Attribute Modifier + Applicable Proficiency Bonus + Other Valid Modifiers`

`Spell Save DC = 8 + Caster INT Modifier + Caster Proficiency Bonus`

Resolve saving throws from the target’s perspective. Use the four thresholds in [Spell Attack Rolls](#spell-attack-rolls), substituting spell save DC for effective AC.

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

Follow [Directional Cover](COMBAT_RULES.md#directional-cover) and [Line of Sight](COMBAT_RULES.md#line-of-sight-los). Resolve Take Cover upgrades before partial-cover exceptions. Arcane Bolt ignores partial cover only.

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
- Fog Cloud may block vision without blocking physical movement.
- Spell-specific exceptions must be explicitly documented.

### Area of Effect

- Use logical hex geometry.
- Preview every affected hex before casting.
- Highlight affected friendly and hostile characters.
- Support individual saving throws for each affected target.
- Use identical area calculations for previews and resolution.
- Resolve obstruction using logical terrain data.
- Do not use Babylon.js particle collisions to determine damage.
- Define friendly-fire behavior for each spell.
- Do not assume all area spells exclude allies.

## Damage Types and Conditions

### Damage Types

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

### Magical Conditions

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
5. Validate Empowered Spell eligibility.
6. Validate the selected target.
7. Validate range.
8. Validate line of sight.
9. Determine applicable cover.
10. Determine affected hexes and characters.
11. Calculate spell attack bonuses or saving throw DC.
12. Commit the cast.
13. Consume AP or the available reaction and the listed MP.
14. Resolve spell attacks or saving throws.
15. Calculate base and empowered damage.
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

### Mage HUD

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

### Empowered Spell Interface

Provide an Empowered Spell toggle for eligible spells.

When empowerment is enabled, apply these changes.

- Update displayed AP cost.
- Update displayed damage dice.
- Update expected damage.
- Keep mana cost unchanged.
- Clearly indicate empowered status.
- Disable the modifier when insufficient AP remains.

### Spell Targeting Preview

Show the following details when applicable.

- Spell name.
- Spell level.
- AP cost.
- Mana cost.
- Remaining mana after casting.
- Range.
- Damage dice.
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

Support equivalent fields in the project's data model.

| Group               | Fields                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------- |
| Identity            | `id`, `name`, `description`, `spellLevel`, `category`                                   |
| Cost                | `manaCost`, `actionCost`                                                                |
| Geometry            | `range`, `minimumRange`, `targetType`, `areaShape`, `areaRadius`                        |
| Resolution          | `damageDice`, `damageType`, `attackType`, `savingThrowAttribute`, `savingThrowBehavior` |
| Target restrictions | `requiresLineOfSight`, `affectedByCover`, `ignoresPartialCover`, `allowsFriendlyFire`   |
| Modifiers           | `canBeEmpowered`, `empoweredDamageDie`, `attackCounterIncrement`                        |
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
- Intelligence modifier changes.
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

### Empowered Spell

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

1. Explicit user instructions.
2. `MAGIC_RULES.md` for magic-specific mechanics.
3. [COMBAT_RULES.md](COMBAT_RULES.md) for general combat mechanics.
4. Established project-specific design decisions.
5. Relevant external tabletop references.

`MAGIC_RULES.md` extends [COMBAT_RULES.md](COMBAT_RULES.md).

Do not automatically import tabletop mechanics that conflict with the custom game design.

Use original game-facing spell descriptions and verify applicable licensing requirements before incorporating third-party content.

## Unresolved Mechanics

These questions require design decisions. Do not infer answers from tabletop defaults.

- **Level-up selections.** Combat leveling is automatic. Decide how the Mage selects new spells and cantrips, including what happens when an unlocked level has no remaining entries. The current library cannot supply all 44 leveled spells.
- **Empowerment.** Define bonus-die allocation or explicit ineligibility for Magic Missile. Do not multiply the bonus by the projectile count.
- **Areas and targeting.** Specify friendly fire per spell, exact cone footprints, secondary explosion propagation, trap placement and triggers, and the order for distributing Sleep’s HP pool.
- **Timing and effects.** Define missing durations, expiration boundaries, repeat costs and damage for Witch Bolt, any concentration requirements, non-damage save outcomes, repeat saves, stacking, temporary HP interactions and removal rules.
- **Reactions and recovery.** Define reaction triggers, refresh timing, and which fallen or otherwise unavailable party members qualify for wave recovery. Specify which effects count as elemental for Absorb Elements.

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
