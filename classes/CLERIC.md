# Cleric

This is the authoritative Cleric specification for Hex Tactics. Follow the [shared magic rules](../MAGIC_RULES.md) and [combat rules](../COMBAT_RULES.md).

**Implementation status.** The Cleric starts with the statistics and equipment below. The basic melee Attack uses the equipped mace. Divine Bolt is the playable ranged cantrip. Healing Word and Cure Wounds are the playable level 1 spells. Power Attack is exclusive to the Fighter. The spell library, spell selection, Divine Grace and Channel Divinity actions remain planned.

## Table of Contents

1. [Class Overview](#class-overview)
   - [Class Identity](#class-identity)
1. [Level 1 Default Attributes](#level-1-default-attributes)
1. [Level 1 Derived Statistics](#level-1-derived-statistics)
1. [Starting Equipment](#starting-equipment)
1. [Divine Spellcasting](#divine-spellcasting)
   - [Spell Knowledge and Progression](#spell-knowledge-and-progression)
1. [Cleric Class Abilities](#cleric-class-abilities)
   - [Divine Grace](#divine-grace)
   - [Channel Divinity](#channel-divinity)
   - [Channel Divinity — Turn Undead](#channel-divinity--turn-undead)
   - [Channel Divinity — Divine Restoration](#channel-divinity--divine-restoration)
1. [Cleric Spell Library](#cleric-spell-library)
   - [Cantrips (Level 0)](#cantrips-level-0)
   - [Level 1 Healing Spells](#level-1-healing-spells)
   - [Level 1 Offensive Spells](#level-1-offensive-spells)
   - [Level 1 Defensive and Support Spells](#level-1-defensive-and-support-spells)
   - [Level 1 Control and Utility Spells](#level-1-control-and-utility-spells)
1. [Default Starting Cleric Loadout](#default-starting-cleric-loadout)
   - [Starting Cantrips](#starting-cantrips)
   - [Starting Level 1 Spells](#starting-level-1-spells)
   - [Starting Class Abilities](#starting-class-abilities)
1. [Example Cleric Combat Turns](#example-cleric-combat-turns)
1. [Cleric User Interface](#cleric-user-interface)
1. [Cleric Testing Requirements](#cleric-testing-requirements)
1. [Open Decisions and Future Expansion](#open-decisions-and-future-expansion)

## Class Overview

The Cleric is a Wisdom-based divine spellcaster specializing in healing, defensive magic, party support, radiant damage, and protection against supernatural enemies.

The Cleric is capable of fighting near the front lines using medium armor, shields, and simple melee weapons.

### Class Identity

| Property                   | Value                     |
| -------------------------- | ------------------------- |
| Primary Attribute          | Wisdom                    |
| Secondary Attributes       | Constitution, Strength    |
| Hit Die                    | 1d8                       |
| Primary Role               | Healing and Support       |
| Secondary Role             | Divine Damage and Defense |
| Spellcasting Type          | Divine                    |
| Spellcasting Attribute     | Wisdom                    |
| Armor                      | Light and Medium          |
| Shields                    | Proficient                |
| Weapons                    | Simple Weapons            |
| Saving Throw Proficiencies | Wisdom and Charisma       |
| Signature Spell Modifier   | Divine Grace              |
| Special Class Resource     | Channel Divinity          |

The Cleric should remain distinct from the Mage and future Paladin.

The Cleric specializes in healing, protection, divine magic, and supporting allies.

Divine Smite is reserved exclusively for the future Paladin class.

## Level 1 Default Attributes

| Attribute    | Score | Modifier |
| ------------ | ----- | -------- |
| Strength     | 14    | +2       |
| Dexterity    | 10    | +0       |
| Constitution | 14    | +2       |
| Intelligence | 10    | +0       |
| Wisdom       | 16    | +3       |
| Charisma     | 12    | +1       |

These are default starting attributes and must remain configurable.

## Level 1 Derived Statistics

| Statistic                | Value   |
| ------------------------ | ------- |
| Maximum HP               | 10      |
| Maximum Mana             | 16      |
| Armor Class              | 16      |
| Movement Speed           | 6 hexes |
| Action Points            | 3       |
| Proficiency Bonus        | +2      |
| Melee Attack Bonus       | +4      |
| Spell Attack Bonus       | +5      |
| Spell Save DC            | 13      |
| Initiative               | +0      |
| Channel Divinity Charges | 1       |

`Starting HP = 8 + Constitution Modifier`

`Starting Mana = 10 + (Wisdom Modifier × 2)`

`Spell Attack Bonus = Wisdom Modifier + Proficiency Bonus`

`Spell Save DC = 8 + Wisdom Modifier + Proficiency Bonus`

## Starting Equipment

| Equipment      | Effect                                |
| -------------- | ------------------------------------- |
| Mace           | 1d6 + STR modifier bludgeoning damage |
| Scale Mail     | 14 AC + DEX modifier, maximum +2      |
| Shield         | +2 AC                                 |
| Holy Symbol    | Divine spellcasting focus             |
| Healing Potion | Restore 2d4+2 HP                      |

The secondary set uses a light crossbow (1d8 + DEX piercing, range 8) without the shield, for AC 14. Switching preserves divine spells.

Default starting AC is `14 + 0 (DEX) + 2 (shield) = 16`. The equipped shield enables [Defend](../COMBAT_RULES.md#action-economy) for 1 AP, temporarily raising AC to 18.

## Divine Spellcasting

Use [spellcasting attributes](../MAGIC_RULES.md#spellcasting-attributes), [standard mana progression](../MAGIC_RULES.md#mana-progression), [wave recovery](../MAGIC_RULES.md#wave-based-mana-recovery) and the [full-caster table](../MAGIC_RULES.md#spell-progression-table).

### Spell Knowledge and Progression

- Wisdom is the spellcasting attribute.
- Start with three known cantrips.
- Start with six known level 1 spells.
- Learn two additional spells per Cleric level after level 1.
- Gain additional cantrips at levels 4 and 10.
- Use standard full-caster spell progression.
- Use standard mana progression.
- No spell preparation.
- No spell slots.
- All known Cleric spells are immediately available.
- Mana fully restores at the end of each completed combat wave.
- Clerics do not automatically gain access to Mage-exclusive spells.
- Clerics do not receive Empowered Spell.

## Cleric Class Abilities

### Divine Grace

Divine Grace is the Cleric's signature healing modifier.

It allows a Cleric to spend an additional action point to increase the effectiveness of an eligible healing spell without consuming additional mana.

| Property             | Value                              |
| -------------------- | ---------------------------------- |
| Additional AP Cost   | 1                                  |
| Additional Mana Cost | 0                                  |
| Bonus Healing        | One additional primary healing die |
| Range                | Unchanged                          |
| Area of Effect       | Unchanged                          |
| Cooldown             | None                               |
| Maximum Total AP     | 3                                  |

- Applies to eligible direct healing spells.
- Does not increase temporary HP.
- Does not increase damage.
- Does not increase spell duration.
- Does not increase every healing-over-time tick.
- Cannot be applied to reaction spells.
- Cannot be applied to spells already costing 3 AP.
- Cannot be applied to Channel Divinity abilities unless explicitly permitted.
- Cannot be combined with another spell modifier.
- Healing cannot exceed the target's maximum HP.

| Spell         | Normal Healing | Divine Grace | Modified AP |
| ------------- | -------------- | ------------ | ----------- |
| Cure Wounds   | 1d8 + WIS      | 2d8 + WIS    | 3           |
| Healing Word  | 1d4 + WIS      | 2d4 + WIS    | 2           |
| Healing Burst | 1d6 + WIS      | Ineligible   | N/A         |
| Regeneration  | 1d4 per turn   | Ineligible   | N/A         |

At WIS 16 the modifier is +3.

- Cure Wounds restores 1d8+3 HP.
- Divine Grace Cure Wounds restores 2d8+3 HP.
- Healing Word restores 1d4+3 HP.
- Divine Grace Healing Word restores 2d4+3 HP.

### Channel Divinity

Channel Divinity is a Cleric-specific resource independent of mana.

| Property                | Value                                  |
| ----------------------- | -------------------------------------- |
| Starting Charges        | 1                                      |
| Maximum Level 1 Charges | 1                                      |
| Mana Cost               | 0                                      |
| Recovery                | Full at the end of each completed wave |

- Channel Divinity abilities share the same charge pool.
- Using one Channel Divinity ability consumes one charge.
- Charges cannot fall below zero.
- Charges cannot exceed the character's maximum.
- Charges do not regenerate between turns or rounds.
- Restore charges exactly once at the end of each completed wave.
- Channel Divinity abilities remain available at zero mana if charges and AP are available.
- Invalid or cancelled actions consume no charges.
- Channel Divinity abilities do not count toward known spell limits.

The level 1 Cleric receives both Turn Undead and Divine Restoration.

### Channel Divinity — Turn Undead

| Property              | Value          |
| --------------------- | -------------- |
| AP Cost               | 2              |
| Mana Cost             | 0              |
| Channel Divinity Cost | 1              |
| Origin                | Self           |
| Radius                | 4 hexes        |
| Saving Throw          | Wisdom         |
| Target Type           | Hostile Undead |

Each eligible undead creature makes an individual Wisdom saving throw against the Cleric's spell save DC.

| Saving Throw Result | Effect                     |
| ------------------- | -------------------------- |
| Critical Success    | Unaffected                 |
| Success             | Unaffected                 |
| Failure             | Frightened for 2 turns     |
| Critical Failure    | Forced to flee for 2 turns |

- Only affects hostile undead creatures.
- Does not affect allied characters.
- Does not damage targets.
- Does not increase the multiple attack penalty.
- Fleeing creatures must follow legal movement and terrain rules.
- Use the shared condition system for Frightened and Fleeing when available.

### Channel Divinity — Divine Restoration

| Property              | Value              |
| --------------------- | ------------------ |
| AP Cost               | 2                  |
| Mana Cost             | 0                  |
| Channel Divinity Cost | 1                  |
| Range                 | 5 hexes            |
| Target                | One ally           |
| Healing               | 1d8 + WIS modifier |

- Restore 1d8 + WIS modifier HP.
- Remove one eligible negative condition.
- Cannot exceed maximum HP.
- Does not increase the multiple attack penalty.
- Does not consume mana.
- Cannot be enhanced by Divine Grace.
- Does not automatically resurrect defeated characters.

Use the existing condition removal rules where available.

## Cleric Spell Library

The following spells comprise the Cleric's available starting spell library.

Access to the library does not automatically grant knowledge of every spell.

The Cleric selects three starting cantrips and six starting level 1 spells.

All distances are measured in hexes.

### Cantrips (Level 0)

All Cleric cantrips cost 0 MP.

| Spell           | AP  | Range | Resolution   | Effect                                                         |
| --------------- | --- | ----- | ------------ | -------------------------------------------------------------- |
| Sacred Flame    | 1   | 6     | DEX Save     | 1d8 Radiant damage                                             |
| Divine Bolt     | 1   | 8     | Spell Attack | 1d8 Radiant damage                                             |
| Toll the Dead   | 1   | 6     | WIS Save     | 1d8 Necrotic damage, increased to 1d12 against injured targets |
| Guidance        | 1   | 4     | Beneficial   | Grant +1d4 to an ally's next ability check                     |
| Resistance      | 1   | 4     | Beneficial   | Grant +1d4 to an ally's next saving throw                      |
| Spare the Dying | 1   | Touch | Beneficial   | Stabilize a dying ally                                         |
| Light           | 1   | Touch | Utility      | Illuminate a 4-hex radius                                      |
| Thaumaturgy     | 1   | 5     | Utility      | Minor divine environmental effects                             |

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

Cure Wounds costs 2 AP and 3 MP. It restores 1d8 + WIS modifier HP to the caster or an adjacent injured living ally. A Move followed by Cure Wounds costs 3 AP. A blocked line of sight prevents a direct cast. Both healing spells use the Blessing animation and preserve the attack counter.

Healing Word targets the Cleric or one injured living ally within six hexes and line of sight. The caster may move into range when the combined AP cost is affordable. Roll once on confirmation and spend 1 AP and 3 MP. Healing preserves Take Cover and the attack counter. The caster uses the Blessing animation.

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

## Example Cleric Combat Turns

| Situation             | Actions                           | AP  | MP  | Channel Divinity |
| --------------------- | --------------------------------- | --- | --- | ---------------- |
| Emergency healing     | Divine Grace + Cure Wounds        | 3   | 3   | 0                |
| Mobile healing        | Move + Cure Wounds                | 3   | 3   | 0                |
| Ranged support        | Guiding Bolt + Healing Word       | 3   | 6   | 0                |
| Defensive support     | Bless + Shield of Faith           | 3   | 5   | 0                |
| Melee offense         | Move + Inflict Wounds             | 3   | 3   | 0                |
| Resource conservation | Move + Mace Attack + Sacred Flame | 3   | 0   | 0                |
| Party recovery        | Healing Burst                     | 3   | 5   | 0                |
| Defensive healing     | Cure Wounds + Take Cover          | 3   | 3   | 0                |
| Divine emergency      | Divine Restoration + Move         | 3   | 0   | 1                |
| Undead encounter      | Turn Undead + Sacred Flame        | 3   | 0   | 1                |

## Cleric User Interface

Extend the [caster HUD](../MAGIC_RULES.md#magic-user-interface) with the following information and controls.

- Current and maximum HP.
- Current and maximum mana.
- Remaining action points.
- Channel Divinity charges.
- Divine Grace toggle.
- Available healing spells.
- Available offensive spells.
- Available support spells.
- Active buffs and conditions.
- Remaining effect durations.
- Spell save DC.
- Spell attack bonus.

Include these details in healing previews.

- Target's current HP.
- Target's maximum HP.
- Minimum and maximum healing.
- Potential overhealing.
- Applicable removable conditions.
- Mana cost.
- AP cost.
- Remaining mana after casting.

Highlight valid healing targets in green.

## Cleric Testing Requirements

Extend the [shared tests](../MAGIC_RULES.md#testing-requirements) with the following cases.

- Wisdom-based spellcasting calculations.
- Starting HP and AC.
- Mana progression.
- Wave-based mana restoration.
- Channel Divinity charge consumption.
- Channel Divinity wave restoration.
- Shared charges between Turn Undead and Divine Restoration.
- Channel Divinity availability at zero mana.
- Divine Grace additional healing.
- Divine Grace AP costs.
- Divine Grace eligibility.
- Preventing healing beyond maximum HP.
- Temporary HP handling.
- Healing-over-time resolution.
- Healing multiple allies.
- Individual undead saving throws.
- Turn Undead targeting restrictions.
- Divine Restoration condition removal.
- Bless and Bane duration handling.
- Invalid spell targeting.
- Preventing unauthorized access to Mage-exclusive abilities.
- Preventing Cleric access to Divine Smite.

## Open Decisions and Future Expansion

- Define the conditions eligible for Divine Restoration, temporary HP replacement and stacking, Sanctuary duration, fleeing behavior, and stabilization before enabling dependent effects.
- Consecrate Ground damage and saving throw bonus are pending balance decisions. Higher-level spells and later Channel Divinity charge limits are unspecified.

The library contains 8 cantrips and 23 level 1 spells. Divine Grace and Channel Divinity options are class abilities.
