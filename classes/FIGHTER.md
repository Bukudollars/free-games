# Fighter

This is the Fighter specification for Hex Tactics. The [combat rules](../COMBAT_RULES.md) govern shared actions, targeting and advancement.

## Class Overview

The Fighter is a Strength-based front-line combatant. Close to one hex, then choose between repeated attacks and a single stronger swing. The playable Fighter uses the existing armored model. Its asset name does not grant Paladin abilities.

## Level 1 Default Attributes

| STR     | DEX     | CON     | INT     | WIS     | CHA     |
| ------- | ------- | ------- | ------- | ------- | ------- |
| 18 (+4) | 16 (+3) | 16 (+3) | 10 (+0) | 12 (+1) | 12 (+1) |

## Level 1 Derived Statistics

| Statistic                    | Value                                      |
| ---------------------------- | ------------------------------------------ |
| Hit die and starting HP      | d10, 10 + 3 CON = 13                       |
| Armor Class                  | 16 chain mail + 2 shield = 18              |
| Initiative                   | 1d20 + 3                                   |
| Speed and actions            | 6 hexes per Move, 3 AP per turn            |
| Proficiency and melee attack | +2 proficiency, +6 to hit before penalties |
| Mana and spells              | 0 MP, no spell library                     |

## Starting Equipment and Proficiencies

The Fighter starts with a one-handed [longsword](https://roll20.net/compendium/dnd5e/Longsword) (1d8 + STR slashing), chain mail (AC 16 without DEX), a shield (+2 AC), two handaxes, an explorer’s pack and one Healing Potion charge that [refills only on a long rest](../REST_RULES.md#healing-potion).

The secondary set uses a greatsword (2d6 + STR slashing, 3d6 + STR for Power Attack). Switching to it removes the shield and ends Raise Shield, leaving AC 16.

The [2014 Fighter reference](https://roll20.net/compendium/dnd5e/Classes%3AFighter/) supplies the hit die and fixed HP gain. Its proficiency profile covers simple and martial weapons, light through heavy armor, shields, and STR and CON saves. Equipment restrictions and save proficiencies are not currently enforced. Do not add a second proficiency bonus to attacks.

## Combat Actions

Starting [weapon feat](../docs/rules/attacks.md#weapon-feats) — **Power Attack**.

| Action                                                | AP  | Range | Level 1 effect                     |
| ----------------------------------------------------- | --- | ----- | ---------------------------------- |
| Attack                                                | 1   | 1     | Roll at +6 for 1d8 + 4 damage      |
| [Power Attack](../docs/rules/attacks.md#power-attack) | 2   | 1     | Roll once at +6 for 2d8 + 4 damage |

Both rolls use the current attack penalty. Power Attack counts as two attacks even on a miss. It adapts [Vicious Swing](https://2e.aonprd.com/Feats.aspx?ID=4775) with one extra die at every level. Only the Fighter can use Power Attack, including after moving.

## Resource Recovery

The Fighter uses [standard HP recovery](../REST_RULES.md#health-recovery) and has no mana pool. Resting preserves equipment and never replenishes inventory consumables.

## Weapon Mastery

Use the shared [power tiers](../COMBAT_RULES.md#character-power-tiers) and [mastery rules](../docs/rules/attacks.md#weapon-mastery). The Fighter has full mastery. Add 0, 1d4, 2d4 or 3d4 once per proficient hit at levels 1, 5, 11 and 17 respectively. Power Attack adds only one base die. Power Attack then Attack costs 3 AP with MAP 0 and −10. Switching sets preserves the shared attack counter. Action table values describe level 1.

## Progression and Verification

Follow [automatic leveling](../COMBAT_RULES.md#automatic-leveling) with STR first, then CON. Add 6 plus the updated CON modifier on each level-up.

- At level 2, expect STR 20, 22 HP and +7 to hit.
- At level 3, expect CON 18 and 32 HP.
- Check that Power Attack spends 2 AP and applies STR once. Verify that replay restores the level 1 profile.
