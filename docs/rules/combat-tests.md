# Combat verification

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
