# Weapon sets and switching

## Weapon Sets

Each character has a primary set (1) and an optional secondary set (2). Exactly one is active. Each references owned items in main-hand and off-hand slots. Both hands may be empty. A single hand can hold a one-handed melee or ranged weapon or a focus. Pair a one-handed weapon with an empty slot, a shield, a second weapon or a compatible focus. Two-handed melee and ranged weapons reserve both hands and exclude shields and other off-hand items. Validate all traits and equipment requirements.

These illustrative sets neither define starting gear nor add classes.

| Class   | Weapon Set 1       | Weapon Set 2   |
| ------- | ------------------ | -------------- |
| Fighter | Longsword + Shield | Greatsword     |
| Ranger  | Longbow            | Dual Daggers   |
| Wizard  | Quarterstaff       | Empty          |
| Cleric  | Mace + Shield      | Light Crossbow |
| Paladin | Longsword + Shield | Greatsword     |
| Rogue   | Dual Daggers       | Shortbow       |

### Starting equipment

**Current implementation.** Each class assigns [equipment](../../apps/frontend/src/lib/hex/equipment.ts) by item ID. Use weapon dice and damage type for basic weapon attacks and compatible feats. Use STR for melee and DEX for bows. The Wizard attacks in melee with a quarterstaff and casts learned spells independently. A shield adds its bonus to the armor calculation independently of Raise Shield. Chain mail excludes DEX, scale mail caps the bonus at +2, and leather or unarmored defense uses full DEX. The Fighter, Ranger and Cleric have a greatsword, paired shortswords and light crossbow respectively as secondary sets. The Wizard has only the staff equipped. Switching changes the basic attack but preserves learned spells. Only [proficient weapons](attacks.md#weapon-proficiency) add the character’s proficiency bonus to hit. No ammunition tracking or extra off-hand attacks.

### Combat and wave boundaries

- During combat, switch between configured sets, draw configured weapons, drop held weapons or retrieve eligible drops. Never rearrange sets, change armor, introduce unrelated inventory weapons or equip incompatible combinations.
- Outside combat and between fully resolved waves, configure sets, select either set, equip available inventory weapons and change armor freely. Finish changes before the next wave starts. Ownership, compatibility, explicit restrictions and proficiency rules always apply.
- Keep the selected set across actions, turns, rounds and waves until explicitly changed. A slot references an item. Changing sets never creates or duplicates that item or bypasses ownership.
- One switch includes stowing current weapons, removing the old off-hand item, drawing replacements, equipping the new off-hand item and refreshing statistics and actions. Repeat while affordable. A switch consumes no movement, makes no attack, provokes no reaction by default and preserves the attack counter, Take Cover, unrelated conditions and magical effects. Continue the turn while AP remains.

### Switch resolution

Resolve atomically. Reject or cancel before commitment without changing equipment, AP, effects, counters, turn or randomness. Never expose intermediate bonuses or accept overlapping actions.

1. Validate the active character.
2. Validate the current turn when in combat.
3. Validate that no other action is resolving.
4. Validate the requested weapon set.
5. Confirm the requested set is not already active.
6. Validate equipment ownership.
7. Validate main-hand and off-hand compatibility.
8. Validate character conditions and equipment restrictions.
9. Calculate the applicable AP cost.
10. Validate sufficient AP.
11. Commit the weapon switch.
12. Consume the appropriate AP.
13. Remove previous equipment-dependent bonuses.
14. Remove invalid equipment-dependent effects.
15. Activate the replacement weapon set.
16. Apply new equipment bonuses.
17. Recalculate derived statistics.
18. Update available abilities.
19. Refresh targeting and range previews.
20. Update character equipment presentation.
21. Update the combat log and HUD.
22. Advance the turn if no AP remains and the action is complete.

Apply turn validation and advancement only during combat. Check conditions that forbid equipment interactions before commitment.

### Battlefield weapons

Dropping and retrieving depend on future battlefield item support.

- **Drop (0 AP).** Clear the chosen weapon from the hand or hands it occupied, remove its bonuses immediately and place the same item on the current hex with its identity and ownership intact. Keep the active set. Never auto-equip a replacement or allow a free draw.
- **Retrieve (1 AP).** Validate an eligible dropped item in interaction range, ownership, available hands, slot compatibility and restrictions. Transfer that instance exactly once from the hex. This interaction cannot equip unrelated inventory gear.
- Neither interaction counts as an attack or resets the penalty. A configured slot cannot supply a dropped item until recovered.

### Active equipment and shields

Only usable items in the active set contribute hand equipment bonuses unless an item explicitly permits an inactive effect. Never stack bonuses from both sets. Equipped armor remains independent. Recalculate damage dice and type, attack and damage attributes, proficiency and attack bonus, range, reach, AC, shield benefits, traits, critical effects, magical effects, resistances, available abilities and spells, and animation mappings immediately on change.

The Proficiencies card in Party details shows weapon, armor and shield training. Equipping armor or a shield requires class proficiency. Untrained starting items stay unequipped and grant no AC. Preparation and combat reject invalid sets without spending AP. All classes may go unarmored.

Using the [armor categories](https://www.5esrd.com/tools-resources/system-reference-document-5-1-1/equipment/), leather is light, scale mail is medium and chain mail is heavy. Fighters can wear all three types. Rangers and Clerics can wear light and medium armor. Wizards cannot wear armor.

Fighters, Rangers and Clerics are proficient with shields. Wizards are not. Shield proficiency comes from the class and unlocks Raise Shield while a shield is equipped. [Shield Block](../../FEATS.md#initial-feats) remains a separate reaction feat.

An active usable shield adds its passive AC bonus once. Losing it immediately removes that bonus, ends Raise Shield and other effects requiring it, and disables dependent actions. Equipping it applies passive AC and enables eligible actions without raising it, replaying benefits, refunding actions or restoring expired effects.

For example, a Fighter in chain mail switches from longsword and shield (AC 18) to greatsword (AC 16) for 1 AP. Use greatsword damage and refresh legal abilities. Switching back restores only the passive +2 AC.

### Equipment requirements and spells

| Ability             | Equipment Requirement                             |
| ------------------- | ------------------------------------------------- |
| Basic Melee Attack  | Eligible melee weapon or available unarmed attack |
| Basic Ranged Attack | Eligible ranged weapon                            |
| Power Attack        | Eligible melee weapon                             |
| Aimed Shot          | Eligible ranged weapon                            |
| Raise Shield        | Active shield and shield proficiency              |
| Shield Bash         | Active shield                                     |
| Twin Strike         | Eligible dual-wielded weapons                     |
| Weapon Enchantment  | Compatible active weapon                          |

These are prerequisites, never automatic grants. Check class, learned feats, spell knowledge, proficiency requirements and all other restrictions for direct and move-to actions. Cancel invalid uncommitted previews without charging for them. Refresh actions, legal targets, range indicators, damage previews and animation choices.

Follow [magic rules](../../MAGIC_RULES.md) and class exceptions. Preserve learned spells, MP and Channel Divinity charges. No character needs an equipped focus, staff, wand, holy symbol or free hand to cast spells. Apply active equipment bonuses separately. A Cleric can cast eligible divine spells while holding a mace and shield.

### Example turns

| Situation                      | Actions                                          | Total AP |
| ------------------------------ | ------------------------------------------------ | -------- |
| Ranger engaged in melee        | Switch to swords + Attack + Attack               | 3        |
| Fighter engaging distant enemy | Switch to bow + Aimed Shot                       | 3        |
| Fighter going offensive        | Switch to greatsword + Power Attack              | 3        |
| Fighter going defensive        | Switch to sword and shield + Move + Raise Shield | 3        |
| Cleric supporting allies       | Switch to crossbow + Healing Word + Attack       | 3        |
| Mixed attack                   | Bow Attack + Switch to sword + Melee Attack      | 3        |
| Defensive repositioning        | Switch to shield + Move + Take Cover             | 3        |
| Ranger retreating              | Switch to bow + Move + Attack                    | 3        |

Assume legal targets, resources, equipment and all listed abilities. The bow Fighter example requires a hypothetical Aimed Shot grant. The current Fighter lacks it. Healing Word still consumes its normal MP.
