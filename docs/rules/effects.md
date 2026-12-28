# Targeting and spell effects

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

Follow [Directional Cover](cover.md#directional-cover) and [Line of Sight](cover.md#line-of-sight-los). Resolve Take Cover upgrades before partial-cover exceptions.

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

Roll 3d6 fire once. Each affected creature rolls its own basic DEX save against the caster’s spell DC. Apply the target’s [saving throw proficiency](casting.md#spell-saving-throws) and eligible magical bonuses. Apply the four outcomes above. This cast neither uses nor changes the multiple attack penalty.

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

See [Unresolved Mechanics](magic-plans.md#unresolved-mechanics) before implementing incomplete entries.

## Spell Resolution Order

Apply the [combat resolution rules](cover.md#attack-resolution-order) within this sequence. Validate before committing. For a spell attack, end the attacker’s Take Cover protection on commitment and apply the current penalty before rolling.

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
23. Hand completed encounters to the [encounter transition](../../COMBAT_RULES.md#encounter-completion-and-resting).
24. Continue the appropriate turn or wave transition.

Invalid casts must never consume resources, change combat state, or roll dice.

## Starting spell interactions

- The fixed playable grants are in the [Wizard](../../classes/WIZARD.md) and [Cleric](../../classes/CLERIC.md) sheets. Preparation is enabled. Upcasting and class modifiers remain pending.
- Select a spell before choosing a target. Chromatic Orb requires an element. Blink Step chooses an open visible destination directly. Bless previews a primary ally and up to two additional eligible allies from the casting position.
- The implementation counts the stated one or three turns on the recipient's turn counter. Resistance and Guiding Bolt use the next relevant roll. Shocking Grasp blocks [reactions](../../COMBAT_RULES.md#reactions) without spending them.
- Support currently targets other living allies. Duplicate active conditions and the overlapping Bless and Resistance save bonuses are unavailable pending stacking decisions. These implementation limits do not establish stacking or concentration rules.
- Wizard Armor awaits a duration and removal rules. Grease awaits duration, save triggers and outcomes, friendly fire and prone recovery. Neither spell is granted yet.
