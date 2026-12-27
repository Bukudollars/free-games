# Cleric

This is the authoritative Cleric specification for Hex Tactics. Follow the [shared magic rules](../MAGIC_RULES.md) and [combat rules](../COMBAT_RULES.md).

**Implementation status.** All nine default spells are available. Sacred Flame, Divine Bolt and Resistance are cantrips. Cure Wounds, Healing Word, Guiding Bolt, Bless, Shield of Faith and Inflict Wounds are level 1 spells. Healing remains available during intermission. The basic Attack uses the equipped weapon. Divine Grace and Channel Divinity actions remain planned.

## Table of Contents

1. [Class Overview](#class-overview)
   - [Class Identity](#class-identity)
1. [Level 1 Default Attributes](#level-1-default-attributes)
1. [Level 1 Derived Statistics](#level-1-derived-statistics)
1. [Starting Equipment](#starting-equipment)
1. [Divine Spellcasting](#divine-spellcasting)
   - [Spell Knowledge and Progression](#spell-knowledge-and-progression)
   - [Cleric Mana Progression](#cleric-mana-progression)
1. [Cleric Resource Recovery](#cleric-resource-recovery)
   - [Cleric Resource Management Example](#cleric-resource-management-example)
1. [Cleric Class Abilities](#cleric-class-abilities)
   - [Divine Grace](#divine-grace)
   - [Channel Divinity](#channel-divinity)
   - [Channel Divinity — Turn Undead](#channel-divinity--turn-undead)
   - [Channel Divinity — Divine Restoration](#channel-divinity--divine-restoration)
1. [Cleric Weapon Mastery](#cleric-weapon-mastery)
1. [Cleric Healing Progression](#cleric-healing-progression)
1. [Cleric Spell Library](#cleric-spell-library)
   - [Cantrips (Level 0)](#cantrips-level-0)
     - [Cleric Cantrip Progression](#cleric-cantrip-progression)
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

The Cleric should remain distinct from the Wizard and future Paladin.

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

| Statistic                        | Value   |
| -------------------------------- | ------- |
| Maximum HP                       | 10      |
| Wisdom                           | 16      |
| Wisdom Modifier                  | +3      |
| Maximum Mana                     | 9       |
| Mana Gained Per Additional Level | 3       |
| Short Rest Mana Recovery         | 4       |
| Long Rest Mana Recovery          | Full    |
| Armor Class                      | 16      |
| Movement Speed                   | 6 hexes |
| Action Points                    | 3       |
| Proficiency Bonus                | +2      |
| Melee Attack Bonus               | +4      |
| Spell Attack Bonus               | +5      |
| Spell Save DC                    | 13      |
| Initiative                       | +0      |
| Channel Divinity Charges         | 1       |

`Starting HP = 8 + Constitution Modifier`

`Spell Attack Bonus = Wisdom Modifier + Proficiency Bonus + applicable spell accuracy bonuses`

`Spell Save DC = 8 + Wisdom Modifier + Proficiency Bonus + applicable spell DC bonuses`

## Starting Equipment

| Equipment      | Effect                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------- |
| Mace           | 1d6 + STR modifier bludgeoning damage                                                       |
| Scale Mail     | 14 AC + DEX modifier, maximum +2                                                            |
| Shield         | +2 AC                                                                                       |
| Holy Symbol    | Carried symbol, optional for casting                                                        |
| Healing Potion | Restore 2d4+2 HP. One charge [refills only on a long rest](../REST_RULES.md#healing-potion) |

The secondary set uses a light crossbow (1d8 + DEX piercing, range 8) without the shield, for AC 14. Switching preserves divine spells.

Default starting AC is `14 + 0 (DEX) + 2 (shield) = 16`. The equipped shield enables [Raise Shield](../COMBAT_RULES.md#action-economy) for 1 AP, temporarily raising AC to 18.

## Divine Spellcasting

Use [spellcasting attributes](../MAGIC_RULES.md#spellcasting-attributes), [standard mana progression](../MAGIC_RULES.md#mana-progression), [rest recovery](../REST_RULES.md#5-mana-recovery) and the [full-caster table](../MAGIC_RULES.md#spell-progression-table).

### Spell Knowledge and Progression

- Wisdom is the spellcasting attribute.
- Start with three known cantrips.
- Start with six known level 1 spells.
- Learn two additional spells per Cleric level after level 1.
- Gain additional cantrips at levels 4 and 10.
- Use standard full-caster spell progression.
- Use standard mana progression.
- Choose two active rank-1 spells at level 1 during [preparation](../MAGIC_RULES.md#preparation). Prepare up to three cantrips separately, rising to four at level 4 and five at level 10.
- Clerics do not automatically gain access to Wizard-exclusive spells.
- Clerics do not receive Empowered Spell.

### Cleric Mana Progression

Use the [shared capacity calculation](../MAGIC_RULES.md#mana-progression) with Wisdom as the primary spellcasting attribute.

- `Wisdom Modifier = floor((Wisdom - 10) / 2)`
- `Starting Maximum Mana = 6 + Wisdom Modifier`
- `Base Maximum Mana = 6 + Wisdom Modifier + ((Cleric Level - 1) × 3)`

Each additional Cleric level grants 3 MP of capacity. Add equipment, class feature and other explicit bonuses separately. Apply [rest recovery](../REST_RULES.md#5-mana-recovery) after recalculation.

## Cleric Resource Recovery

Follow the [standard rest rules](../REST_RULES.md). Mana persists across encounters. See the [level 1 Cleric example](../REST_RULES.md#level-1-cleric).

| Resource         | Short Rest     | Long Rest |
| ---------------- | -------------- | --------- |
| Health           | 25% maximum HP | Full      |
| Mana             | 50% maximum MP | Full      |
| Channel Divinity | Full           | Full      |

Turn Undead and Divine Restoration share one short-rest pool. Both rest types refill it, so the temporary schedule makes it available after every successful wave. Encounter completion alone grants no charges.

Divine Grace costs 1 additional AP and zero additional MP and needs no recharge. Healing spells retain their normal costs. Resting spends no spells or MP and preserves known spells.

### Cleric Resource Management Example

Hold level 1 and Wisdom 16 (+3) constant to isolate spending. These examples include planned abilities and assume eligible targets and the listed spells available in each wave. They show selected actions across turns and need not spend every AP.

#### Wave 1

| Turn  | Action             | Mana Spent | Remaining MP | Channel Divinity |
| ----- | ------------------ | ---------- | ------------ | ---------------- |
| Start | Full resources     | 0          | 9            | 1                |
| 1     | Bless              | 3          | 6            | 1                |
| 2     | Sacred Flame       | 0          | 6            | 1                |
| 3     | Cure Wounds        | 3          | 3            | 1                |
| 4     | Divine Restoration | 0          | 3            | 0                |
| Rest  | Short Rest         | Recover 4  | 7            | 1                |

#### Wave 2

| Turn  | Action                     | Mana Spent | Remaining MP | Channel Divinity |
| ----- | -------------------------- | ---------- | ------------ | ---------------- |
| Start | Previous resources         | 0          | 7            | 1                |
| 1     | Guiding Bolt               | 3          | 4            | 1                |
| 2     | Divine Bolt                | 0          | 4            | 1                |
| 3     | Divine Grace + Cure Wounds | 3          | 1            | 1                |
| 4     | Divine Restoration         | 0          | 1            | 0                |
| Rest  | Long Rest                  | Recover 8  | 9            | 1                |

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

| Property                | Value               |
| ----------------------- | ------------------- |
| Starting Charges        | 1                   |
| Maximum Level 1 Charges | 1                   |
| Mana Cost               | 0                   |
| Recovery                | Full on either rest |

- Channel Divinity abilities share the same charge pool.
- Using one Channel Divinity ability consumes one charge.
- Charges cannot fall below zero.
- Charges cannot exceed the character's maximum.
- Charges do not regenerate between turns or rounds.
- Restore the shared pool once per eligible rest.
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

## Cleric Weapon Mastery

The Cleric has limited [mastery](../COMBAT_RULES.md#weapon-mastery). Its values remain pending. Do not grant full Fighter progression.

## Cleric Healing Progression

[Cure Wounds](../MAGIC_RULES.md#cure-wounds) heals one d8 per selected rank plus WIS once. [Divine Grace](../MAGIC_RULES.md#divine-grace) adds one d8 for +1 AP and zero additional MP. Rank 2 heals 2d8 + WIS for 2 AP and 5 MP or 3d8 + WIS for 3 AP and 5 MP. Healing scales through explicit upcasts, Wisdom, Grace, equipment or class features. Character tiers grant no automatic healing. Other upcasts remain pending.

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

Use [automatic tier scaling](../MAGIC_RULES.md#hybrid-cantrip-system) and [shared MAP](../COMBAT_RULES.md#multiple-attack-penalty). Attack rolls advance the counter once even on a miss. Saves and non-attack effects preserve it. No focus or set change is required.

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

Assume known spells and unlocked ranks. Channel Divinity shows charges spent.

| Situation             | Actions                     | AP  | MP  | Channel Divinity |
| --------------------- | --------------------------- | --- | --- | ---------------- |
| Emergency healing     | Divine Grace + Cure Wounds  | 3   | 3   | 0                |
| Mobile healing        | Move + Cure Wounds          | 3   | 3   | 0                |
| Ranged support        | Guiding Bolt + Healing Word | 3   | 6   | 0                |
| Defensive support     | Bless + Shield of Faith     | 3   | 5   | 0                |
| Melee offense         | Move + Inflict Wounds       | 3   | 3   | 0                |
| Resource conservation | Mace Attack + Sacred Flame  | 3   | 0   | 0                |
| Mobile cantrip        | Move + Divine Bolt          | 3   | 0   | 0                |
| Party recovery        | Healing Burst               | 3   | 5   | 0                |
| Defensive healing     | Cure Wounds + Take Cover    | 3   | 3   | 0                |
| Divine emergency      | Divine Restoration + Move   | 3   | 0   | 1                |
| Undead encounter      | Turn Undead + Guidance      | 3   | 0   | 1                |
| Upcast healing        | Move + Rank 2 Cure Wounds   | 3   | 5   | 0                |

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
- Mana carryover and recovery on both rest types.
- Channel Divinity charge consumption.
- Channel Divinity recovery on either rest without encounter-based refills.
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
- Preventing unauthorized access to Wizard-exclusive abilities.
- Preventing Cleric access to Divine Smite.

## Open Decisions and Future Expansion

- Define the conditions eligible for Divine Restoration, temporary HP replacement and stacking, Sanctuary duration, fleeing behavior, and stabilization before enabling dependent effects.
- Consecrate Ground damage and saving throw bonus are pending balance decisions. Higher-level spells and later Channel Divinity charge limits are unspecified.

The library contains 8 cantrips and 23 level 1 spells. Divine Grace and Channel Divinity options are class abilities.
