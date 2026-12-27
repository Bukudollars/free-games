# Combat architecture and plans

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

Keep item instances distinct from reusable definitions. Centralize the two-set limit, [action costs](../../COMBAT_RULES.md#action-economy) including free preparation, adjacent accuracy modifier (−2) and default passive shield bonus (+2) in configurable rules. Derive flags and statistics from shared definitions where practical.

### Dependencies and documentation differences

- [Shared spell attacks](casting.md#spell-attack-rolls) include the [ranged adjustment](attacks.md#ranged-attacks-in-melee) once for eligible rolls. Keep spell attack bonuses and save DCs intact.
- Raise Shield requires a physical shield. The separate Shield spell neither grants nor requires Raise Shield.
- [Fighter](../../classes/FIGHTER.md) and [Ranger](../../classes/RANGER.md) sheets describe current loadouts and unenforced restrictions. Their listed bonuses assume proficient starting weapons and no situational penalties. The [Wizard](../../classes/WIZARD.md) specifies no further weapon proficiencies. Resolve missing grants explicitly before enforcement. Preserve class-specific abilities and spell access.
- Still open are owned item instance tracking, battlefield item persistence and retrieval range, how to redraw a missing weapon in the active set without self-switching, finesse attribute selection and off-hand attack rules. Dual wielding alone grants no extra attack. No switch may conjure a missing item.

## Configurable Progression Data

Reuse existing components. CharacterProgression supplies level, attributes and proficiency. PowerTierCalculator derives tier. WeaponMasterySystem checks class and proficiency. AttackPenaltyCalculator reads the shared counter. DamageCalculator composes dice and bonuses once for CombatCalculator and UI previews. See [spell systems](magic-design.md#magic-system-architecture).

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
- Inventory management and battlefield item support for [weapon sets](weapons.md#weapon-sets)
- Further ranged abilities beyond the specified attacks
- Spellcasting
- Additional conditions beyond the [implemented combat effects](effects.md#implemented-combat-effects)
- Reactions
- Attacks of opportunity
- Difficult terrain
- Elevation
- Additional area spells beyond [Burning Hands](effects.md#burning-hands)
- Additional creature-specific [damage defenses](effects.md#damage-types)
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
