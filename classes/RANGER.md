# Ranger

## Class Identity

The Ranger combines melee and ranged combat with nature magic, specializing in single-target hunting, mobility and survival. There is no separate Archer class.

## Class Statistics

| Property                                            | Value                 |
| --------------------------------------------------- | --------------------- |
| Primary Attribute                                   | Dexterity or Strength |
| Secondary Attribute                                 | Wisdom                |
| Hit Die                                             | 1d10                  |
| Starting HP                                         | 10 + CON modifier     |
| Movement                                            | 6 hexes               |
| Armor                                               | Light and medium      |
| Shields                                             | Proficient            |
| Weapons                                             | Simple and martial    |
| [Weapon Mastery](../COMBAT_RULES.md#weapon-mastery) | Full                  |
| Spellcasting                                        | Partial nature caster |
| Spellcasting Attribute                              | Wisdom                |

## Hunt Prey

Spend 1 AP and 0 MP to designate one valid, visible hostile within 12 hexes. Only that Ranger’s designated prey grants hunting benefits. The designation ends when the prey is defeated, a new target replaces it or the encounter ends.

Hunt Prey is not an attack. It preserves the [multiple attack penalty (MAP)](../docs/rules/attacks.md#multiple-attack-penalty).

## Hunting Specialization

Choose exactly one specialization at level 1.

| Specialization | Effect                                                                           |
| -------------- | -------------------------------------------------------------------------------- |
| Precision      | +1d8 damage on the first successful weapon attack against hunted prey each turn. |
| Flurry         | Weapon attack MAP against hunted prey becomes 0/-3/-6.                           |
| Outwit         | +1 AC against hunted prey and +2 to relevant skill checks against it.            |

## Initial Ranger-Exclusive Feats

| Feat           | Cost    | Effect                                                                                     |
| -------------- | ------- | ------------------------------------------------------------------------------------------ |
| Hunted Shot    | 1 AP    | Make two ranged weapon attacks against hunted prey. Apply MAP sequentially. Once per turn. |
| Monster Hunter | Passive | Reveal available enemy defenses, resistances, and weaknesses when designating prey.        |

[Hunted Shot](https://2e.aonprd.com/Feats.aspx?ID=4861) uses the equipped ranged weapon’s range, accuracy and cover rules. Resolve each shot separately, advancing the attack counter even on a miss. Stop if the first shot defeats the prey. Apply damage defenses to the combined damage of both hits. Changing prey or weapons does not refresh the feat.

Rangers can also select [eligible shared feats](../FEATS.md#initial-feats).

## Current Level 1 Loadout

| STR     | DEX     | CON     | INT     | WIS     | CHA     |
| ------- | ------- | ------- | ------- | ------- | ------- |
| 12 (+1) | 18 (+4) | 14 (+2) | 10 (+0) | 14 (+2) | 10 (+0) |

The playable Ranger has 12 HP, leather armor (AC 15), a longbow, a quiver of 20 arrows, shortswords, an explorer’s pack and a [Healing Potion](../REST_RULES.md#healing-potion). Ammunition is untracked. The secondary set makes one shortsword attack (1d6 + DEX piercing, reach 1).

Longbow Shot and [Aimed Shot](../docs/rules/attacks.md#aimed-shot) have range 8. The current Ranger can designate prey with either weapon set. The playable Ranger starts with **Flurry**. Both weapon sets and Aimed Shot use its reduced penalties against that Ranger’s prey. Other targets and spell attacks use the standard penalties. All attacks share the same [attack counter](../docs/rules/attacks.md#multiple-attack-penalty). The Ranger starts with Hunted Shot and [Archery](../FEATS.md#initial-feats). At level 1 the longbow has +8 to hit before situational modifiers (+4 DEX, +2 proficiency, +2 Archery). Precision, Outwit and Monster Hunter are not yet playable. The Ranger has no MP or playable spells. [Automatic leveling](../COMBAT_RULES.md#automatic-leveling) raises DEX first, then CON. The [Ranger reference](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/ranger/) supplies the hit die, fixed HP gain and STR and DEX save proficiencies. [Weapon proficiency](../docs/rules/attacks.md#weapon-proficiency) applies to attacks. [Armor and shield proficiency](../docs/rules/weapons.md#active-equipment-and-shields) is required to equip those items. Apply [saving throw proficiency](../docs/rules/casting.md#spell-saving-throws) to the listed saves.
