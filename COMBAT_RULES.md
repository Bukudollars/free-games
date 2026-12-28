# Hex Tactics combat

[Weapons](docs/rules/weapons.md) · [Attacks](docs/rules/attacks.md) · [Cover](docs/rules/cover.md) · [Combat UI](docs/rules/combat-ui.md) · [Encounters](docs/rules/encounters.md) · [Enemy AI](docs/rules/enemy-ai.md) · [Combat design](docs/rules/combat-design.md) · [Combat tests](docs/rules/combat-tests.md)

This document is the authoritative design specification for Hex Tactics. Apply it to
the tactical simulation in `apps/frontend/src/lib/hex/` and its combat UI.

**Current implementation.** Hex Tactics supports Move, Basic Attack, Power Attack, Aimed Shot, Second Wind, Raise Shield, Take Cover, Drink Potion, and End Turn.
The Ranger's Longbow Shot costs 1 AP and uses DEX. The Cleric's basic Attack uses STR and the equipped mace (1d6 + STR modifier bludgeoning).
See the playable [Wizard](classes/WIZARD.md) and [Cleric](classes/CLERIC.md) loadouts.
The playable bolts scale by power tier. Proficiency follows the bounded accuracy table. Weapon Mastery and upcasting remain design targets.

Fire Bolt (INT, fire) and [Divine Bolt](classes/cleric-spells.md#cantrips-level-0) (WIS, radiant) each require 2 AP and 0 MP for a ranged spell attack at range 8, starting at 2d6. Magic Missile costs 2 AP and 3 MP for three automatic force hits at range 8.

Divine Bolt uses the shared CC0 casting animation without adding a status effect. [Healing Word](classes/cleric-spells.md#level-1-healing-spells) costs 1 AP and 3 MP. Cure Wounds costs 2 AP and 3 MP at touch range. See [starting spell interactions](docs/rules/effects.md#starting-spell-interactions) for support and attack effects.
Each wave starts a new combat with a fresh initiative roll. A round is one pass
through the initiative order within that combat.

**Design status.** The custom rules below override tabletop equivalents. They
describe the required behavior even where the game still differs. The current
game offers Raise Shield only with shield proficiency and an equipped shield and limits Aimed Shot to the Ranger's longbow.
Use **Switch** or **X** to compare two prepared sets and confirm a change for 1 AP. Before wave 1 and between waves, **Weapon sets** allows free selection for each hero. Restart restores primary sets. Enemies currently have no spare weapons. The [adjacent ranged penalty](docs/rules/attacks.md#ranged-attacks-in-melee) applies to ranged weapons and spell attack rolls. [Armor and shields](docs/rules/weapons.md#active-equipment-and-shields) require class proficiency to equip. Inventory editing and battlefield items are approved
design, pending implementation. The Fighter has [reactions](#reactions). Feat selection is unavailable.
The arena uses low crates for partial cover, rocks for heavy cover, solid walls
for full cover and grates for movement blocking without cover. Select an adjacent
crate or the active unit to Take Cover. Target previews use the same logical
sight lines and degree calculations as attacks. The [enemy AI](docs/rules/enemy-ai.md) selects tactics by Intelligence.

## Design Philosophy

The game uses a custom turn-based tactical RPG combat system inspired by D&D 5e and Pathfinder 2e.

- D&D 5e-style bounded accuracy and attribute modifiers.
- Pathfinder 2e-style three-action economy.
- Pathfinder 2e-style degrees of success.
- Pathfinder 2e-style multiple attack penalties.
- Tactical positioning using a hexagonal grid.
- Gradual numerical progression.
- Character customization through [feats](FEATS.md) and class abilities.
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

Follow the [project rules hierarchy](AGENTS.md#rules-precedence). Class abilities and feats may explicitly override standard combat rules within their stated scope.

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

Starting proficiency bonus is +2. The character sheet shows the next [proficiency increase](#bounded-accuracy).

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

## Weapon Mastery

Both the [Fighter](classes/FIGHTER.md#baseline-abilities) and [Ranger](classes/RANGER.md#class-statistics) receive [full Weapon Mastery progression](docs/rules/attacks.md#weapon-mastery).

## Automatic Leveling

- Heroes start each run at level 1. Up to the standard cap of level 20, award one level to every party member after every second wave cleared (waves 2, 4, and so on), including fallen allies. Defeat and individual kills grant no levels.
- Starting HP equals the maximum class hit die plus the Constitution modifier. [Fighter](classes/FIGHTER.md) starts at 10 + 3 = 13, Wizard at 6 + 1 = 7, Ranger at 10 + 2 = 12, and Cleric at 8 + 2 = 10.
- Use fixed class HP gains plus the Constitution modifier, with a minimum gain of 1 max HP. Fighter uses 6, Wizard uses 4, [Ranger](classes/RANGER.md) uses 6, and [Cleric](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/cleric/) uses 5. Configure these values in `lib/hex/classes.ts`.
- Each level-up automatically adds 2 to the hero's primary attack score up to 20 (Fighter STR, Wizard INT, Ranger DEX, Cleric WIS). Once the primary is capped, subsequent level-ups raise CON by 2 up to 20. This adapts the [5e SRD ability score improvement](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard) to the short wave schedule.
- Recalculate attack, damage, and AC from the new modifiers. Use updated DEX for the next initiative roll. Apply the new CON modifier to the current level's HP gain and future gains only. Preserve current HP, MP and defeated status through leveling. Apply updated maxima before resting. Keep enemy scaling independent.
- Show automatic gains on level-up victories and in the combat log. Include the previous and new proficiency bonuses only when the bonus increases. Carry levels into the next wave. Restart and Play Again start a fresh run.
- Stat gains are deterministic and require no XP tracking or extra rolls. Resolve [Fighter feat choices](classes/FIGHTER.md#feat-progression) separately.

## Encounter Completion and Resting

Finalize pending actions, outcomes, victory progression and expiring combat effects before requesting recovery. HP, MP and class resources persist until explicitly restored. Ending combat and starting the next encounter grant no healing or mana.

The temporary development scheduler requests exactly one [rest](REST_RULES.md#temporary-wave-based-rest-system) per successful wave, including the final victory. By default, odd waves request a short rest and even waves a long rest. Wait for resolution before starting another wave. Only the resting system applies rest recovery.

After recovery, if another wave remains, the party regroups for an intermission until the player chooses **Continue**. Each living injured hero may drink their own remaining potion for 0 AP using the same charge as in combat. During [preparation](MAGIC_RULES.md#preparation), living healers can cast active healing spells on themselves or other injured living party members. The group is together, so no movement, range or line-of-sight check applies outside combat. Pay the usual MP cost and use the normal healing roll and HP cap. Healing Word and Cure Wounds cost no charges. Intermission casts spend no AP, take no turn and never trigger another rest. Carry the resulting resources into the next wave. The [fallen ally rule](REST_RULES.md#health-recovery) applies before healing becomes available.

Between-wave equipment management remains free. Preserve the active weapon set unless changed. Resting never replaces consumed items. Each character still receives normal AP at turn start independently of rests.

Tier gains and spell rank unlocks grant no resources. Preserve [rest recovery](REST_RULES.md#resource-recovery-table) and alternating development rests. Short rests add 25% of maximum HP and 50% of maximum MP. Long rests fill both. Either restores Channel Divinity.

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

## Reactions

Each character starts with one reaction, refreshed at the beginning of their turn and by [rest](REST_RULES.md#resource-recovery-table). All reactions share this pool, including [class abilities](classes/FIGHTER.md#baseline-abilities), [feats](FEATS.md) and [reaction spells](docs/rules/casting.md#spell-action-economy).

Pause for each eligible player reaction. **Use** spends the reaction even on a miss, without spending AP. **Pass** or Escape saves it for another trigger. Enemies use eligible reactions automatically. Defeated units and units under [Shocking Grasp](docs/rules/effects.md#implemented-combat-effects) cannot react. Check reaction status in Party details.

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
| [Power Attack](docs/rules/attacks.md#power-attack)     | 2          |
| Healing Word                                           | 1          |
| Cure Wounds                                            | 2          |
| [Aimed Shot](docs/rules/attacks.md#aimed-shot)         | 2          |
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
- All switch and configured draw rows are alternatives for a single [transition](docs/rules/weapons.md#switch-resolution). Never sum their costs. Drop and retrieval are separate interactions.
- Raise Shield requires [class shield proficiency](docs/rules/weapons.md#active-equipment-and-shields) and an active, usable shield. The Fighter and Cleric start with both. It grants a temporary +2 AC until the start of the defender’s next turn or earlier loss of that shield. It cannot stack with itself and leaves attack penalties unchanged. This adapts the timing of [Raise a Shield](https://2e.aonprd.com/Actions.aspx?ID=2316) with a fixed configurable bonus. See [shield effects](docs/rules/weapons.md#active-equipment-and-shields) for the separate passive bonus.
- Drink Potion costs 1 AP. Each new combatant starts with one charge. Heroes carry their remaining charge between waves. Only a [long rest](REST_RULES.md#healing-potion) refills it, up to one. Inventory is unchanged.
  Roll 2d4+2 for the [Healing Potion](classes/CLERIC.md#starting-equipment) on confirmation, capped at missing HP.
  Only injured living characters can drink. Enemies drink at or below 25% HP.
- Magic Missile is the first standard spell. Powerful spells are planned.

Use explicit costs for [shared feats](FEATS.md#initial-feats), [Fighter abilities](classes/FIGHTER.md#baseline-abilities) and [Ranger abilities](classes/RANGER.md#hunt-prey). All cantrips cost zero MP. Leveled spells retain their AP cost when upcast. Add the eligible modifier cost and enforce the remaining AP budget.
