# Cleric spells

## Cleric Spell Library

The following spells comprise the Cleric's available starting spell library.

Access to the library does not automatically grant knowledge of every spell.

The Cleric selects three starting cantrips and six starting level 1 spells.

All distances are measured in hexes.

### Cantrips (Level 0)

| Cantrip         | AP  | MP  | Range | Base Damage  | Resolution          | MAP | Effect                                     |
| --------------- | --- | --- | ----- | ------------ | ------------------- | --- | ------------------------------------------ |
| Sacred Flame    | 2   | 0   | 6     | 2d4 Radiant  | DEX Save            | No  | Radiant damage                             |
| Divine Bolt     | 2   | 0   | 8     | 2d6 Radiant  | Ranged Spell Attack | Yes | Radiant damage                             |
| Toll the Dead   | 2   | 0   | 6     | 2d4 Necrotic | WIS Save            | No  | Use d6s if current HP is below maximum     |
| Guidance        | 1   | 0   | 4     | None         | Support             | No  | Grant +1d4 to an ally's next ability check |
| Resistance      | 1   | 0   | 4     | None         | Support             | No  | Grant +1d4 to an ally's next saving throw  |
| Spare the Dying | 1   | 0   | Touch | None         | Support             | No  | Stabilize a dying ally                     |
| Light           | 1   | 0   | Touch | None         | Utility             | No  | Illuminate a 4-hex radius                  |
| Thaumaturgy     | 1   | 0   | 5     | None         | Utility             | No  | Minor divine environmental effects         |

#### Cleric Cantrip Progression

Use [automatic tier scaling](../MAGIC_RULES.md#hybrid-cantrip-system) and [shared MAP](../docs/rules/attacks.md#multiple-attack-penalty). Attack rolls advance the counter once even on a miss. Saves and non-attack effects preserve it. No focus or set change is required.

| Cantrip                       | Levels 1–4 | Levels 5–10 | Levels 11–16 | Levels 17–20 |
| ----------------------------- | ---------- | ----------- | ------------ | ------------ |
| Sacred Flame                  | 2d4        | 3d4         | 4d4          | 5d4          |
| Divine Bolt                   | 2d6        | 3d6         | 4d6          | 5d6          |
| Toll the Dead                 | 2d4        | 3d4         | 4d4          | 5d4          |
| Toll the Dead, injured target | 2d6        | 3d6         | 4d6          | 5d6          |

An injured target is a character whose current HP is below maximum HP.

Clerics do not receive unlimited healing cantrips.

Spare the Dying requires a dying or stabilization system. Combat currently removes defeated characters immediately. The cantrip cannot resurrect them.

### Level 1 Healing Spells

| Spell         | AP  | MP  | Range | Effect                                                      |
| ------------- | --- | --- | ----- | ----------------------------------------------------------- |
| Cure Wounds   | 2   | 3   | Touch | Restore 1d8 + WIS modifier HP                               |
| Healing Word  | 1   | 3   | 6     | Restore 1d4 + WIS modifier HP                               |
| Healing Burst | 3   | 5   | Self  | Restore 1d6 + WIS modifier HP to allies within 2 hexes      |
| Regeneration  | 2   | 3   | 4     | Restore 1d4 HP at the beginning of each of the next 3 turns |
| Purify        | 2   | 2   | Touch | Remove one poison or disease effect                         |

Cure Wounds costs 2 AP and 3 MP. It restores 1d8 + WIS modifier HP to the caster or an adjacent injured living ally. A Move followed by Cure Wounds costs 3 AP. A blocked line of sight prevents a direct cast. Both healing spells use the shared CC0 casting animation and preserve the attack counter.

Healing Word targets the Cleric or one injured living ally within six hexes and line of sight. The caster may move into range when the combined AP cost is affordable. Roll once on confirmation and spend 1 AP and 3 MP. Healing preserves Take Cover and the attack counter. The caster uses the shared CC0 casting animation.

#### Healing Rules

- Healing cannot exceed maximum HP.
- Excess healing is lost unless an ability explicitly converts it to temporary HP.
- Healing does not increase the multiple attack penalty.
- Direct healing does not require an attack roll.
- Healing does not automatically critically succeed.
- Healing does not resurrect defeated characters unless explicitly specified.
- Healing spells require valid targets and applicable line of sight.

### Level 1 Offensive Spells

| Spell          | AP  | MP  | Range | Resolution         | Effect                                                                                    |
| -------------- | --- | --- | ----- | ------------------ | ----------------------------------------------------------------------------------------- |
| Guiding Bolt   | 2   | 3   | 8     | Spell Attack       | 3d6 Radiant damage, next attack against the target gains +2 accuracy                      |
| Inflict Wounds | 2   | 3   | Touch | Melee Spell Attack | 3d10 Necrotic damage                                                                      |
| Sacred Blast   | 2   | 3   | 6     | DEX Save           | 2d6 Radiant damage in a 1-hex radius                                                      |
| Searing Light  | 2   | 3   | 6     | Spell Attack       | 2d8 Radiant damage, additional 1d8 against undead                                         |
| Bane           | 2   | 3   | 6     | CHA Save           | Up to three enemies suffer -1d4 to attacks and saving throws for 3 turns on a failed save |

### Level 1 Defensive and Support Spells

| Spell                | AP  | MP  | Range | Effect                                                                              |
| -------------------- | --- | --- | ----- | ----------------------------------------------------------------------------------- |
| Bless                | 2   | 3   | 6     | Up to three allies gain +1d4 to attack rolls and saving throws for 3 turns          |
| Shield of Faith      | 1   | 2   | 6     | Grant +2 AC for 3 turns                                                             |
| Sanctuary            | 1   | 2   | 4     | Enemies must pass a WIS save to directly attack the protected ally                  |
| Divine Favor         | 1   | 2   | Self  | Add 1d4 Radiant damage to weapon attacks for 3 turns                                |
| Protection from Evil | 2   | 3   | Touch | Grant +2 AC and saving throws against undead and fiends for 3 turns                 |
| Aid                  | 2   | 3   | 4     | Grant up to three allies 5 temporary HP                                             |
| Heroism              | 2   | 3   | Touch | Grant immunity to fear and temporary HP equal to WIS modifier each turn for 3 turns |

Divine Favor is a temporary weapon enhancement and remains available to the Cleric.

Temporary HP must remain distinct from normal healing.

Apply shared temporary HP and stacking rules once defined.

### Level 1 Control and Utility Spells

| Spell             | AP  | MP  | Range | Effect                                                                                            |
| ----------------- | --- | --- | ----- | ------------------------------------------------------------------------------------------------- |
| Command           | 2   | 3   | 6     | Force a target to approach, flee, drop an object, or fall prone on a failed WIS save              |
| Divine Snare      | 2   | 3   | 5     | Immobilize an enemy for one turn on a failed STR save                                             |
| Detect Evil       | 1   | 1   | Self  | Reveal undead and fiends within 8 hexes                                                           |
| Detect Magic      | 1   | 1   | Self  | Reveal magical objects and effects within 8 hexes                                                 |
| Dispel Fear       | 1   | 2   | 6     | Remove the Frightened condition                                                                   |
| Consecrate Ground | 3   | 4   | 5     | Create a 2-hex-radius holy area for 3 turns that damages undead and improves allied saving throws |

## Default Starting Cleric Loadout

### Starting Cantrips

- Sacred Flame
- Divine Bolt
- Resistance

### Starting Level 1 Spells

- Cure Wounds
- Healing Word
- Guiding Bolt
- Bless
- Shield of Faith
- Inflict Wounds

### Starting Class Abilities

- Divine Grace
- Channel Divinity
- Turn Undead
- Divine Restoration

Class abilities do not count against known cantrip or spell limits.
