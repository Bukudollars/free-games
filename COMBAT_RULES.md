# Hex Tactics Combat Rules

This document is the authoritative design specification for Hex Tactics. Apply it to
the tactical simulation in `apps/frontend/src/lib/hex/` and its combat UI. Rune
Arena is a separate encounter with its own rules.

**Current implementation.** Hex Tactics supports Move, Basic Attack, Power Attack, Aimed Shot, Defend, Take Cover, Drink Potion, and End Turn.
The Ranger's Pistol Shot costs 1 AP and uses DEX. The Cleric's basic Attack uses STR and the equipped mace (1d6 + STR modifier bludgeoning).
The Mage uses [Fire Bolt and Magic Missile](MAGIC_RULES.md#mage-spell-library).
Fire Bolt costs 1 AP and 0 MP, uses INT for accuracy and deals 1d10 fire damage.
Magic Missile costs 2 AP and 3 MP for three automatic force hits. Both have range 8. The Cleric's [Divine Bolt](classes/CLERIC.md#cantrips-level-0) cantrip costs 1 AP and 0 MP, uses WIS for accuracy and deals 1d8 radiant damage at range 8. It alternates Suzie's embedded `SpellCast` and
`Blessing` animations without adding a status effect. [Healing Word](classes/CLERIC.md#level-1-healing-spells) costs 1 AP and 3 MP. Cure Wounds costs 2 AP and 3 MP at touch range. Other spells remain planned.
Each wave starts a new combat with a fresh initiative roll. A round is one pass
through the initiative order within that combat.

**Design status.** The custom rules below override tabletop equivalents. They
describe the required behavior even where the game still differs. The current
game uses Defend for Raise Shield and limits Aimed Shot to the Ranger's pistol.
The arena uses low crates for partial cover, rocks for heavy cover, solid walls
for full cover and grates for movement blocking without cover. Select an adjacent
crate or the active unit to Take Cover. Target previews use the same logical
sight lines and degree calculations as attacks. Multi-die base weapons and
advanced tactical AI comparisons remain future work.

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

Basic attacks favor flexibility and efficient use of AP. Power Attack concentrates
melee damage. Aimed Shot rewards precision against protected targets. Take Cover
protects a direction. Movement should improve attack angles and make positioning,
terrain and remaining AP meaningful choices. Do not add tabletop mechanics,
accuracy penalties, cooldowns, stamina costs or other resource requirements
without explicit user approval.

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

Resolve gameplay decisions in descending order of authority.

1. Explicit user instructions.
2. Established custom rules in `COMBAT_RULES.md`.
3. Existing intentional project-specific design decisions.
4. The designated external reference for the mechanic.
5. A proposed custom solution consistent with the design philosophy.

External references never automatically override established project rules. If the sources disagree, use the tactical and numerical responsibilities above. Avoid combining incompatible bonuses, progression systems, or calculations. For example, the automatic leveling rule below takes precedence over external XP and proficiency tables.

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

## Automatic Leveling

- Heroes start each run at level 1. Award one level to every party member on each wave victory, including the final victory and fallen allies. Defeat and individual kills grant no levels.
- Starting HP equals the maximum class hit die plus the Constitution modifier. [Fighter](classes/FIGHTER.md) starts at 10 + 3 = 13, Mage (Wizard) at 6 + 1 = 7, Ranger at 10 + 2 = 12, and Cleric at 8 + 2 = 10.
- Use fixed class HP gains plus the Constitution modifier, with a minimum gain of 1 max HP. Fighter uses 6, Mage uses Wizard (4), [Ranger](classes/RANGER.md) uses 6, and [Cleric](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/cleric/) uses 5. Configure these values in `lib/hex/classes.ts`.
- Each victory automatically adds 2 to the hero's primary attack score up to 20 (Fighter STR, Mage INT, Ranger DEX, Cleric WIS). Once the primary is capped, subsequent victories raise CON by 2 up to 20. This adapts the [5e SRD ability score improvement](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/wizard) to the short wave schedule.
- Recalculate attack, damage, and AC from the new modifiers. Use updated DEX for the next initiative roll. Apply the new CON modifier to the current level's HP gain and future gains only. Preserve current HP and defeated status until the next wave restores the party to its new maximum. Keep enemy scaling independent.
- Show automatic gains on victory and in the combat log. Carry levels into the next wave. Restart and Play Again start a fresh run.
- Keep leveling deterministic. No XP tracking, manual choices, or extra combat rolls are required.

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

| Action              | AP Cost |
| ------------------- | ------- |
| Move                | 1       |
| Basic Melee Attack  | 1       |
| Basic Ranged Attack | 1       |
| Power Attack        | 2       |
| Healing Word        | 1       |
| Cure Wounds         | 2       |
| Aimed Shot          | 2       |
| Take Cover          | 1       |
| Raise Shield        | 1       |
| Drink Potion        | 1       |
| Standard Spell      | 2       |
| Powerful Spell      | 3       |
| End Turn            | 0       |

- Characters may perform actions in any valid order.
- Characters may repeat actions when sufficient AP remains.
- Unused AP does not carry over.
- Automatically end the turn when AP reaches zero and the current action finishes.
- Players may voluntarily end their turn.
- Invalid or cancelled actions do not consume AP.
- Action costs must be configurable.
- Raise Shield (currently called Defend) gives +2 AC until the start of the defender’s next turn. It costs 1 AP,
  cannot stack, and leaves attack penalties unchanged. All classes can defend
  without equipment. This adapts the timing of [Raise a Shield](https://2e.aonprd.com/Actions.aspx?ID=2316)
  with a fixed configurable bonus.
- Drink Potion costs 1 AP. Every combatant starts each wave with one charge.
  Roll 2d4+2 for the [Healing Potion](classes/CLERIC.md#starting-equipment) on confirmation, capped at missing HP.
  Only injured living characters can drink. Enemies drink at or below 25% HP.
- Magic Missile is the first standard spell. Powerful spells are planned.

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

Resolve a default melee attack with `1d20 + STR modifier + proficiency bonus - multiple attack penalty`.

- Default ranged weapon attacks use `1d20 + DEX modifier + proficiency bonus - multiple attack penalty`.
- Compare the final result against effective AC. Use the current penalty magnitude
  in all subtraction formulas. STR and DEX in damage examples mean modifiers.
- Default melee attack range is 1 hex.
- Validate range, target, occupancy, and available AP before attacking.
- Attack attributes must be configurable to support future ranged, finesse, and magical weapons.

### Weapon Feats

[Feat definitions](apps/frontend/src/lib/hex/feats.ts) specify compatible weapons, AP costs, accuracy, extra weapon dice, cover exceptions and attack counter increments. [Class assignments](apps/frontend/src/lib/hex/classes.ts) grant feat IDs independently of weapon choice. Direct attacks and movement combinations require both the grant and a compatible weapon. The Fighter starts with Power Attack and the Ranger starts with Aimed Shot. These grants persist through leveling.

### Power Attack

Only the Fighter can use Power Attack. Adapt [Vicious Swing](https://2e.aonprd.com/Feats.aspx?ID=4775). Require a melee
weapon, at least 2 AP and an unobstructed path to a valid hostile within reach.
Spend 2 AP for one roll at the current penalty, with no additional accuracy
penalty, cooldown, level scaling or other resource cost.

- Roll `1d20 + STR modifier + proficiency bonus - current multiple attack penalty`.
- Deal `base weapon damage dice + one weapon die + STR modifier`. Add one die
  of the base type, even for multi-die weapons. Add STR once. Double the entire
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

- Roll `1d20 + DEX modifier + proficiency bonus + 2 - current multiple attack penalty`.
- Ignore partial cover after Take Cover upgrades. Heavy cover still applies.
  Full cover prohibits the shot.
- Use normal weapon damage and double total damage on critical success.
- Advance the attack counter by one even on a miss.

## Multiple Attack Penalty

| Attack slot this turn | Penalty |
| --------------------- | ------- |
| First                 | 0       |
| Second                | -5      |
| Third and subsequent  | -10     |

- Count all committed attacks, including misses.
- Movement does not reset the penalty.
- Reset the attack counter at the beginning of each character's turn.
- Apply the penalty exactly once. The table shows signed adjustments. When subtracting the penalty in the attack formula, use its magnitude (0, 5, or 10).

Use the counter before each roll. Basic attacks consume one slot. The examples
show signed adjustments in roll order, including ability accuracy and excluding
ordinary character bonuses. Movement and defensive actions make no attack roll.

| Turn sequence               | Attack adjustments |
| --------------------------- | ------------------ |
| Power Attack → Basic Attack | 0, -10             |
| Basic Attack → Power Attack | 0, -5              |
| Move → Power Attack         | 0                  |
| Aimed Shot → Basic Attack   | +2, -5             |
| Basic Attack → Aimed Shot   | 0, -3              |
| Move → Aimed Shot           | +2                 |
| Aimed Shot → Take Cover     | +2                 |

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

## Damage

Default melee weapon damage is `1d8 + STR modifier`. Default ranged weapon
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
Damage alone does not end it.

For example, an archer can spend 2 AP on Aimed Shot and 1 AP on Take Cover.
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
13. Apply attack bonuses and modifiers.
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
- Attack bonus, ability modifiers, multiple attack penalty and final modifier.
- Hit probability including critical successes, separate critical hit probability,
  damage range and total AP cost.

Share calculation logic with resolution. Evaluate all 20 possible d20 faces
without consuming randomness, using the same four degrees and natural adjustments.

## Enemy AI

Apply the same validation, action costs, movement, penalties, LOS and cover
rules to enemies. Never attack through full cover or grant hidden exceptions.
Basic melee enemies approach the nearest reachable hostile and attack when
legal. Support decisions that weigh the following factors.

- Remaining AP, current attack penalty, LOS, target cover and expected damage.
- Power Attack versus repeated basic attacks and Aimed Shot versus basic shots.
- Movement to improve angles, avoid obstacles or flank protected targets.
- Take Cover when eligible with enough AP remaining.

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

## Future Expansion

Allow for the following additions without implementing them prematurely.

- Character classes
- Feats
- Equipment
- Further ranged abilities beyond the specified attacks
- Spellcasting
- Status effects
- Reactions
- Attacks of opportunity
- Difficult terrain
- Elevation
- Area-of-effect abilities
- Damage types and resistances
- Multiplayer combat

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
- One level per victorious wave, class HP gains, carryover, and reset on replay.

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

## Change Management

Treat these combat rules as the project's established design decisions.

- Preserve these mechanics during refactoring.
- Do not silently change combat formulas or balancing rules.
- When the user explicitly changes a combat mechanic, update `COMBAT_RULES.md` alongside the implementation.
- Clearly distinguish implemented features from planned features.
- Do not assume that documenting a feature means it has already been implemented.
