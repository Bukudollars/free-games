# Fighter

## Class Identity

A martial specialist who fights with sword and shield, a two-handed melee weapon or a ranged weapon.

## Class Statistics

| Property            | Value                 |
| ------------------- | --------------------- |
| Primary Attribute   | Strength or Dexterity |
| Secondary Attribute | Constitution          |
| Hit Die             | 1d10                  |
| Starting HP         | 10 + CON modifier     |
| Movement            | 6 hexes               |
| Armor               | Light, medium, heavy  |
| Shields             | Proficient            |
| Weapons             | Simple and martial    |
| Weapon Mastery      | Full                  |
| Spellcasting        | None                  |
| Starting Feats      | 2                     |

## Baseline Abilities

| Ability         | Cost     | Effect                                                                                                                                         |
| --------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Power Attack    | 2 AP     | [Melee attack rules](../docs/rules/attacks.md#power-attack)                                                                                    |
| Aimed Shot      | 2 AP     | [Ranged attack rules](../docs/rules/attacks.md#aimed-shot)                                                                                     |
| Reactive Strike | Reaction | Make one melee attack when an adjacent hostile leaves melee reach without safely disengaging.                                                  |
| Second Wind     | 1 AP     | Restore 1d10 + Fighter level HP to yourself, capped at missing HP. One use per [short or long rest](../REST_RULES.md#resource-recovery-table). |
| Weapon Mastery  | Passive  | [Full progression](../COMBAT_RULES.md#weapon-mastery)                                                                                          |

Reactive Strike and [Shield Block](../FEATS.md#initial-feats) share the same [reaction pool](../COMBAT_RULES.md#reactions).

- Resolve [Reactive Strike](https://2e.aonprd.com/Actions.aspx?ID=2256) before the hostile steps out of reach during a Move. Use the active melee weapon and [off-turn MAP rules](../docs/rules/attacks.md#multiple-attack-penalty). The prompt shows hit and critical chances and normal damage range. Defeat stops movement. Blink Step and weapon switches do not trigger it.
- Offer [Shield Block](https://2e.aonprd.com/Feats.aspx?ID=5212) after defenses and before HP loss, including against natural melee attacks. The active shield need not be raised. Damage cannot drop below zero.

## Recommended Starting Builds

| Style            | Equipment          | Feats                                |
| ---------------- | ------------------ | ------------------------------------ |
| Sword and Shield | Longsword + Shield | Dueling, Shield Block                |
| Two-Handed       | Greatsword         | Great Weapon Fighting, Sudden Charge |
| Ranged           | Longbow            | Archery, Point-Blank Shot            |

## Feat Progression

Choose any two [eligible Fighter feats](../FEATS.md#initial-feats) at level 1 and one more at every even Fighter level. The builds above are suggestions.

## Current Level 1 Loadout

| STR     | DEX     | CON     | INT     | WIS     | CHA     |
| ------- | ------- | ------- | ------- | ------- | ------- |
| 18 (+4) | 16 (+3) | 16 (+3) | 10 (+0) | 12 (+1) | 12 (+1) |

The playable Fighter starts with 13 HP, chain mail, a longsword and shield (AC 18). The greatsword set leaves AC 16. Other gear includes two handaxes, an explorer’s pack and a [Healing Potion](../REST_RULES.md#healing-potion). The armored model grants no Paladin abilities.

The playable Fighter has Power Attack, Reactive Strike, Second Wind and the [Dueling and Shield Block feats](../FEATS.md#initial-feats). [Automatic leveling](../COMBAT_RULES.md#automatic-leveling) raises STR first, then CON. The [Fighter reference](https://roll20.net/compendium/dnd5e/Classes%3AFighter/) supplies the hit die, fixed HP gain and STR and CON save proficiencies. Equipment and save proficiencies are currently unenforced.
