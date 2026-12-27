# Hex Tactics development

- Read the relevant class file before implementing or changing class mechanics. Consult all affected references for changes spanning multiple systems.
- Keep universal rules in the shared files and class abilities and spell libraries in their respective class files. Never grant another class's abilities implicitly. Divine Smite is reserved exclusively for the future Paladin.
- Keep playable class definitions in `apps/frontend/src/lib/hex/classes.ts`. Store class attributes, progression, attack profile, equipment, resources and loadout IDs together. Keep encounter placement and mutable combat state separate.
- Award party levels every second wave victory as specified in [automatic leveling](../COMBAT_RULES.md#automatic-leveling).
- Define reusable enemy templates in `apps/frontend/src/lib/hex/monsters.ts` and wave placements in `encounters.ts`. Follow [monster instance rules](rules/encounters.md#monsters-and-wave-formations). A class never determines team membership.
- Define reusable equipment in `apps/frontend/src/lib/hex/equipment.ts`. Assign item IDs by slot in `classes.ts`. Derive weapon and armor statistics from the loadout.
- Define reusable weapon feats in `apps/frontend/src/lib/hex/feats.ts`. Assign IDs through `featIds` in `classes.ts`. Weapon compatibility alone never grants a feat.
- Use [damage types and defenses](rules/effects.md#damage-types) for typed damage. Share area geometry between targeting and resolution as in [Burning Hands](rules/effects.md#burning-hands).
- Define reusable Hex Tactics spells in `apps/frontend/src/lib/hex/spells.ts`. Grant spell IDs through `spellIds` in `classes.ts`. Reuse the same definition and effect logic across classes.
- When adding a playable class, follow the existing class structure in a dedicated file under `classes/` and update the [class documentation index](../MAGIC_RULES.md#class-documentation-index).
- Preserve established formulas and balancing values. Update affected documentation alongside explicitly requested gameplay changes. Check implementation status before assuming a documented feature exists.

## Recovery and targeting

- Consult [REST_RULES.md](../REST_RULES.md) before changing health or mana recovery, class resource recharge, encounter or wave recovery, campsites, inns or exploration rests. Update it with any explicitly requested rest changes.
- Carry the resolved party HP and MP into the next wave. Apply [rest recovery](../REST_RULES.md#health-recovery) once after victory progression, including for fallen allies.
- Open [preparation](../MAGIC_RULES.md#preparation) before the first battle and between waves. Apply the separate cantrip and leveled spell limits. Keep weapon and spell selection free. Intermission healing and potions cost no AP and still consume MP or charges. Carry potion charges across waves and refill only on long rests. Use the [shared mana formula](../MAGIC_RULES.md#mana-progression) before rest recovery.
- Keep [temporary spell effects](rules/effects.md#implemented-combat-effects) in the combat simulation. Previews must never consume an effect or advance its duration.
- Use Raise Shield for the equipped shield action. Choose a casting hex and direction for cones, then confirm the complete movement and spell cost.
- Follow the [Magic Missile allocation rules](../classes/wizard-spells.md#magic-missile-special-rules). Preserve free targeting and explicit confirmation before moving or casting.
- Keep [intermission healing](../COMBAT_RULES.md#encounter-completion-and-resting) separate from rest resolution. Reuse combat spell rolls and mana costs without advancing turns or spending AP.
- Keep the temporary wave scheduler separate from permanent recovery rules. Preserve configurable settings and centralize formulas outside class files.
- Never refill all resources automatically after every encounter or silently add passive HP or MP regeneration.
