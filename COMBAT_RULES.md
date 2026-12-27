# Hex Tactics Combat Rules

This document is the authoritative design specification for Hex Tactics. Apply it to
the tactical simulation in `apps/frontend/src/lib/hex/` and its combat UI. Rune
Arena is a separate encounter with its own rules.

**Current implementation.** Hex Tactics supports Move, Basic Attack, Power Attack, Aimed Shot, Raise Shield, Take Cover, Drink Potion, and End Turn.
The Ranger's Longbow Shot costs 1 AP and uses DEX. The Cleric's basic Attack uses STR and the equipped mace (1d6 + STR modifier bludgeoning).
See the playable [Wizard](classes/WIZARD.md) and [Cleric](classes/CLERIC.md) loadouts.
The playable bolts scale by power tier. Proficiency follows the bounded accuracy table. Weapon Mastery and upcasting remain design targets.

Fire Bolt (INT, fire) and [Divine Bolt](classes/CLERIC.md#cantrips-level-0) (WIS, radiant) each require 2 AP and 0 MP for a ranged spell attack at range 8, starting at 2d6. Magic Missile costs 2 AP and 3 MP for three automatic force hits at range 8.

Divine Bolt alternates Suzie's embedded `SpellCast` and
`Blessing` animations without adding a status effect. [Healing Word](classes/CLERIC.md#level-1-healing-spells) costs 1 AP and 3 MP. Cure Wounds costs 2 AP and 3 MP at touch range. See [starting spell interactions](MAGIC_RULES.md#starting-spell-interactions) for support and attack effects.
Each wave starts a new combat with a fresh initiative roll. A round is one pass
through the initiative order within that combat.

**Design status.** The custom rules below override tabletop equivalents. They
describe the required behavior even where the game still differs. The current
game offers Raise Shield only with an equipped shield and limits Aimed Shot to the Ranger's longbow.
Use **Switch** or **X** to compare two prepared sets and confirm a change for 1 AP. Before wave 1 and between waves, **Weapon sets** allows free selection for each hero. Restart restores primary sets. Enemies currently have no spare weapons. The [adjacent ranged penalty](#ranged-attacks-in-melee) applies to ranged weapons and spell attack rolls. Inventory editing, battlefield items and proficiency checks are approved
design, pending implementation. [Future feats](#future-weapon-switching-feats)
are proposals only.
The arena uses low crates for partial cover, rocks for heavy cover, solid walls
for full cover and grates for movement blocking without cover. Select an adjacent
crate or the active unit to Take Cover. Target previews use the same logical
sight lines and degree calculations as attacks. Advanced tactical AI comparisons remain future work.

## Table of Contents

- [Design Philosophy](#design-philosophy)
- [External Rules References](#external-rules-references)
- [Rules Precedence](#rules-precedence)
- [Research Requirements](#research-requirements)
- [Hybrid Ruleset Restrictions](#hybrid-ruleset-restrictions)
- [Digital Game Adaptation](#digital-game-adaptation)
- [Content and Licensing](#content-and-licensing)
- [Core Attributes](#core-attributes)
- [Derived Statistics](#derived-statistics)
- [Character Power Tiers](#character-power-tiers)
- [Bounded Accuracy](#bounded-accuracy)
- [Automatic Leveling](#automatic-leveling)
- [Encounter Completion and Resting](#encounter-completion-and-resting)
- [Hexagonal Grid](#hexagonal-grid)
- [Initiative and Turn Order](#initiative-and-turn-order)
- [Action Economy](#action-economy)
- [Weapon Sets](#weapon-sets)
  - [Starting equipment](#starting-equipment)
  - [Combat and wave boundaries](#combat-and-wave-boundaries)
  - [Switch resolution](#switch-resolution)
  - [Battlefield weapons](#battlefield-weapons)
  - [Active equipment and shields](#active-equipment-and-shields)
  - [Equipment requirements and spells](#equipment-requirements-and-spells)
  - [Example turns](#example-turns)
- [Movement](#movement)
- [Attack Rolls](#attack-rolls)
  - [Weapon proficiency](#weapon-proficiency)
  - [Ranged attacks in melee](#ranged-attacks-in-melee)
  - [Weapon Feats](#weapon-feats)
  - [Power Attack](#power-attack)
  - [Aimed Shot](#aimed-shot)
- [Multiple Attack Penalty](#multiple-attack-penalty)
- [Degrees of Success](#degrees-of-success)
- [Weapon Mastery](#weapon-mastery)
- [Combat Balance Reference](#combat-balance-reference)
- [Damage](#damage)
- [Terrain and Obstacle Data](#terrain-and-obstacle-data)
- [Line of Sight (LOS)](#line-of-sight-los)
- [Directional Cover](#directional-cover)
- [Attack Resolution Order](#attack-resolution-order)
- [Combat Presentation](#combat-presentation)
- [Grid Highlighting](#grid-highlighting)
- [Combat Interface](#combat-interface)
  - [Weapon switching controls](#weapon-switching-controls)
- [Damage Preview](#damage-preview)
- [Monsters and Wave Formations](#monsters-and-wave-formations)
- [Enemy AI](#enemy-ai)
- [Architecture and Development Rules](#architecture-and-development-rules)
  - [Equipment data and responsibilities](#equipment-data-and-responsibilities)
  - [Dependencies and documentation differences](#dependencies-and-documentation-differences)
- [Configurable Progression Data](#configurable-progression-data)
- [Future Expansion](#future-expansion)
  - [Future weapon switching feats](#future-weapon-switching-feats)
- [Testing Requirements](#testing-requirements)
  - [Equipment regression coverage](#equipment-regression-coverage)
- [Change Management](#change-management)

## Design Philosophy

The game uses a custom turn-based tactical RPG combat system inspired by D&D 5e and Pathfinder 2e.

- D&D 5e-style bounded accuracy and attribute modifiers.
- Pathfinder 2e-style three-action economy.
- Pathfinder 2e-style degrees of success.
- Pathfinder 2e-style multiple attack penalties.
- Tactical positioning using a hexagonal grid.
- Gradual numerical progression.
- Character customization through future feats and abilities.
- These are design inspirations. Do not automatically introduce additional tabletop rules unless explicitly requested.

Configure equipment outside combat. During combat, spending one action to
change a prepared set competes with repositioning or accepting a close-range
accuracy penalty. Basic attacks favor flexibility and efficient use of AP. Power Attack concentrates
melee damage. Aimed Shot rewards precision against protected targets. Take Cover
protects a direction. Movement should improve attack angles and make positioning,
terrain and remaining AP meaningful choices. Do not add tabletop mechanics,
accuracy penalties, cooldowns, stamina costs or other resource requirements
without explicit user approval.

Keep lower-rank spells and repeatable cantrips useful across encounters. Control damage growth independently of accuracy and HP. Reward positioning and class-specific choices while minimizing routine inputs. Use the [5e SRD](https://www.5esrd.com/) for bounded accuracy, proficiency, advancement milestones and upcasting inspiration. Pathfinder informs tactical costs, degrees of success, [attack penalties](https://2e.aonprd.com/Rules.aspx?ID=322) and [spell classification](https://2e.aonprd.com/Rules.aspx?ID=2221). The hybrid rules below take precedence.

## External Rules References

Use these sources for design guidance when researching, implementing, or expanding Hex Tactics. The topics below assign a primary reference to each mechanic. Listing a topic does not authorize its implementation.

### Pathfinder 2e — Archives of Nethys

Use [Archives of Nethys](https://2e.aonprd.com/) for tactical mechanics and action economy. Prefer Pathfinder 2e Remastered rules unless the project explicitly specifies otherwise.

- Three-action economy, combat actions, multiple attack penalties, and action-based spellcasting.
- Four degrees of success, critical successes and failures, and natural 20 and natural 1 adjustments.
- Tactical combat and positioning, flanking, cover, concealment, and difficult terrain.
- Reactions, attacks of opportunity, and special combat maneuvers.
- Character feats, weapon traits, conditions, and status effects.

### Dungeons & Dragons 5e — 5e SRD

Use the [5e SRD](https://www.5esrd.com/) for character statistics and numerical scaling. Prefer the 2014-era rules unless explicitly instructed otherwise.

- Core ability scores and modifiers, bounded accuracy, Armor Class, proficiency bonus progression, and initiative.
- Hit points, hit dice, weapon damage dice, saving throws, and skill checks.
- Character level progression and experience points.
- Equipment and armor statistics, damage types, resistances, and immunities.
- Monster statistics and baseline numerical balancing.

## Rules Precedence

Follow the [project rules hierarchy](AGENTS.md#rules-precedence). Explicit class exceptions apply within their stated scope.

External references never automatically override established project rules. If the sources disagree, use the tactical and numerical responsibilities above. Avoid combining incompatible bonuses, progression systems, or calculations. For example, the automatic leveling and bounded accuracy rules below take precedence over external XP and proficiency tables.

## Research Requirements

For a new gameplay mechanic or an ambiguous rule, first check for a project override. When web access is available, consult the designated site and verify the specific rule, action, condition, feat, spell, item, or creature entry before implementation. If a reference is inaccessible, disclose the limitation and identify any unverified claims.

Document significant deviations from the source and include direct entry URLs in design documentation where useful. Routine refactoring and changes that leave gameplay rules intact require no external research.

## Hybrid Ruleset Restrictions

Require an explicit design decision before introducing any of these mechanics.

- Pathfinder's level-based proficiency scaling or full numerical progression.
- D&D's standard action, bonus action, and movement economy.
- D&D's automatic critical hits or advantage and disadvantage system.
- Square-grid movement assumptions or tabletop mechanics that conflict with existing game systems.

## Digital Game Adaptation

Adapt mechanics to the Babylon.js turn-based browser game. Convert spatial measurements to hex distances using a configurable conversion. Preserve the three-action economy, bounded accuracy, and consistent numerical scaling.

Keep calculations deterministic, testable, and independent of rendering and animation. Automate tabletop bookkeeping and avoid complexity that adds no gameplay value.

## Content and Licensing

Use both websites as rules and design references. Write original implementation code and game-facing descriptions. Do not indiscriminately copy site content, artwork, character descriptions, lore, or proprietary assets. Verify applicable licensing and attribution requirements before incorporating third-party content.

Keep game data independent of website availability. Never introduce a runtime dependency on either reference website without explicit authorization.

## Core Attributes

Every character has six core attributes.

- STR — Strength
- DEX — Dexterity
- CON — Constitution
- INT — Intelligence
- WIS — Wisdom
- CHA — Charisma

Calculate each modifier with `Math.floor((attributeScore - 10) / 2)`.

| Score    | 8   | 10  | 12  | 14  | 16  | 18  | 20  |
| -------- | --- | --- | --- | --- | --- | --- | --- |
| Modifier | -1  | +0  | +1  | +2  | +3  | +4  | +5  |

## Derived Statistics

Every character must support the following statistics.

- Current HP
- Maximum HP
- Armor Class (AC)
- Movement Speed
- Initiative
- Proficiency Bonus
- Attack Bonus
- Weapon Damage
- Attack Range
- Maximum Action Points
- Remaining Action Points
- Attacks Made This Turn

Use bounded accuracy. Do not automatically add character level to attack rolls, defenses, or skill checks.

Starting proficiency bonus is +2.

## Character Power Tiers

| Tier | Character Levels | Description |
| ---- | ---------------- | ----------- |
| 1    | 1–4              | Adventurer  |
| 2    | 5–10             | Veteran     |
| 3    | 11–16            | Hero        |
| 4    | 17–20            | Legendary   |

Use total character level for mastery, cantrip damage and explicitly designated features. Tier is independent of proficiency, spell rank, maximum mana, attributes, equipment rarity, enemy difficulty and wave. It grants no accuracy, AC or save DC.

```text
getPowerTier(characterLevel):
    if characterLevel >= 17: return 4
    if characterLevel >= 11: return 3
    if characterLevel >= 5: return 2
    return 1
```

## Bounded Accuracy

| Character Level | Proficiency Bonus |
| --------------- | ----------------- |
| 1–4             | +2                |
| 5–8             | +3                |
| 9–12            | +4                |
| 13–16           | +5                |
| 17–20           | +6                |

Apply this proficiency schedule unless a class explicitly overrides it. Never add level directly to weapon or spell rolls, AC, spell DCs, saves or skill checks. Progress through damage, features, attributes, equipment, tactical options and resources.

## Automatic Leveling

- Heroes start each run at level 1. Up to the standard cap of level 20, award one level to every party member after every second wave cleared (waves 2, 4, and so on), including fallen allies. Defeat and individual kills grant no levels.
- Starting HP equals the maximum class hit die plus the Constitution modifier. [Fighter](classes/FIGHTER.md) starts at 10 + 3 = 13, Wizard at 6 + 1 = 7, Ranger at 10 + 2 = 12, and Cleric at 8 + 2 = 10.
- Use fixed class HP gains plus the Constitution modifier, with a minimum gain of 1 max HP. Fighter uses 6, Wizard uses 4, [Ranger](classes/RANGER.md) uses 6, and [Cleric](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/cleric/) uses 5. Configure these values in `lib/hex/classes.ts`.
- Each level-up automatically adds 2 to the hero's primary attack score up to 20 (Fighter STR, Wizard INT, Ranger DEX, Cleric WIS). Once the primary is capped, subsequent level-ups raise CON by 2 up to 20. This adapts the [5e SRD ability score improvement](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard) to the short wave schedule.
- Recalculate attack, damage, and AC from the new modifiers. Use updated DEX for the next initiative roll. Apply the new CON modifier to the current level's HP gain and future gains only. Preserve current HP, MP and defeated status through leveling. Apply updated maxima before resting. Keep enemy scaling independent.
- Show automatic gains only on level-up victories and in the combat log. Carry levels into the next wave. Restart and Play Again start a fresh run.
- Keep leveling deterministic. No XP tracking, manual choices, or extra combat rolls are required.

## Encounter Completion and Resting

Finalize pending actions, outcomes, victory progression and expiring combat effects before requesting recovery. HP, MP and class resources persist until explicitly restored. Ending combat and starting the next encounter grant no healing or mana.

The temporary development scheduler requests exactly one [rest](REST_RULES.md#8-temporary-wave-based-rest-system) per successful wave, including the final victory. By default, odd waves request a short rest and even waves a long rest. Wait for resolution before starting another wave. Only the resting system applies rest recovery.

After recovery, if another wave remains, the party regroups for an intermission until the player chooses **Continue**. Each living injured hero may drink their own remaining potion for 0 AP using the same charge as in combat. During [preparation](MAGIC_RULES.md#preparation), living healers can cast active healing spells on themselves or other injured living party members. The group is together, so no movement, range or line-of-sight check applies outside combat. Pay the usual MP cost and use the normal healing roll and HP cap. Healing Word and Cure Wounds cost no charges. Intermission casts spend no AP, take no turn and never trigger another rest. Carry the resulting resources into the next wave. The [fallen ally rule](REST_RULES.md#4-health-recovery) applies before healing becomes available.

Between-wave equipment management remains free. Preserve the active weapon set unless changed. Resting never replaces consumed items. Each character still receives normal AP at turn start independently of rests.

Tier gains and spell rank unlocks grant no resources. Preserve [rest recovery](REST_RULES.md#3-resource-recovery-table) and alternating development rests. Short rests add 25% of maximum HP and 50% of maximum MP. Long rests fill both. Either restores Channel Divinity.

## Hexagonal Grid

- Use a horizontal, pointy-top hexagonal grid on the Babylon.js XZ plane.
- Use axial coordinates `(q, r)` for logical positioning.
- Each hex has six neighbor directions. Exclude neighbors outside the grid.
- Default hex radius is 1 world unit.
- Default test grid is 12x12.
- Grid dimensions and hex size must be configurable.
- Movement and attack ranges are measured in hexes.
- Use hex distance for all gameplay ranges.
- Use A* pathfinding.
- Characters cannot move through blocked or occupied hexes.
- Only one living character may occupy a hex.
- Logical grid coordinates are authoritative.
- World positions are derived from grid coordinates.

## Initiative and Turn Order

- Initiative = 1d20 + Dexterity modifier.
- Roll initiative at the beginning of combat.
- Characters act in descending initiative order.
- Maintain initiative order throughout combat.
- Each living character receives one turn per round.
- Skip defeated characters.
- Begin a new round after all eligible characters have acted.

## Action Economy

Each character receives 3 action points (AP) at the start of their turn unless
an explicit ability or condition modifies this amount. Apply the same action
validation, targeting and turn management rules to every action.

| Action                                                 | AP Cost    |
| ------------------------------------------------------ | ---------- |
| Move                                                   | 1          |
| Basic Melee Attack                                     | 1          |
| Basic Ranged Attack                                    | 1          |
| Unarmed Attack                                         | 1          |
| Damaging Cantrip                                       | 2          |
| Support Cantrip                                        | 1          |
| Utility Cantrip                                        | 1          |
| Quick Spell                                            | 1          |
| Variable-Action Spell                                  | 1–3        |
| Empowered Spell                                        | +1         |
| Divine Grace                                           | +1         |
| Power Attack                                           | 2          |
| Healing Word                                           | 1          |
| Cure Wounds                                            | 2          |
| Aimed Shot                                             | 2          |
| Take Cover                                             | 1          |
| Raise Shield                                           | 1          |
| Drink Potion                                           | 1          |
| Standard Spell                                         | 2          |
| Powerful Spell                                         | 3          |
| End Turn                                               | 0          |
| Switch Weapon Sets                                     | 1          |
| Draw Weapon from Configured Set                        | 1          |
| Switch from Melee to Ranged                            | 1          |
| Switch from Ranged to Melee                            | 1          |
| Switch from Sword and Shield to Two-Handed Weapon      | 1          |
| Drop Held Weapon                                       | 0          |
| Retrieve Dropped Weapon                                | 1          |
| Switch Weapon Sets Outside Combat                      | 0          |
| Configure Weapon Sets Outside Combat                   | 0          |
| Switch Weapon Sets Between Waves                       | 0          |
| Configure Weapon Sets Between Waves                    | 0          |
| Equip Unconfigured Weapon from Inventory During Combat | Prohibited |
| Change Armor During Combat                             | Prohibited |

- Characters may perform actions in any valid order.
- Characters may repeat actions when sufficient AP remains.
- Unused AP does not carry over.
- Automatically end the turn when AP reaches zero and the current action finishes.
- Players may voluntarily end their turn.
- Invalid or cancelled actions do not consume AP.
- Action costs must be configurable.
- All switch and configured draw rows are alternatives for a single [transition](#switch-resolution). Never sum their costs. Drop and retrieval are separate interactions.
- Raise Shield requires an active, usable shield. The Fighter and Cleric start with shields. It grants a temporary +2 AC until the start of the defender’s next turn or earlier loss of that shield. It cannot stack with itself and leaves attack penalties unchanged. This adapts the timing of [Raise a Shield](https://2e.aonprd.com/Actions.aspx?ID=2316) with a fixed configurable bonus. See [shield effects](#active-equipment-and-shields) for the separate passive bonus.
- Drink Potion costs 1 AP. Each new combatant starts with one charge. Heroes carry their remaining charge between waves. Only a [long rest](REST_RULES.md#healing-potion) refills it, up to one. Inventory is unchanged.
  Roll 2d4+2 for the [Healing Potion](classes/CLERIC.md#starting-equipment) on confirmation, capped at missing HP.
  Only injured living characters can drink. Enemies drink at or below 25% HP.
- Magic Missile is the first standard spell. Powerful spells are planned.

Use explicit ability costs where defined. All cantrips cost zero MP. Leveled spells retain their AP cost when upcast. Add the eligible modifier cost and enforce the remaining AP budget. Reactions follow [spell action rules](MAGIC_RULES.md#spell-action-economy).

## Weapon Sets

Each character has a primary set (1) and an optional secondary set (2). Exactly one is active. Each references owned items in main-hand and off-hand slots. Both hands may be empty. A single hand can hold a one-handed melee or ranged weapon or a focus. Pair a one-handed weapon with an empty slot, a shield, a second weapon or a compatible focus. Two-handed melee and ranged weapons reserve both hands and exclude shields and other off-hand items. Validate all traits and equipment requirements.

These illustrative sets neither define starting gear nor add classes.

| Class   | Weapon Set 1       | Weapon Set 2   |
| ------- | ------------------ | -------------- |
| Fighter | Longsword + Shield | Greatsword     |
| Ranger  | Longbow            | Dual Daggers   |
| Wizard  | Quarterstaff       | Empty          |
| Cleric  | Mace + Shield      | Light Crossbow |
| Paladin | Longsword + Shield | Greatsword     |
| Rogue   | Dual Daggers       | Shortbow       |

### Starting equipment

**Current implementation.** Each class assigns [equipment](apps/frontend/src/lib/hex/equipment.ts) by item ID. Use weapon dice and damage type for basic weapon attacks and compatible feats. Use STR for melee and DEX for bows. The Wizard attacks in melee with a quarterstaff and casts learned spells independently. A shield adds its bonus to the armor calculation independently of Raise Shield. Chain mail excludes DEX, scale mail caps the bonus at +2, and leather or unarmored defense uses full DEX. The Fighter, Ranger and Cleric have a greatsword, paired shortswords and light crossbow respectively as secondary sets. The Wizard has only the staff equipped. Switching changes the basic attack but preserves learned spells. Prepared weapons use the class proficiency bonus. No ammunition tracking or extra off-hand attacks.

### Combat and wave boundaries

- During combat, switch between configured sets, draw configured weapons, drop held weapons or retrieve eligible drops. Never rearrange sets, change armor, introduce unrelated inventory weapons or equip incompatible combinations.
- Outside combat and between fully resolved waves, configure sets, select either set, equip available inventory weapons and change armor freely. Finish changes before the next wave starts. Ownership, compatibility, explicit restrictions and proficiency rules always apply.
- Keep the selected set across actions, turns, rounds and waves until explicitly changed. A slot references an item. Changing sets never creates or duplicates that item or bypasses ownership.
- One switch includes stowing current weapons, removing the old off-hand item, drawing replacements, equipping the new off-hand item and refreshing statistics and actions. Repeat while affordable. A switch consumes no movement, makes no attack, provokes no reaction by default and preserves the attack counter, Take Cover, unrelated conditions and magical effects. Continue the turn while AP remains.

### Switch resolution

Resolve atomically. Reject or cancel before commitment without changing equipment, AP, effects, counters, turn or randomness. Never expose intermediate bonuses or accept overlapping actions.

1. Validate the active character.
2. Validate the current turn when in combat.
3. Validate that no other action is resolving.
4. Validate the requested weapon set.
5. Confirm the requested set is not already active.
6. Validate equipment ownership.
7. Validate main-hand and off-hand compatibility.
8. Validate character conditions and equipment restrictions.
9. Calculate the applicable AP cost.
10. Validate sufficient AP.
11. Commit the weapon switch.
12. Consume the appropriate AP.
13. Remove previous equipment-dependent bonuses.
14. Remove invalid equipment-dependent effects.
15. Activate the replacement weapon set.
16. Apply new equipment bonuses.
17. Recalculate derived statistics.
18. Update available abilities.
19. Refresh targeting and range previews.
20. Update character equipment presentation.
21. Update the combat log and HUD.
22. Advance the turn if no AP remains and the action is complete.

Apply turn validation and advancement only during combat. Check conditions that forbid equipment interactions before commitment.

### Battlefield weapons

Dropping and retrieving depend on future battlefield item support.

- **Drop (0 AP).** Clear the chosen weapon from the hand or hands it occupied, remove its bonuses immediately and place the same item on the current hex with its identity and ownership intact. Keep the active set. Never auto-equip a replacement or allow a free draw.
- **Retrieve (1 AP).** Validate an eligible dropped item in interaction range, ownership, available hands, slot compatibility and restrictions. Transfer that instance exactly once from the hex. This interaction cannot equip unrelated inventory gear.
- Neither interaction counts as an attack or resets the penalty. A configured slot cannot supply a dropped item until recovered.

### Active equipment and shields

Only usable items in the active set contribute hand equipment bonuses unless an item explicitly permits an inactive effect. Never stack bonuses from both sets. Equipped armor remains independent. Recalculate damage dice and type, attack and damage attributes, proficiency and attack bonus, range, reach, AC, shield benefits, traits, critical effects, magical effects, resistances, available abilities and spells, and animation mappings immediately on change.

An active usable shield adds its passive AC bonus once. Losing it immediately removes that bonus, ends Raise Shield and other effects requiring it, and disables dependent actions. Equipping it applies passive AC and enables eligible actions without raising it, replaying benefits, refunding actions or restoring expired effects.

For example, a Fighter in chain mail switches from longsword and shield (AC 18) to greatsword (AC 16) for 1 AP. Use greatsword damage and refresh legal abilities. Switching back restores only the passive +2 AC.

### Equipment requirements and spells

| Ability             | Equipment Requirement                             |
| ------------------- | ------------------------------------------------- |
| Basic Melee Attack  | Eligible melee weapon or available unarmed attack |
| Basic Ranged Attack | Eligible ranged weapon                            |
| Power Attack        | Eligible melee weapon                             |
| Aimed Shot          | Eligible ranged weapon                            |
| Raise Shield        | Active shield                                     |
| Shield Bash         | Active shield                                     |
| Twin Strike         | Eligible dual-wielded weapons                     |
| Weapon Enchantment  | Compatible active weapon                          |

These are prerequisites, never automatic grants. Check class, learned feats, spell knowledge, proficiency requirements and all other restrictions for direct and move-to actions. Cancel invalid uncommitted previews without charging for them. Refresh actions, legal targets, range indicators, damage previews and animation choices.

Follow [magic rules](MAGIC_RULES.md) and class exceptions. Preserve learned spells, MP and Channel Divinity charges. No character needs an equipped focus, staff, wand, holy symbol or free hand to cast spells. Apply active equipment bonuses separately. A Cleric can cast eligible divine spells while holding a mace and shield.

### Example turns

| Situation                      | Actions                                          | Total AP |
| ------------------------------ | ------------------------------------------------ | -------- |
| Ranger engaged in melee        | Switch to swords + Attack + Attack               | 3        |
| Fighter engaging distant enemy | Switch to bow + Aimed Shot                       | 3        |
| Fighter going offensive        | Switch to greatsword + Power Attack              | 3        |
| Fighter going defensive        | Switch to sword and shield + Move + Raise Shield | 3        |
| Cleric supporting allies       | Switch to crossbow + Healing Word + Attack       | 3        |
| Mixed attack                   | Bow Attack + Switch to sword + Melee Attack      | 3        |
| Defensive repositioning        | Switch to shield + Move + Take Cover             | 3        |
| Ranger retreating              | Switch to bow + Move + Attack                    | 3        |

Assume legal targets, resources, equipment and all listed abilities. The bow Fighter example requires a hypothetical Aimed Shot grant. The current Fighter lacks it. Healing Word still consumes its normal MP.

## Movement

- Default movement speed is 6 hexes per Move action.
- A Move action costs 1 AP regardless of distance traveled within the movement allowance.
- Movement may be repeated if AP remains.
- Tile clicks preview actions and AP costs. Confirming Move to attack bundles ordinary
  [moves](https://2e.aonprd.com/Actions.aspx?ID=2305) and one
  [attack](https://2e.aonprd.com/Actions.aspx?ID=2306) only when the entire sequence is affordable.
  Choose a reachable landing hex for precise positioning or an enemy for the shortest
  approach to a legal attack position. Check range, LOS and other requirements
  from the proposed destination. Offer a direct attack only when legal.
  Use this planner for all targeted abilities. One Move followed by Power Attack
  or Aimed Shot costs 3 AP. Self actions stay stationary.

- Validate the complete path before committing movement.
- Preview reachable tiles and movement paths.
- Rotate characters toward their movement direction.
- Animate movement smoothly between hex centers.

## Attack Rolls

Validate AP, target, occupancy, equipment, range and line of sight. Default melee reach is one hex. Use the active weapon definition for attack and damage attributes independently. Specific traits override defaults.

| Weapon Category | Primary Attribute     |
| --------------- | --------------------- |
| Standard Melee  | Strength              |
| Standard Ranged | Dexterity             |
| Finesse         | Strength or Dexterity |
| Thrown          | Weapon-specific       |
| Magical Weapon  | Weapon-specific       |

### Weapon proficiency

Allow non-proficient weapons unless explicitly restricted. Determine proficiency for the weapon actually used, including when dual wielding. Configure grants by class, category, individual weapon, feat or special ability. An ability may require proficiency. Proficiency grants neither extra damage nor free switching. Spell proficiency is independent.

- Proficient weapon roll = `1d20 + attack attribute modifier + proficiency bonus − multiple attack penalty + other applicable modifiers`.
- Non-proficient weapon roll = `1d20 + attack attribute modifier − multiple attack penalty + other applicable modifiers`. No additional penalty applies.
- Compare against effective AC. Subtract penalty magnitudes once. Other modifiers include ability accuracy and any applicable adjacency adjustment. STR and DEX in damage examples mean modifiers.

For STR 16 (+3), proficiency +2 and no other modifiers, a character proficient with longsword and mace attacks at +5 with either. The same character attacks at +3 with a non-proficient greatsword. All three use STR in this example.

### Ranged attacks in melee

An active hostile at logical hex distance 1 threatens the attacker even when another creature is targeted. Ignore allies, defeated creatures and enemies across a solid barrier preventing melee interaction. Check the logical grid after movement by either side, from the proposed firing hex in previews and again at resolution. Never use mesh distances or physics collisions. Multiple threats apply the penalty once. The attacker may still fire, move away or switch to melee.

| Situation                                        | Accuracy Modifier |
| ------------------------------------------------ | ----------------- |
| Normal Ranged Weapon Attack                      | 0                 |
| Ranged Weapon Attack While Adjacent to a Hostile | -2                |
| Ranged Spell Attack While Adjacent to a Hostile  | -2                |
| Melee Weapon Attack                              | 0                 |
| Melee Spell Attack                               | 0                 |
| Saving Throw Spell                               | 0                 |
| Automatic-Hit Spell                              | 0                 |
| Healing Spell                                    | 0                 |
| Defensive Spell                                  | 0                 |

For a ranged attack roll, expand the modifiers above once.

`1d20 + relevant attribute modifier + applicable proficiency + ability accuracy − multiple attack penalty − adjacent hostile penalty + remaining modifiers`

Subtract 2 if threatened, otherwise 0. Use casting attribute and spell proficiency for ranged spell attacks. This affects neither spell save DC nor MP or AP costs. Fire Bolt, Divine Bolt and Frost Bolt take the penalty. Shocking Grasp uses melee, Burning Hands uses saves and Magic Missile hits automatically. Healing, defensive and non-attack support spells are unaffected. Examples do not unlock planned spells.

| Situation                                     | Net Accuracy Modifier |
| --------------------------------------------- | --------------------- |
| Normal Ranged Attack                          | 0                     |
| Ranged Attack While Adjacent                  | -2                    |
| Aimed Shot                                    | +2                    |
| Aimed Shot While Adjacent                     | 0                     |
| Second Ranged Attack While Adjacent           | -7                    |
| Second Attack Using Aimed Shot While Adjacent | -5                    |

These adjustments exclude attribute, proficiency and unrelated modifiers. Aimed Shot’s +2 offsets the adjacent −2 independently of its partial cover exception. Heavy cover still applies and full cover blocks targeting.

### Weapon Feats

[Feat definitions](apps/frontend/src/lib/hex/feats.ts) specify compatible weapons, AP costs, accuracy, extra weapon dice, cover exceptions and attack counter increments. [Class assignments](apps/frontend/src/lib/hex/classes.ts) grant feat IDs independently of weapon choice. Direct attacks and movement combinations require both the grant and a compatible weapon. The Fighter starts with Power Attack and the Ranger starts with Aimed Shot. These grants persist through leveling.

### Power Attack

Only the Fighter can use Power Attack. Adapt [Vicious Swing](https://2e.aonprd.com/Feats.aspx?ID=4775). Require a melee
weapon, at least 2 AP and an unobstructed path to a valid hostile within reach.
Spend 2 AP for one roll at the current penalty, with no additional accuracy
penalty, cooldown, scaling of the extra die count or other resource cost.

- Use the [weapon roll](#weapon-proficiency) with the current penalty and applicable proficiency. The examples use STR. Substitute explicit weapon attribute overrides for attack and damage.
- Deal `basic weapon damage including mastery + one base weapon die`. Add one die
  of the base type, even for multi-die weapons. Add the modifier once (normally STR). Double the entire
  result, including the extra die, on critical success.
- Advance the attack counter by two even on a miss.

| Weapon     | Basic Attack | Power Attack |
| ---------- | ------------ | ------------ |
| Dagger     | 1d4 + STR    | 2d4 + STR    |
| Shortsword | 1d6 + STR    | 2d6 + STR    |
| Longsword  | 1d8 + STR    | 2d8 + STR    |
| Greataxe   | 1d12 + STR   | 2d12 + STR   |
| Greatsword | 2d6 + STR    | 3d6 + STR    |

### Aimed Shot

Adapt [Hunter’s Aim](https://2e.aonprd.com/Feats.aspx?ID=4867). Require a ranged
weapon, at least 2 AP and a valid hostile in weapon range with line of sight.
Spend 2 AP for one ranged roll. No cooldown, mark or hunted prey is required.

- Use the [ranged roll](#ranged-attacks-in-melee) with +2 ability accuracy, applicable proficiency and the current penalty. The longbow uses DEX.
- Ignore partial cover after Take Cover upgrades. Heavy cover still applies.
  Full cover prohibits the shot.
- Include eligible mastery once in normal weapon damage and double total damage on critical success.
- Advance the attack counter by one even on a miss.

## Multiple Attack Penalty

| Attack slot this turn | Penalty |
| --------------------- | ------- |
| First                 | 0       |
| Second                | -5      |
| Third and subsequent  | -10     |

Use resolution and explicit attack traits to determine the multiple attack penalty (MAP). Each eligible attack advances the counter by one unless specified otherwise.

| Action Type                       | Receives MAP | Increments Attack Counter |
| --------------------------------- | ------------ | ------------------------- |
| Basic Melee Attack                | Yes          | Yes                       |
| Basic Ranged Attack               | Yes          | Yes                       |
| Unarmed Attack                    | Yes          | Yes                       |
| Power Attack                      | Yes          | Yes, by 2                 |
| Aimed Shot                        | Yes          | Yes, by 1                 |
| Melee Spell Attack                | Yes          | Yes                       |
| Ranged Spell Attack               | Yes          | Yes                       |
| Attack-Roll Cantrip               | Yes          | Yes                       |
| Saving Throw Cantrip              | No           | No                        |
| Saving Throw Spell                | No           | No                        |
| Automatic-Hit Spell               | No           | No                        |
| Healing Spell                     | No           | No                        |
| Defensive Spell                   | No           | No                        |
| Support Spell Without Attack Roll | No           | No                        |
| Utility Spell Without Attack Roll | No           | No                        |
| Move                              | No           | No                        |
| Switch Weapon Sets                | No           | No                        |
| Take Cover                        | No           | No                        |
| Raise Shield                      | No           | No                        |

- Count eligible committed attacks including misses and critical failures. Use the current penalty before incrementing. AP spent never determines the increment.
- Changing targets and non-attack spells preserve the counter. Off-turn reactions normally neither incur nor advance MAP. Multi-roll spells must specify counting explicitly. Empowerment leaves the original behavior intact.
- The character shares one counter across weapons, sets and [applicable spell attacks](MAGIC_RULES.md#multiple-attack-penalties). Movement, switching, draws, drops and retrievals neither advance nor reset it. Preserve existing spell exceptions, including saves, automatic hits and healing.
- Reset the attack counter at the beginning of each character's turn.
- Apply the penalty exactly once. The table shows signed adjustments. When subtracting the penalty in the attack formula, use its magnitude (0, 5, or 10).

Use the counter before each roll. Basic attacks consume one slot. The examples
show signed adjustments in roll order, including ability accuracy and excluding
ordinary character bonuses. Assume no adjacent threat at each ranged shot. Movement and defensive actions make no attack roll.

| Action Sequence                            | AP  | Attack Penalties   |
| ------------------------------------------ | --- | ------------------ |
| Basic Attack + Basic Attack + Basic Attack | 3   | 0, -5, -10         |
| Basic Attack + Fire Bolt                   | 3   | 0, -5              |
| Fire Bolt + Basic Attack                   | 3   | 0, -5              |
| Basic Attack + Sacred Flame                | 3   | 0, None            |
| Sacred Flame + Basic Attack                | 3   | None, 0            |
| Move + Fire Bolt                           | 3   | None, 0            |
| Fire Bolt + Take Cover                     | 3   | 0, None            |
| Power Attack + Basic Attack                | 3   | 0, -10             |
| Basic Attack + Power Attack                | 3   | 0, -5              |
| Aimed Shot + Basic Attack                  | 3   | +2 accuracy, -5    |
| Basic Attack + Aimed Shot                  | 3   | 0, -3 net accuracy |
| Basic Attack + Chromatic Orb               | 3   | 0, -5              |
| Basic Attack + Burning Hands               | 3   | 0, None            |
| Empowered Fire Bolt                        | 3   | 0                  |
| Move + Acid Splash                         | 3   | None, None         |

Move then Power Attack uses the current MAP. Move then Aimed Shot or Aimed Shot then Take Cover includes +2 accuracy on the shot. These examples assume legal abilities and targets and exclude cover and other situational effects.

| Three-AP sequence                                    | Attack adjustments                             |
| ---------------------------------------------------- | ---------------------------------------------- |
| Longbow attack → Switch to longsword → Melee attack  | 0, -5                                          |
| Longsword attack → Switch to longbow → Ranged attack | 0, -5 if no longer threatened, otherwise 0, -7 |
| Switch to greatsword → Power Attack                  | 0, consumes two slots                          |
| Switch to longbow → Aimed Shot                       | +2 before adjacency and other modifiers        |

## Degrees of Success

Use the final attack total and effective AC to determine the initial degree of success.

- Critical Success — `Result >= AC + 10`
- Success — `Result >= AC and < AC + 10`
- Failure — `Result > AC - 10 and < AC`
- Critical Failure — `Result <= AC - 10`

Apply natural dice adjustments to the initial degree.

- Natural 20 improves the result by one degree.
- Natural 1 reduces the result by one degree.
- Clamp the result between Critical Failure and Critical Success.

## Weapon Mastery

| Character Level | Power Tier | Bonus Damage |
| --------------- | ---------- | ------------ |
| 1–4             | 1          | None         |
| 5–10            | 2          | +1d4         |
| 11–16           | 3          | +2d4         |
| 17–20           | 4          | +3d4         |

Full mastery adds `power tier − 1` d4s once on each successful eligible melee or ranged weapon attack. Require proficiency unless explicitly waived. Use the primary weapon damage type unless overridden. Never repeat the bonus on secondary components or apply it to spells, cantrips or healing. It grants no AP, extra attacks, accuracy, range, MAP reduction or switching cost changes.

| Class   | Mastery Progression                            |
| ------- | ---------------------------------------------- |
| Fighter | Full                                           |
| Ranger  | Full                                           |
| Rogue   | Full, subject to future Sneak Attack balancing |
| Paladin | Partial                                        |
| Cleric  | Limited                                        |
| Wizard  | None                                           |

Only full progression has numeric values. Partial and limited schedules remain open.

`Weapon damage = base weapon dice + relevant modifier + mastery + equipment bonuses + ability bonuses`

Minimum successful damage is 1. Double the total including mastery on critical success. Power Attack adds exactly one base weapon die to this formula. Aimed Shot uses ordinary eligible damage.

### Longsword and longbow

With full mastery and a fixed +3 STR for the longsword or +3 DEX for the longbow, both have the same successful damage.

| Character Level | Damage        | Average Damage |
| --------------- | ------------- | -------------- |
| 1–4             | 1d8 + 3       | 7.5            |
| 5–10            | 1d8 + 1d4 + 3 | 10             |
| 11–16           | 1d8 + 2d4 + 3 | 12.5           |
| 17–20           | 1d8 + 3d4 + 3 | 15             |

### Longsword Power Attack

| Character Level | Basic Attack  | Power Attack  |
| --------------- | ------------- | ------------- |
| 1–4             | 1d8 + 3       | 2d8 + 3       |
| 5–10            | 1d8 + 1d4 + 3 | 2d8 + 1d4 + 3 |
| 11–16           | 1d8 + 2d4 + 3 | 2d8 + 2d4 + 3 |
| 17–20           | 1d8 + 3d4 + 3 | 2d8 + 3d4 + 3 |

### Greatsword Power Attack

| Character Level | Basic Attack    | Power Attack    |
| --------------- | --------------- | --------------- |
| 1–4             | 2d6 + STR       | 3d6 + STR       |
| 5–10            | 2d6 + 1d4 + STR | 3d6 + 1d4 + STR |
| 11–16           | 2d6 + 2d4 + STR | 3d6 + 2d4 + STR |
| 17–20           | 2d6 + 3d4 + STR | 3d6 + 3d4 + STR |

## Combat Balance Reference

### Level 1 damage comparison

Assume +3 weapon modifiers and no magical bonuses. Compare successful hits or full save damage before criticals, resistance and situational effects. These averages do not predict equal effectiveness.

| Ability                 | AP  | MP  | Damage | Average |
| ----------------------- | --- | --- | ------ | ------- |
| Longsword Attack        | 1   | 0   | 1d8+3  | 7.5     |
| Longbow Attack          | 1   | 0   | 1d8+3  | 7.5     |
| Power Attack            | 2   | 0   | 2d8+3  | 12      |
| Aimed Shot              | 2   | 0   | 1d8+3  | 7.5     |
| Fire Bolt               | 2   | 0   | 2d6    | 7       |
| Empowered Fire Bolt     | 3   | 0   | 3d6    | 10.5    |
| Sacred Flame            | 2   | 0   | 2d4    | 5       |
| Divine Bolt             | 2   | 0   | 2d6    | 7       |
| Chromatic Orb           | 2   | 3   | 3d8    | 13.5    |
| Empowered Chromatic Orb | 3   | 3   | 4d8    | 18      |
| Arcane Blast            | 3   | 4   | 4d8    | 18      |
| Inflict Wounds          | 2   | 3   | 3d10   | 16.5    |

### Damage progression comparison

Keep the same +3 and full longsword mastery across tiers.

| Level | Longsword | Power Attack | Fire Bolt | Empowered Fire Bolt |
| ----- | --------- | ------------ | --------- | ------------------- |
| 1     | 7.5       | 12           | 7         | 10.5                |
| 5     | 10        | 14.5         | 10.5      | 14                  |
| 11    | 12.5      | 17           | 14        | 17.5                |
| 17    | 15        | 19.5         | 17.5      | 21                  |

Evaluate expected damage per AP and turn with hit and critical probabilities, saves, MAP, mana efficiency across both rest types, area coverage, positioning, range, defensive utility, secondary effects and survivability. Review Arcane Blast against Empowered Chromatic Orb (same base average at higher MP) and Poison Spray against Fire Bolt (same dice but different range, saves and MAP) before changing balance.

## Damage

Before mastery and bonuses, default melee weapon damage is `1d8 + STR modifier`. Default ranged weapon
damage is `base weapon damage dice + DEX modifier`. Keep weapon-specific damage
attributes, die types and base die counts configurable.

- Successful attacks deal normal damage.
- Critical successes deal double total damage.
- Failures and critical failures deal no damage.
- Minimum damage on a successful attack is 1.
- Weapon damage dice must be configurable.
- HP cannot fall below zero.
- Defeated characters are removed from active combat and release their occupied hex.

## Terrain and Obstacle Data

Keep logical terrain data separate from rendering. Model the following properties
or existing equivalents. Movement blocking and LOS blocking are independent.

- Movement and visibility use `isWalkable`, `blocksMovement` and `blocksLineOfSight`.
- Cover uses `coverType`, `providesTakeCover`, `allowsAdjacentFireOver`, `coverHeight`
  and `protectedEdges`. Support `isDestructible` for terrain changes.

| Object           | Blocks Movement | Blocks LOS | Cover   |
| ---------------- | --------------- | ---------- | ------- |
| Open ground      | No              | No         | None    |
| Low crate        | Yes             | No         | Partial |
| Low wall         | Yes             | No         | Partial |
| Living character | Yes             | No         | Partial |
| Large rock       | Yes             | No         | Heavy   |
| Solid wall       | Yes             | Yes        | Full    |
| Closed door      | Yes             | Yes        | Full    |
| Open door        | No              | No         | None    |

## Line of Sight (LOS)

Use only the authoritative logical grid. Babylon.js raycasts, mesh geometry,
animation poses and decoration cannot establish legality. Camera angle and frame
rate must never affect results.

1. Trace center to center in axial or cube coordinates. Use a documented
   supercover traversal including every intersected hex, both sides of a
   boundary and all cells touching a crossed corner. Keep geometry symmetric
   under reversal except for explicit directional gameplay rules.
2. Evaluate terrain, obstacles, directional barriers and living occupants.
   Exclude the source and target hexes from intervening character checks.
   Evaluate crossed edges when using edge-based cover.
3. Return full cover immediately for any solid obstruction blocking the line.
   Otherwise retain the strongest applicable cover, including its source
   and direction for Take Cover.

An attacker firing over adjacent qualifying low terrain ignores that object
only. This exception never removes intervening characters, full cover or
farther obstacles. Heavy terrain does not qualify automatically.

| Firing line from attacker A to target T | Result                                    |
| --------------------------------------- | ----------------------------------------- |
| `A - . - . - T`                         | None on open terrain                      |
| `A - . - C - T`                         | Partial from a low crate                  |
| `A - C - . - T`                         | None when firing over that adjacent crate |
| `A - . - F - T`                         | Partial from a living friendly character  |
| `A - . - H - T`                         | Heavy from a substantial obstacle         |
| `A - . - W - T`                         | Full from a solid wall, attack prohibited |

## Directional Cover

Recalculate cover for each attacker and target, including after movement or
terrain changes. Apply identical rules to both sides. Use the strongest
applicable source only. Full cover takes precedence over all modifiers.

| Cover Type | Basic Ranged Attack | Aimed Shot         |
| ---------- | ------------------- | ------------------ |
| None       | +0 AC               | +0 AC, +2 accuracy |
| Partial    | +2 AC               | +0 AC, +2 accuracy |
| Heavy      | +4 AC               | +4 AC, +2 accuracy |
| Take Cover | +4 AC               | +4 AC, +2 accuracy |
| Full       | Blocked             | Blocked            |

The Take Cover row applies only across the protected source. None, partial and
heavy permit direct targeting subject to normal validation. Clear firing lanes
give no bonus. Low walls, crates, barricades, low fences, explicitly designated
objects and intervening living characters of either side provide partial cover.
Defeated characters provide none. Large rocks, thick trunks, substantial
barricades and partially exposed building corners can give heavy cover.

Solid walls, closed doors, solid buildings, sight-blocking cliffs and explicit
LOS blockers give full cover. Reject direct targeting, including ranged shots
and melee through solid barriers, before rolling. No accuracy bonus or critical
success bypasses full cover.

`Effective AC = base AC + applicable cover bonus + other valid defensive modifiers`

Partial and heavy bonuses apply against ranged attacks. Adjacent melee ignores
both. Apply cover once to AC before determining success and critical success.
Never also penalize the roll or reduce damage after a hit.

### Take Cover

Adapt [Pathfinder cover](https://2e.aonprd.com/Rules.aspx?ID=459). Spend 1 AP
while adjacent to qualifying partial terrain cover. Open ground, another
character, heavy cover and full cover cannot qualify. Do not stack or repeat
while active. Track the qualifying terrain object or protected hex edge.

Upgrade that source from +2 to +4 AC only for incoming attacks crossing it.
Replace the original bonus. Resolve this upgrade before Aimed Shot ignores
partial cover. The enhanced source counts as heavy and can never grant full
cover. Exposed directions receive no benefit.

End protection on changing hexes (including forced movement), committing an
attack, starting the next turn, losing the qualifying terrain or being defeated.
Damage and weapon switches alone do not end it. Changing shields neither grants nor removes terrain cover. Evaluate direction normally after a switch. Committing an attack still ends protection. Include passive shield AC once in base AC, terrain once in effective AC and adjacency once on the attacker’s roll.

For example, a ranger can spend 2 AP on Aimed Shot and 1 AP on Take Cover.
A return shot through the protected terrain faces heavy cover. A shot from
an exposed direction receives no additional modifier.

## Attack Resolution Order

1. Validate the active character and turn.
2. Validate available action points.
3. Validate weapon and ability requirements.
4. Validate the target and hostility.
5. Validate attack range.
6. Calculate line of sight.
7. Reject attacks blocked by full cover.
8. Determine applicable cover.
9. Apply any relevant Take Cover upgrades.
10. Apply ability-specific cover exceptions.
11. Calculate effective target AC.
12. Calculate the current multiple attack penalty.
13. Apply the relevant attribute, applicable proficiency, ability accuracy, [adjacent hostile penalty](#ranged-attacks-in-melee) and other modifiers exactly once.
14. Commit the action and consume AP.
15. Remove the attacker's Take Cover state if applicable.
16. Roll the attack.
17. Resolve the four degrees of success.
18. Apply natural 20 or natural 1 adjustments.
19. Calculate and apply damage.
20. Update the attack counter according to the ability.
21. Resolve defeat and occupancy changes.
22. Update the combat log and presentation.
23. Check victory and defeat conditions.
24. Advance the turn when appropriate.

Invalid or cancelled actions must never consume AP, remove defensive states, increment attack counters, or roll combat dice.

## Combat Presentation

Use Babylon.js for 3D rendering and GLB character models.

Support the animation mappings `Idle`, `Walk`, `Attack1`, `Attack2`, `Hit`, and `Death`.

- Use Babylon.js `AnimationGroup` objects.
- Alternate between available attack animations.
- Rotate characters toward their attack target.
- Prevent overlapping actions and duplicate input.
- Gameplay calculations must remain independent of animation playback.
- Missing animations must never prevent combat from progressing.

Attach active equipment to appropriate Babylon.js GLB hand bones or attachment points. Show active shields, hide or stow inactive weapons and select matching idle, melee, ranged and two-handed animations. Draw and sheath clips are optional. Missing models or animations cannot block combat or switches. Playback duration never determines AP cost. Cosmetic meshes confer no bonuses and cannot determine range, damage or occupancy.

## Grid Highlighting

- White — Hovered hex.
- Yellow — Selected character.
- Blue — Keep all tiles reachable with 1 AP highlighted whenever the player can move, including during targeting, action previews and after cancellation. Path highlights take priority.
- Red — Valid attack targets.
- Display a movement path preview before confirmation.
- Right-click or Escape cancels the current selection.

## Combat Interface

The combat HUD should provide the following information and controls.

- Active character name.
- Current and maximum HP.
- Three AP indicators by default, reflecting explicit changes to the AP allowance.
- Available actions.
- Initiative order.
- End Turn button.
- Combat log.
- Dice roll breakdowns.
- Damage results.
- Victory and defeat notifications.

For ranged targeting, preview LOS and mark blocked lines. Show the applicable
cover category, directional indicators where practical, a partial shield for
partial cover, a full shield for heavy cover and a blocked symbol for full
cover. Identify modifiers ignored by Aimed Shot. Highlight eligible Take Cover
terrain and show active protection on characters.

Before committing any attack, show the following information.

- Target name, HP, base AC, cover category, cover bonus and effective AC.
- Attribute, applicable proficiency, ability modifiers, multiple attack penalty, adjacent hostile penalty and final modifier. A threatened second longbow attack with DEX +3 and proficiency +2 shows `+3 + 2 − 5 − 2 = −2`. Show cover separately in target AC.
- Hit probability including critical successes, separate critical hit probability,
  damage range and total AP cost.

Share calculation logic with resolution. Evaluate all 20 possible d20 faces
without consuming randomness, using the same four degrees and natural adjustments.

### Weapon switching controls

Display both sets with weapon icons, main hand and off hand. Highlight the active set. Show switch cost, current damage, attack bonus, range, AC, proficiency and available weapon abilities. Offer **X** by default, a clickable switch button and direct selection of either set. Disable invalid choices, explain why and block duplicate input during resolution.

Before confirmation, compare names, damage dice, attack bonus, range or reach, AC, shield bonus, proficiency, gained and lost abilities, cost and remaining AP without changing state. For example, a proficient STR 16 Fighter with 3 AP and no temporary effects sees the following preview.

| Switch for 1 AP      | Longsword and shield | Greatsword  |
| -------------------- | -------------------- | ----------- |
| Damage               | 1d8 + 3              | 2d6 + 3     |
| AC                   | 18                   | 16          |
| Passive shield bonus | +2                   | 0           |
| Attack bonus         | +5                   | +5          |
| Reach                | 1                    | 1           |
| Proficient           | Yes                  | Yes         |
| Raise Shield         | Available            | Unavailable |
| AP                   | 3                    | 2           |

## Damage Preview

Highlight legal targets and update the preview immediately as position, target, equipment or [spell rank](MAGIC_RULES.md#spell-rank-selection) changes. Show applicable base dice, tier, mastery, cantrip scaling, selected rank, upcast benefit, Empowered Spell or Divine Grace, attributes and equipment. Include MAP, adjacency, cover, final damage or healing expression, hit and critical probabilities, AP and MP costs and remaining balances.

Keep valid 1 AP actions accessible after a damaging cantrip. End automatically at zero AP after resolution. Prevent duplicate inputs and unnecessary switch or confirmation prompts. Use the same simulation for preview and resolution independently of Babylon.js animations.

## Monsters and Wave Formations

Both waves deploy two Imps and two Brutes. Each monster occupies its own tile and rolls initiative independently.

Define each monster once in [monsters.ts](apps/frontend/src/lib/hex/monsters.ts). Give it a name, model, base HP and six attributes. Specify natural armor, speed and maximum MP where needed. Apply Constitution to base HP before the existing second-wave multiplier. Natural armor adds to the normal AC calculation.

An optional class supplies equipment, a casting attribute, class resources, spells and feats. The monster keeps its own stats, model and enemy allegiance. Explicit spell or feat ID lists replace the corresponding class defaults. An empty list clears that grant. Classless monsters can also use registered spells and feats. Provide a casting attribute for any spellcaster. Respect weapon compatibility and normal action costs.

Edit [encounters.ts](apps/frontend/src/lib/hex/encounters.ts) to place monsters by registry ID, column and row. For example, a wave with two Imps and one Brute can use this formation.

```ts
formation(["imp", 8, 8], ["imp", 10, 4], ["brute", 10, 6]);
```

Use distinct walkable cells. Each occurrence rolls initiative and owns its tile, HP, MP, AP, charges, penalties, effects and animation state. Duplicate names receive numbers in placement order. Defeating one copy only releases its own tile. Only heroes gain victory levels and carry their selected equipment forward. Changing enemy counts or order must preserve hero identity.

## Enemy AI

Apply the same validation, action costs, movement, penalties, LOS and cover
rules to enemies. Never attack through full cover or grant hidden exceptions.
Monsters use available healing spells on allies at or below half HP, then consider legal feats and offensive spells in definition order before basic attacks. Emergency potion use retains priority.
Basic melee enemies approach the nearest reachable hostile and attack when
legal. Support decisions that weigh the following factors.

- Remaining AP, current attack penalty, LOS, target cover and expected damage.
- Power Attack versus repeated basic attacks and Aimed Shot versus basic shots.
- Movement to improve angles, avoid obstacles or flank protected targets.
- Take Cover when eligible with enough AP remaining.

Compare switching with movement using target distance, reach, ranged threats, melee positioning, shield benefits, cover, expected damage and AP left for useful follow-up actions. Require ownership, legal combinations and the same proficiency checks as players. No hidden bonuses, counter resets or free switches without an explicit ability. Avoid switching back and forth without progress.

End the turn when no useful legal action remains. Prevent infinite decision loops.

## Architecture and Development Rules

Keep these responsibilities separate.

| Component             | Responsibility                                              |
| --------------------- | ----------------------------------------------------------- |
| `HexGrid`             | Coordinate conversion, neighbors, and distances             |
| `HexTile`             | Tile coordinates, blocking, and occupancy                   |
| `Pathfinder`          | Reachable tiles and legal routes                            |
| `LineOfSightSystem`   | Logical hex and edge traversal, solid obstructions          |
| `CoverSystem`         | Directional sources, upgrades and applicable AC modifiers   |
| `ActionManager`       | Shared action planning, validation and AP commitments       |
| `AbilitySystem`       | Configurable costs, requirements, counters and exceptions   |
| `CombatManager`       | Authoritative combat state, action validation, and outcomes |
| `TurnManager`         | Initiative order, rounds, and turn resets                   |
| `Character`           | Attributes and derived statistics                           |
| `CombatCalculator`    | Dice, attack penalties, degrees of success, and damage      |
| `AnimationController` | Animation mapping and playback                              |
| `EnemyAI`             | Selection of legal enemy actions                            |
| `CombatUI`            | Input, HUD, and combat feedback                             |

Reuse existing equivalents. These responsibilities need no new classes where
existing systems already provide them. Share calculations across planning,
AI, previews and resolution. Keep terrain, pathfinding, simulation and visuals
separate. Prefer configurable definitions for Power Attack, Aimed Shot and
Take Cover. Centralize the action table costs, extra weapon die count, accuracy
bonus, attack counter increments and cover AC values specified above.

- Keep combat logic independent of Babylon.js rendering.
- Keep combat rules centralized and configurable.
- Avoid hardcoded character-specific behavior.
- Use a centralized dice rolling utility.
- Support seeded randomness for deterministic testing.
- Validate actions before modifying game state.
- Maintain a single authoritative combat state.
- Never use animation state as the source of truth for gameplay.
- Design combat logic so it can be moved to an authoritative server in the future.
- Do not introduce real-time combat mechanics, attack cooldowns, or stamina-based action systems unless explicitly requested.

### Equipment data and responsibilities

Extend the existing equipment registry and class loadouts. Reuse inventory ownership and equipment validation where available. Keep set selection and atomic action handling under combat management, proficiency and derived values on the character and shared calculator, and presentation in the animation controller and HUD. Avoid parallel inventories and duplicate calculation paths.

| Concept           | Data or equivalent                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Weapon definition | ID, name, category, type, damage dice and type, attack and damage attributes, range, reach, hands required, proficiency category, traits |
| Compatibility     | Melee, ranged, finesse, thrown, two-handed, off-hand allowed, bonuses, granted and required abilities                                    |
| Presentation      | Model key, attachment point, animation set                                                                                               |
| Weapon set        | ID, display name, main-hand and off-hand item instance IDs                                                                               |
| Character         | Configured sets, active set ID, derived equipment bonuses, proficiencies and switching modifiers                                         |

Keep item instances distinct from reusable definitions. Centralize the two-set limit, [action costs](#action-economy) including free preparation, adjacent accuracy modifier (−2) and default passive shield bonus (+2) in configurable rules. Derive flags and statistics from shared definitions where practical.

### Dependencies and documentation differences

- [Shared spell attacks](MAGIC_RULES.md#spell-attack-rolls) include the [ranged adjustment](#ranged-attacks-in-melee) once for eligible rolls. Keep spell attack bonuses and save DCs intact.
- Raise Shield requires a physical shield. The separate Shield spell neither grants nor requires Raise Shield.
- [Fighter](classes/FIGHTER.md) and [Ranger](classes/RANGER.md) sheets describe current loadouts and unenforced restrictions. Their listed bonuses assume proficient starting weapons and no situational penalties. The [Wizard](classes/WIZARD.md) specifies no further weapon proficiencies. Resolve missing grants explicitly before enforcement. Preserve class-specific abilities and spell access.
- Still open are owned item instance tracking, battlefield item persistence and retrieval range, how to redraw a missing weapon in the active set without self-switching, finesse attribute selection and off-hand attack rules. Dual wielding alone grants no extra attack. No switch may conjure a missing item.

## Configurable Progression Data

Reuse existing components. CharacterProgression supplies level, attributes and proficiency. PowerTierCalculator derives tier. WeaponMasterySystem checks class and proficiency. AttackPenaltyCalculator reads the shared counter. DamageCalculator composes dice and bonuses once for CombatCalculator and UI previews. See [spell systems](MAGIC_RULES.md#magic-system-architecture).

Centralize these defaults alongside the proficiency table above.

- Character power tier thresholds: [1, 5, 11, 17].
- Base damaging cantrip AP cost: 2.
- Support cantrip AP cost: 1.
- Utility cantrip AP cost: 1.
- Initial cantrip damage dice: 2.
- Additional cantrip dice per power tier: 1.
- Standard cantrip damage die: d6.
- Reduced cantrip damage die: d4.
- Full Weapon Mastery damage die: d4.
- Additional Weapon Mastery dice per power tier: 1.
- Multiple attack penalties: [0, -5, -10].
- Empowered Spell additional AP: 1.
- Divine Grace additional AP: 1.
- Maximum standard character level: 20.
- Maximum standard spell rank: 9.

## Future Expansion

Allow for the following additions without implementing them prematurely.

- Character classes
- Feats
- Inventory management and battlefield item support for [weapon sets](#weapon-sets)
- Further ranged abilities beyond the specified attacks
- Spellcasting
- Additional conditions beyond the [implemented combat effects](MAGIC_RULES.md#implemented-combat-effects)
- Reactions
- Attacks of opportunity
- Difficult terrain
- Elevation
- Additional area spells beyond [Burning Hands](MAGIC_RULES.md#burning-hands)
- Additional creature-specific [damage defenses](MAGIC_RULES.md#damage-types)
- Multiplayer combat

### Future weapon switching feats

Proposals only. No character receives these by default.

| Feat              | Effect                                                               |
| ----------------- | -------------------------------------------------------------------- |
| Quick Draw        | Switch weapon sets once per turn for 0 AP                            |
| Combat Ranger     | Ignore the adjacent hostile ranged weapon penalty                    |
| Weapon Master     | Gain proficiency with additional weapon categories                   |
| Versatile Fighter | Switch weapon sets and perform a basic attack for 1 AP once per turn |
| Mobile Ranger     | Switch weapon sets for free after a Move action once per turn        |

Specify class and level prerequisites, usage limits, reset timing, equipment restrictions, attack counter behavior and interactions with other switching modifiers before granting any feat. Do not automatically stack free switches or include an attack unless explicitly granted.

## Testing Requirements

When modifying combat-related code, cover the following cases.

- Hex coordinate conversion.
- Hex distance and neighboring tiles.
- Pathfinding around obstacles.
- Occupied tile restrictions.
- Action point consumption and reset.
- Initiative and round progression.
- Multiple attack penalties.
- All four degrees of success.
- Natural 1 and natural 20 adjustments.
- Damage calculation.
- Character death and tile release.
- Enemy turn completion.
- Victory and defeat conditions.
- One level per two victorious waves, class HP gains, carryover, and reset on replay.

Require the following regression coverage as the corresponding rules are implemented.

- **Power Attack** — AP cost, one extra die with single- and multi-die weapons,
  critical totals, existing penalties and two counter steps on hits and misses.
- **Aimed Shot** — AP cost, +2 accuracy, ignoring partial but retaining heavy
  cover, rejection through full cover, one counter step and penalty interactions.
- **Cover and LOS** — Clear lines, each cover category, strongest of several
  obstacles without stacking, friendly and hostile occupants, defeated units,
  adjacent fire-over exceptions, direction, boundary and corner ties, reversal,
  movement and terrain changes, solid barriers against melee and camera independence.
- **Take Cover** — Valid and invalid sources, AP cost, directional partial-to-heavy
  upgrade, stacking prevention, Aimed Shot, persistence through damage and expiry
  on voluntary or forced movement, attack, next turn, terrain loss or defeat.
- **Integration** — Preview and resolution agreement, hit and critical probabilities,
  invalid and cancelled actions preserving AP, defenses, counters and RNG state,
  identical AI rules and deterministic seeded results.

### Equipment regression coverage

| Area              | Required checks                                                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Switching         | Both directions, configured draws, one cost for multi-item transitions, repeats, final AP turn completion, persistence across turns, rounds and waves, free selection and configuration outside combat and between waves     |
| Atomic validation | Insufficient AP, active set, missing or unowned items, incompatible hands, two-handed weapons with shields, restricted conditions, combat inventory or armor edits, cancellation and overlapping input leave state unchanged |
| Equipment         | Damage dice and type, attributes, attack bonus, range, reach, available actions, shield AC application and removal, Raise Shield expiry, inactive magical effects, no stacked bonuses, preserved directional Take Cover      |
| Proficiency       | Different proficiencies across sets, explicit ability gates, proficient and non-proficient totals, unchanged damage and independent spell proficiency                                                                        |
| Counter           | Switch after first attack and Power Attack, alternate melee, ranged and spell attacks, preserve counter on misses and switches, verify Aimed Shot increments                                                                 |
| Adjacency         | Zero, one or multiple threats, non-target hostiles, allies, defeated units, solid barriers, movement into and out of adjacency, Aimed Shot, partial and heavy cover plus attack penalties, full cover rejection              |
| Spells            | Ranged accuracy only, unchanged melee, saves, automatic hits, healing and defense, retained spells, MP and charges, explicit gear requirements                                                                               |
| Battlefield items | Immediate bonus removal, same hex, identity and ownership, retrieval range, compatible slots and cost, no duplication, auto-draw or free switch exploits                                                                     |
| Presentation      | Active hands and icons, switch and AP previews, modifier breakdowns, ability availability, stale targets, preview agreement with resolution, duplicate inputs, missing meshes or clips                                       |
| AI                | Same costs and restrictions, productive follow-up actions, no switching loops                                                                                                                                                |

### Verify Character Progression

- Level 1 initial power tier.
- Level 4 to 5 transition.
- Level 10 to 11 transition.
- Level 16 to 17 transition.
- Level 20 progression cap.
- Independent proficiency and power tier progression.
- Correct character level versus class level calculations.

### Verify Weapon Mastery

- Correct full mastery damage at every tier.
- No mastery bonus before level 5.
- No mastery bonus for ineligible classes.
- Proficiency requirements.
- Weapon switching preserving mastery eligibility.
- Power Attack applying mastery once.
- Aimed Shot applying mastery once.
- Critical success doubling eligible mastery damage.
- No mastery damage applied to spells or cantrips.

### Verify Multiple Attack Penalties

- Weapon attack followed by attack-roll cantrip.
- Attack-roll cantrip followed by weapon attack.
- Weapon attack followed by saving throw cantrip.
- Saving throw cantrip followed by weapon attack.
- Weapon switching preserving the penalty.
- Power Attack incrementing the counter by two.
- Aimed Shot incrementing the counter by one.
- Empowered Spell preserving the original attack counter behavior.
- Healing and support spells not increasing the counter.
- Correct reset at the beginning of each turn.

### Verify Combat Integration

- All documented example turns fit within 3 AP.
- Damage previews match actual calculations.
- Healing previews match actual calculations.
- Critical success calculations include applicable damage bonuses.
- Saving throw outcomes apply correctly.
- Resource recovery remains consistent with REST_RULES.md.
- Combat calculations remain deterministic with seeded randomness.

## Change Management

Treat these combat rules as the project's established design decisions.

- Preserve these mechanics during refactoring.
- Do not silently change combat formulas or balancing rules.
- When the user explicitly changes a combat mechanic, update `COMBAT_RULES.md` alongside the implementation.
- Clearly distinguish implemented features from planned features.
- Do not assume that documenting a feature means it has already been implemented.
