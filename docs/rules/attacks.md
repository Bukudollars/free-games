# Movement, attacks and damage

## Movement

- Each hex has an integer elevation starting at 0. Elevation changes [directional cover](cover.md#directional-cover) and leaves hex range unchanged.
- A mint staircase or ramp occupies one hex between opposite landings one level apart. Enter or leave only through those two landings. Moving from landing to landing takes two normal steps. A unit may stop on the stairs or ramp and uses the lower level for cover.
- Vertical ladders occupy only the shared edge of one lower and one upper hex. Crossing in either direction costs one step and **1 additional AP per ladder**, regardless of the number of levels spanned. A single ladder from level 0 to 2 costs the same as one from 0 to 1. Unlike [Climb](https://2e.aonprd.com/Actions.aspx?ID=2374), ladders require no check. All other drops are walls that block movement.
- Default movement speed is 6 hexes per Move action.
- A Move action costs 1 AP within the movement allowance, plus any ladder crossings.
- Default Move accepts one destination for the entire remaining AP budget. Round the path length up to whole speed allowances and add ladder costs. At speed 6, moving 7–12 hexes costs 2 AP before ladders. Reject an unaffordable route before the first step. Charge each Move as it starts, so an interruption leaves later Moves unspent.
- Tile clicks preview actions and AP costs. Confirm Move once for the entire path. Confirming Move to attack bundles ordinary
  [moves](https://2e.aonprd.com/Actions.aspx?ID=2305) and one
  [attack](https://2e.aonprd.com/Actions.aspx?ID=2306) only when the entire sequence is affordable.
  Choose a reachable landing hex for precise positioning or an enemy for the shortest
  approach to a legal attack position. Check range, LOS and other requirements
  from the proposed destination. Offer a direct attack only when legal.
  Use this planner for all targeted abilities. One Move followed by Power Attack
  or Aimed Shot costs 3 AP. Self actions stay stationary.

- Validate the complete path before committing movement.
- Preview reachable tiles and movement paths.
- Rotate characters toward their movement direction.
- Animate movement smoothly between hex centers.

## Attack Rolls

Validate AP, target, occupancy, equipment, range and line of sight. Default melee reach is one hex. Use the active weapon definition for attack and damage attributes independently. Specific traits override defaults.

| Weapon Category | Primary Attribute     |
| --------------- | --------------------- |
| Standard Melee  | Strength              |
| Standard Ranged | Dexterity             |
| Finesse         | Strength or Dexterity |
| Thrown          | Weapon-specific       |
| Magical Weapon  | Weapon-specific       |

### Weapon proficiency

Allow non-proficient weapons unless explicitly restricted. Determine proficiency for the weapon actually used, including when dual wielding. Configure grants by class, category, individual weapon, feat or special ability. An ability may require proficiency. Proficiency grants neither extra damage nor free switching. Spell proficiency is independent.

The [equipment catalog](../../apps/frontend/src/lib/hex/equipment.ts) uses [simple and martial categories](https://www.5esrd.com/equipment/weapons/). [Fighters](../../classes/FIGHTER.md#class-statistics) and [Rangers](../../classes/RANGER.md#class-statistics) know both categories. [Clerics](../../classes/CLERIC.md) know simple weapons. [Wizards](../../classes/WIZARD.md) train with specific weapons. Check each hand independently. Natural attacks retain their existing accuracy.

- Proficient weapon roll = `1d20 + attack attribute modifier + proficiency bonus − multiple attack penalty + other applicable modifiers`.
- Non-proficient weapon roll = `1d20 + attack attribute modifier − multiple attack penalty + other applicable modifiers`. No additional penalty applies.
- Compare against effective AC. Subtract penalty magnitudes once. Other modifiers include ability accuracy and any applicable adjacency adjustment. STR and DEX in damage examples mean modifiers.

For STR 16 (+3), proficiency +2 and no other modifiers, a character proficient with longsword and mace attacks at +5 with either. The same character attacks at +3 with a non-proficient greatsword. All three use STR in this example.

### Ranged attacks in melee

An active hostile at logical hex distance 1 threatens the attacker even when another creature is targeted. Ignore allies, defeated creatures and enemies across a solid barrier preventing melee interaction. Check the logical grid after movement by either side, from the proposed firing hex in previews and again at resolution. Never use mesh distances or physics collisions. Multiple threats apply the penalty once. The attacker may still fire, move away or switch to melee.

| Situation                                        | Accuracy Modifier |
| ------------------------------------------------ | ----------------- |
| Normal Ranged Weapon Attack                      | 0                 |
| Ranged Weapon Attack While Adjacent to a Hostile | -2                |
| Ranged Spell Attack While Adjacent to a Hostile  | -2                |
| Melee Weapon Attack                              | 0                 |
| Melee Spell Attack                               | 0                 |
| Saving Throw Spell                               | 0                 |
| Automatic-Hit Spell                              | 0                 |
| Healing Spell                                    | 0                 |
| Defensive Spell                                  | 0                 |

For a ranged attack roll, expand the modifiers above once.

`1d20 + relevant attribute modifier + applicable proficiency + ability accuracy − multiple attack penalty − adjacent hostile penalty + remaining modifiers`

Subtract 2 if threatened, otherwise 0. Use casting attribute and spell proficiency for ranged spell attacks. This affects neither spell save DC nor MP or AP costs. Fire Bolt, Divine Bolt and Frost Bolt take the penalty. Shocking Grasp uses melee, Burning Hands uses saves and Magic Missile hits automatically. Healing, defensive and non-attack support spells are unaffected. Examples do not unlock planned spells.

| Situation                                     | Net Accuracy Modifier |
| --------------------------------------------- | --------------------- |
| Normal Ranged Attack                          | 0                     |
| Ranged Attack While Adjacent                  | -2                    |
| Aimed Shot                                    | +2                    |
| Aimed Shot While Adjacent                     | 0                     |
| Second Ranged Attack While Adjacent           | -7                    |
| Second Attack Using Aimed Shot While Adjacent | -5                    |

These adjustments exclude attribute, proficiency and unrelated modifiers. Aimed Shot’s +2 offsets the adjacent −2 independently of its partial cover exception. Heavy cover still applies and full cover blocks targeting.

### Weapon Feats

[Feat definitions](../../apps/frontend/src/lib/hex/feats.ts) specify compatible weapons, AP costs, accuracy, extra weapon dice, cover exceptions and attack counter increments. [Class assignments](../../apps/frontend/src/lib/hex/classes.ts) grant feat IDs independently of weapon choice. Direct attacks and movement combinations require both the grant and a compatible weapon. The Fighter starts with Power Attack and the Ranger starts with Aimed Shot and [Hunted Shot](../../classes/RANGER.md#initial-ranger-exclusive-feats). These grants persist through leveling.

### Power Attack

Only the Fighter can use Power Attack. Adapt [Vicious Swing](https://2e.aonprd.com/Feats.aspx?ID=4775). Require a melee
weapon, at least 2 AP and an unobstructed path to a valid hostile within reach.
Spend 2 AP for one roll at the current penalty, with no additional accuracy
penalty, cooldown, scaling of the extra die count or other resource cost.

- Use the [weapon roll](#weapon-proficiency) with the current penalty and applicable proficiency. The examples use STR. Substitute explicit weapon attribute overrides for attack and damage.
- Deal `basic weapon damage including mastery + one base weapon die`. Add one die
  of the base type, even for multi-die weapons. Add the modifier once (normally STR). Double the entire
  result, including the extra die, on critical success.
- Advance the attack counter by two even on a miss.

| Weapon     | Basic Attack | Power Attack |
| ---------- | ------------ | ------------ |
| Dagger     | 1d4 + STR    | 2d4 + STR    |
| Shortsword | 1d6 + STR    | 2d6 + STR    |
| Longsword  | 1d8 + STR    | 2d8 + STR    |
| Greataxe   | 1d12 + STR   | 2d12 + STR   |
| Greatsword | 2d6 + STR    | 3d6 + STR    |

### Aimed Shot

Adapt [Hunter’s Aim](https://2e.aonprd.com/Feats.aspx?ID=4867). Require a ranged
weapon, at least 2 AP and a valid hostile in weapon range with line of sight.
Spend 2 AP for one ranged roll. No cooldown, mark or hunted prey is required.

- Use the [ranged roll](#ranged-attacks-in-melee) with +2 ability accuracy, applicable proficiency and the current penalty. The longbow uses DEX.
- Ignore partial cover after Take Cover upgrades. Heavy cover still applies.
  Full cover prohibits the shot.
- Include eligible mastery once in normal weapon damage and double total damage on critical success.
- Advance the attack counter by one even on a miss.

## Multiple Attack Penalty

| Attack slot this turn | Penalty |
| --------------------- | ------- |
| First                 | 0       |
| Second                | -5      |
| Third and subsequent  | -10     |

Use resolution and explicit attack traits to determine the multiple attack penalty (MAP). Each eligible attack advances the counter by one unless specified otherwise.

| Action Type                       | Receives MAP | Increments Attack Counter |
| --------------------------------- | ------------ | ------------------------- |
| Basic Melee Attack                | Yes          | Yes                       |
| Basic Ranged Attack               | Yes          | Yes                       |
| Unarmed Attack                    | Yes          | Yes                       |
| Power Attack                      | Yes          | Yes, by 2                 |
| Aimed Shot                        | Yes          | Yes, by 1                 |
| Melee Spell Attack                | Yes          | Yes                       |
| Ranged Spell Attack               | Yes          | Yes                       |
| Attack-Roll Cantrip               | Yes          | Yes                       |
| Saving Throw Cantrip              | No           | No                        |
| Saving Throw Spell                | No           | No                        |
| Automatic-Hit Spell               | No           | No                        |
| Healing Spell                     | No           | No                        |
| Defensive Spell                   | No           | No                        |
| Support Spell Without Attack Roll | No           | No                        |
| Utility Spell Without Attack Roll | No           | No                        |
| Move                              | No           | No                        |
| Switch Weapon Sets                | No           | No                        |
| Take Cover                        | No           | No                        |
| Raise Shield                      | No           | No                        |

- Count eligible committed attacks including misses and critical failures. Use the current penalty before incrementing. AP spent never determines the increment.
- Changing targets and non-attack spells preserve the counter. Off-turn reactions normally neither incur nor advance MAP. Multi-roll spells must specify counting explicitly. Empowerment leaves the original behavior intact.
- The character shares one counter across weapons, sets and [applicable spell attacks](casting.md#multiple-attack-penalties). Movement, switching, draws, drops and retrievals neither advance nor reset it. Preserve existing spell exceptions, including saves, automatic hits and healing.
- Reset the attack counter at the beginning of each character's turn.
- Apply the penalty exactly once. The table shows signed adjustments. When subtracting the penalty in the attack formula, use its magnitude (normally 0, 5, or 10). Apply the [Flurry exception](../../classes/RANGER.md#hunting-specialization) to weapon attacks against the Ranger’s own hunted prey.

Use the counter before each roll. Basic attacks consume one slot. The examples
show signed adjustments in roll order, including ability accuracy and excluding
ordinary character bonuses. Assume no adjacent threat at each ranged shot. Movement and defensive actions make no attack roll.

| Action Sequence                            | AP  | Attack Penalties   |
| ------------------------------------------ | --- | ------------------ |
| Basic Attack + Basic Attack + Basic Attack | 3   | 0, -5, -10         |
| Basic Attack + Fire Bolt                   | 3   | 0, -5              |
| Fire Bolt + Basic Attack                   | 3   | 0, -5              |
| Basic Attack + Sacred Flame                | 3   | 0, None            |
| Sacred Flame + Basic Attack                | 3   | None, 0            |
| Move + Fire Bolt                           | 3   | None, 0            |
| Fire Bolt + Take Cover                     | 3   | 0, None            |
| Power Attack + Basic Attack                | 3   | 0, -10             |
| Basic Attack + Power Attack                | 3   | 0, -5              |
| Aimed Shot + Basic Attack                  | 3   | +2 accuracy, -5    |
| Basic Attack + Aimed Shot                  | 3   | 0, -3 net accuracy |
| Basic Attack + Chromatic Orb               | 3   | 0, -5              |
| Basic Attack + Burning Hands               | 3   | 0, None            |
| Empowered Fire Bolt                        | 3   | 0                  |
| Move + Acid Splash                         | 3   | None, None         |

Move then Power Attack uses the current MAP. Move then Aimed Shot or Aimed Shot then Take Cover includes +2 accuracy on the shot. These examples assume legal abilities and targets and exclude cover and other situational effects.

| Three-AP sequence                                    | Attack adjustments                             |
| ---------------------------------------------------- | ---------------------------------------------- |
| Longbow attack → Switch to longsword → Melee attack  | 0, -5                                          |
| Longsword attack → Switch to longbow → Ranged attack | 0, -5 if no longer threatened, otherwise 0, -7 |
| Switch to greatsword → Power Attack                  | 0, consumes two slots                          |
| Switch to longbow → Aimed Shot                       | +2 before adjacency and other modifiers        |

## Degrees of Success

Use the final attack total and effective AC to determine the initial degree of success.

- Critical Success — `Result >= AC + 10`
- Success — `Result >= AC and < AC + 10`
- Failure — `Result > AC - 10 and < AC`
- Critical Failure — `Result <= AC - 10`

Apply natural dice adjustments to the initial degree.

- Natural 20 improves the result by one degree.
- Natural 1 reduces the result by one degree.
- Clamp the result between Critical Failure and Critical Success.

## Weapon Mastery

| Character Level | Power Tier | Bonus Damage |
| --------------- | ---------- | ------------ |
| 1–4             | 1          | None         |
| 5–10            | 2          | +1d4         |
| 11–16           | 3          | +2d4         |
| 17–20           | 4          | +3d4         |

Full mastery adds `power tier − 1` d4s once on each successful eligible melee or ranged weapon attack. Require proficiency unless explicitly waived. Use the primary weapon damage type unless overridden. Never repeat the bonus on secondary components or apply it to spells, cantrips or healing. It grants no AP, extra attacks, accuracy, range, MAP reduction or switching cost changes.

| Class   | Mastery Progression                            |
| ------- | ---------------------------------------------- |
| Fighter | Full                                           |
| Ranger  | Full                                           |
| Rogue   | Full, subject to future Sneak Attack balancing |
| Paladin | Partial                                        |
| Cleric  | Limited                                        |
| Wizard  | None                                           |

Only full progression has numeric values. Partial and limited schedules remain open.

`Weapon damage = base weapon dice + relevant modifier + mastery + equipment bonuses + ability bonuses`

Minimum successful damage is 1. Double the total including mastery on critical success. Power Attack adds exactly one base weapon die to this formula. Aimed Shot uses ordinary eligible damage.

### Longsword and longbow

With full mastery and a fixed +3 STR for the longsword or +3 DEX for the longbow, both have the same successful damage.

| Character Level | Damage        | Average Damage |
| --------------- | ------------- | -------------- |
| 1–4             | 1d8 + 3       | 7.5            |
| 5–10            | 1d8 + 1d4 + 3 | 10             |
| 11–16           | 1d8 + 2d4 + 3 | 12.5           |
| 17–20           | 1d8 + 3d4 + 3 | 15             |

### Longsword Power Attack

| Character Level | Basic Attack  | Power Attack  |
| --------------- | ------------- | ------------- |
| 1–4             | 1d8 + 3       | 2d8 + 3       |
| 5–10            | 1d8 + 1d4 + 3 | 2d8 + 1d4 + 3 |
| 11–16           | 1d8 + 2d4 + 3 | 2d8 + 2d4 + 3 |
| 17–20           | 1d8 + 3d4 + 3 | 2d8 + 3d4 + 3 |

### Greatsword Power Attack

| Character Level | Basic Attack    | Power Attack    |
| --------------- | --------------- | --------------- |
| 1–4             | 2d6 + STR       | 3d6 + STR       |
| 5–10            | 2d6 + 1d4 + STR | 3d6 + 1d4 + STR |
| 11–16           | 2d6 + 2d4 + STR | 3d6 + 2d4 + STR |
| 17–20           | 2d6 + 3d4 + STR | 3d6 + 3d4 + STR |

## Combat Balance Reference

### Level 1 damage comparison

Assume +3 weapon modifiers and no magical bonuses. Compare successful hits or full save damage before criticals, resistance and situational effects. These averages do not predict equal effectiveness.

| Ability                 | AP  | MP  | Damage | Average |
| ----------------------- | --- | --- | ------ | ------- |
| Longsword Attack        | 1   | 0   | 1d8+3  | 7.5     |
| Longbow Attack          | 1   | 0   | 1d8+3  | 7.5     |
| Power Attack            | 2   | 0   | 2d8+3  | 12      |
| Aimed Shot              | 2   | 0   | 1d8+3  | 7.5     |
| Fire Bolt               | 2   | 0   | 2d6    | 7       |
| Empowered Fire Bolt     | 3   | 0   | 3d6    | 10.5    |
| Sacred Flame            | 2   | 0   | 2d4    | 5       |
| Divine Bolt             | 2   | 0   | 2d6    | 7       |
| Chromatic Orb           | 2   | 3   | 3d8    | 13.5    |
| Empowered Chromatic Orb | 3   | 3   | 4d8    | 18      |
| Arcane Blast            | 3   | 4   | 4d8    | 18      |
| Inflict Wounds          | 2   | 3   | 3d10   | 16.5    |

### Damage progression comparison

Keep the same +3 and full longsword mastery across tiers.

| Level | Longsword | Power Attack | Fire Bolt | Empowered Fire Bolt |
| ----- | --------- | ------------ | --------- | ------------------- |
| 1     | 7.5       | 12           | 7         | 10.5                |
| 5     | 10        | 14.5         | 10.5      | 14                  |
| 11    | 12.5      | 17           | 14        | 17.5                |
| 17    | 15        | 19.5         | 17.5      | 21                  |

Evaluate expected damage per AP and turn with hit and critical probabilities, saves, MAP, mana efficiency across both rest types, area coverage, positioning, range, defensive utility, secondary effects and survivability. Review Arcane Blast against Empowered Chromatic Orb (same base average at higher MP) and Poison Spray against Fire Bolt (same dice but different range, saves and MAP) before changing balance.

## Damage

Before mastery and bonuses, default melee weapon damage is `1d8 + STR modifier`. Default ranged weapon
damage is `base weapon damage dice + DEX modifier`. Keep weapon-specific damage
attributes, die types and base die counts configurable.

- Successful attacks deal normal damage.
- Critical successes deal double total damage.
- Failures and critical failures deal no damage.
- Minimum damage on a successful attack is 1.
- Weapon damage dice must be configurable.
- HP cannot fall below zero.
- Defeated characters are removed from active combat and release their occupied hex.
