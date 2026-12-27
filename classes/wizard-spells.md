# Wizard spells

## Wizard Spell Library

These tables define the Wizard spell library for cantrips and level 1 spells. Higher spell levels have progression rules but no entries here.

Access to the spell library does not automatically grant knowledge of every spell.

All distances are measured in hexes.

These are custom spell adaptations for this game.

### Cantrips (Level 0)

| Cantrip        | AP  | MP  | Range | Base Damage   | Resolution          | MAP | Effect                                       |
| -------------- | --- | --- | ----- | ------------- | ------------------- | --- | -------------------------------------------- |
| Fire Bolt      | 2   | 0   | 8     | 2d6 Fire      | Ranged Spell Attack | Yes | Direct fire damage                           |
| Frost Bolt     | 2   | 0   | 6     | 2d4 Cold      | Ranged Spell Attack | Yes | Reduce movement by 1 hex for one turn on hit |
| Arcane Bolt    | 2   | 0   | 8     | 2d4 Force     | Ranged Spell Attack | Yes | Ignore partial cover                         |
| Shocking Grasp | 2   | 0   | 1     | 2d6 Lightning | Melee Spell Attack  | Yes | Prevent reactions for one turn on hit        |
| Acid Splash    | 2   | 0   | 5     | 2d4 Acid      | DEX Save            | No  | Affect up to two adjacent hostile targets    |
| Poison Spray   | 2   | 0   | 2     | 2d6 Poison    | CON Save            | No  | Release poisonous gas at one target          |
| Wizard Hand    | 1   | 0   | 5     | None          | Utility             | No  | Interact with eligible distant objects       |
| Light          | 1   | 0   | Touch | None          | Utility             | No  | Illuminate a 4-hex radius                    |

#### Wizard Cantrip Progression

Use [automatic tier scaling](../MAGIC_RULES.md#hybrid-cantrip-system) and [shared MAP](../docs/rules/attacks.md#multiple-attack-penalty). Attack rolls advance the counter once even on a miss. Saves and non-attack effects preserve it. No focus or set change is required.

| Cantrip        | Levels 1–4 | Levels 5–10 | Levels 11–16 | Levels 17–20 |
| -------------- | ---------- | ----------- | ------------ | ------------ |
| Fire Bolt      | 2d6        | 3d6         | 4d6          | 5d6          |
| Frost Bolt     | 2d4        | 3d4         | 4d4          | 5d4          |
| Arcane Bolt    | 2d4        | 3d4         | 4d4          | 5d4          |
| Shocking Grasp | 2d6        | 3d6         | 4d6          | 5d6          |
| Acid Splash    | 2d4        | 3d4         | 4d4          | 5d4          |
| Poison Spray   | 2d6        | 3d6         | 4d6          | 5d6          |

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

[Chromatic Orb](../docs/rules/casting.md#chromatic-orb) adds one d8 per rank above 1, reaching 11d8 at rank 9. [Empowered Spell](../docs/rules/magic-ui.md#empowered-spell) adds one more d8 for 3 AP total at the same rank price. Other upcasts remain pending.

#### Chromatic Orb damage options

- Acid
- Cold
- Fire
- Lightning
- Poison
- Thunder

#### Magic Missile special rules

Assign one projectile per selection, including repeat selections of the same enemy. Use the projectile count in the spell definition. Undo removes the last assignment. Only Confirm commits the complete allocation, including any planned approach. Recheck resources, target identity, occupancy, range and sight before payment. Spend the spell cost once and apply the separately rolled damage together per enemy.

- Automatically hits valid targets.
- Cannot bypass full cover.
- Cannot critically hit.
- Does not increase the multiple attack penalty.
- Each projectile has its own damage roll.
- Empowerment must not increase every projectile independently.

### Level 1 Defensive Spells

| Spell           | AP       | MP  | Range | Effect                                                   |
| --------------- | -------- | --- | ----- | -------------------------------------------------------- |
| Wizard Armor    | 2        | 3   | Touch | Base AC becomes 13 + DEX modifier while unarmored        |
| Shield          | Reaction | 2   | Self  | Gain +4 AC until the beginning of the caster's next turn |
| False Life      | 2        | 2   | Self  | Gain 1d4+4 temporary HP                                  |
| Absorb Elements | Reaction | 2   | Self  | Halve incoming elemental damage                          |
| Arcane Ward     | 2        | 3   | 5     | Grant an ally 1d6+INT modifier temporary HP              |
| Protection      | 2        | 3   | 5     | Grant an ally +2 AC for 3 turns                          |

Wizard Armor replaces the normal unarmored base AC calculation. It does not grant an additional +13 AC.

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

## Default Starting Wizard Loadout

Use this selection when a new Wizard has not been assigned a custom starting spell selection.

### Starting Cantrips

- Fire Bolt
- Frost Bolt
- Shocking Grasp

### Starting Level 1 Spells

- Magic Missile
- Burning Hands
- Chromatic Orb
- Wizard Armor
- Grease
- Blink Step

The nine starting spells describe knowledge. Preparation limits active cantrips and leveled spells. See implementation status above for current availability.
