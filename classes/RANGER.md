# Ranger

This is the Ranger specification for Hex Tactics. The [combat rules](../COMBAT_RULES.md) govern shared actions, targeting and advancement.

## Class Overview

The Ranger is a Dexterity-based ranged combatant. Use Longbow Shot to conserve AP or Aimed Shot to improve accuracy against a difficult target.

## Level 1 Default Attributes

| STR     | DEX     | CON     | INT     | WIS     | CHA     |
| ------- | ------- | ------- | ------- | ------- | ------- |
| 12 (+1) | 18 (+4) | 14 (+2) | 10 (+0) | 14 (+2) | 10 (+0) |

## Level 1 Derived Statistics

| Statistic                     | Value                                      |
| ----------------------------- | ------------------------------------------ |
| Hit die and starting HP       | d10, 10 + 2 CON = 12                       |
| Armor Class                   | 11 leather + 4 DEX = 15                    |
| Initiative                    | 1d20 + 4                                   |
| Speed and actions             | 6 hexes per Move, 3 AP per turn            |
| Proficiency and ranged attack | +2 proficiency, +6 to hit before penalties |
| Mana and spells               | 0 MP, no playable spells                   |

## Starting Equipment and Proficiencies

The Ranger starts with a [longbow](https://roll20.net/compendium/dnd5e/Longbow) (1d8 + DEX piercing), a quiver with 20 arrows, leather armor, two shortswords, an explorer’s pack and one Healing Potion charge that [refills only on a long rest](../REST_RULES.md#healing-potion). Ammunition is not tracked.

The secondary set uses both shortswords (one melee attack for 1d6 + DEX piercing, reach 1). Aimed Shot requires switching back to the longbow.

The [2014 Ranger reference](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/classes/ranger/) supplies the hit die and fixed HP gain. Its proficiency profile covers simple and martial weapons, light and medium armor, shields, and STR and DEX saves. Equipment restrictions and save proficiencies are not currently enforced. The eight-hex range is a project adaptation.

## Combat Actions

Starting [weapon feat](../docs/rules/attacks.md#weapon-feats) — **Aimed Shot**.

| Action                                            | AP  | Range | Level 1 effect                                        |
| ------------------------------------------------- | --- | ----- | ----------------------------------------------------- |
| Longbow Shot                                      | 1   | 8     | Roll at +6 for 1d8 + 4 damage                         |
| [Aimed Shot](../docs/rules/attacks.md#aimed-shot) | 2   | 8     | Roll at +8 for 1d8 + 4 damage, ignoring partial cover |

Both shots use the current attack penalty and count as one attack. Aimed Shot adapts [Hunter's Aim](https://2e.aonprd.com/Feats.aspx?ID=4867) to the hex cover system. It requires no prey designation. Heavy cover still increases AC and full cover blocks the shot.

## Resource Recovery

The Ranger uses [standard HP recovery](../REST_RULES.md#health-recovery) and has no mana pool. Resting preserves equipment and never replenishes inventory consumables.

## Weapon Mastery

Use the shared [power tiers](../COMBAT_RULES.md#character-power-tiers) and [mastery rules](../docs/rules/attacks.md#weapon-mastery). The Ranger has full mastery. Add 0, 1d4, 2d4 or 3d4 once per proficient weapon hit at levels 1, 5, 11 and 17 respectively, including Aimed Shot. Aimed Shot then Longbow Shot costs 3 AP with net adjustments +2 and −5 before other modifiers. Switching sets preserves the shared attack counter. Action table values describe level 1.

## Progression and Verification

Follow [automatic leveling](../COMBAT_RULES.md#automatic-leveling) with DEX first, then CON. Add 6 plus the updated CON modifier on each level-up.

- At level 2, expect DEX 20, 20 HP, AC 16, +5 initiative and +7 to hit before aiming.
- At level 3, expect CON 16 and 29 HP.
- Check both shots against partial, heavy and full cover. Verify that replay restores the level 1 profile.
