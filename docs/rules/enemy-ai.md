# Enemy AI

Apply the same validation, action costs, movement, penalties, LOS and cover
rules to enemies. Never attack through full cover or grant hidden exceptions.
Use the acting monster’s current Intelligence score. Emergency potions and healing allies at or below half HP take priority at all scores.

Each enemy keeps its own observations for the encounter. Intelligence changes how it uses evidence. It does not change aggression, morale, goals, difficulty or combat modifiers. The thresholds and behavioral weights live in `rules.ai`.

| INT               | Behavior                                                                                                                                                                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–3 · Instinct    | Keep attacking the current target while a familiar attack can reach it. Otherwise use the first legal feat, spell or basic attack, preferring the nearest target. Remember the target without recording outcomes.                                                                                        |
| 4–7 · Recognition | Track frustration per target over the last four attempts. Each miss adds one, a hit relieves one, and observations expire after two rounds. At three, favor another immediately available target. At four, also move toward a reachable alternative. Fall back to the usual action if none is available. |
| 8–11 · Adaptation | Keep successes and failures by target and action throughout the encounter. Compare familiar actions by observed effectiveness, visible armor category and shield, threat, cover, AP, MP and attack penalties. Allow for basic follow-up attacks. Repeated unlucky misses can discourage a good tactic.   |
| 12–15 · Inference | Estimate AC and confidence from visible gear and personal attack evidence. Compare hit and critical chances, expected damage, resource costs and positioning across affordable action sequences. Reassess after each command.                                                                            |

INT 16+ has no separate behavior yet. It falls back to Inference.

A blocked attack still counts as a hit for frustration and AC inference. Adaptation also remembers whether the attack dealt damage. Saving throws and automatic hits provide outcome feedback only. No tier can inspect a hero’s true AC, attributes or damage defenses.

Inference starts with the equipped armor value (or base AC) and active shield. A normal hit puts an upper bound on AC and a miss puts a lower bound on it. Use the final attack total, including situational penalties and bonuses. Remove visible cover, Raise Shield, Shield of Faith and equipment contributions before storing the bounds, then apply current conditions when planning. Ignore natural 1 and 20 for bounds because degree shifts can change the result. Misses at totals of 6, 8 and 9 provide much weaker evidence for high AC than misses at 18, 20 and 21.

The planner examines one approach per target and attack range. Inference explores offensive follow-ups against that target from the chosen position, tracking AP, MP and attack penalties. Prefer shorter paths on equal scores, then stable turn order and ability order. Planning consumes no random draws. Leaving reach can trigger [Reactive Strike](../../classes/FIGHTER.md#baseline-abilities). If no attack fits, approach the nearest reachable hero.

Tactical considerations include the following.

- Remaining AP, current attack penalty, LOS, target cover and expected damage.
- Power Attack versus repeated basic attacks and Aimed Shot versus basic shots.
- Movement to improve angles, avoid obstacles or flank protected targets.
- Take Cover when eligible with enough AP remaining.

Compare switching with movement using target distance, reach, ranged threats, melee positioning, shield benefits, cover, expected damage and AP left for useful follow-up actions. Require ownership, legal combinations and the same proficiency checks as players. No hidden bonuses, counter resets or free switches without an explicit ability. Avoid switching back and forth without progress.

End the turn when no useful legal action remains. Prevent infinite decision loops.

## Encounter memory

Each wave starts with empty RAM for enemy observations. Planning reads existing memory without allocating entries or scanning the combat log. The first observed outcome creates the acting enemy’s focus. Recognition adds a bounded recent history. Adaptation allocates action summaries only for observed targets and actions. Inference adds defensive bounds only when a roll supplies evidence.

Live play processes one newly committed outcome at a time. The outcome records the enemy’s tier at that moment so later changes in Intelligence do not change the interpretation of past events. Victory and defeat release all encounter memory, including defeated units’ records. The log remains available for display.

`serializeEnemyMemory` writes a deterministic JSON snapshot by unit and target ID, sorting action keys and preserving recent attack order. Unknown bounds are omitted. Explicit `replayEnemyMemory` clears existing memory and applies the selected wave’s events in order using the same rules as live play. Replay through a result yields empty memory. Replay a prefix to inspect an earlier decision.

## Plaintext combat log

`CombatManager.log` contains JSON Lines. Join its entries with a newline to export the log. Every line carries a stable `kind`, `wave`, `round` and a readable `message`. Round zero covers setup. The UI uses cached messages, so rendering never reparses the history.

```text
{"kind":"outcome","wave":1,"round":2,"message":"Imp missed Fighter","outcome":{"actor":1,"tier":"inference","target":0,"action":"attack","damage":0,"attempt":{"hit":false,"roll":16,"total":18,"cover":2,"protection":18}}}
```

Each resolved attack, save or missile allocation produces one outcome per target. Damage includes mitigation. Only attack rolls include `attempt`. Its `protection` captures visible equipment and temporary bonuses at the time of the roll, separate from cover.

Enemy memory parses each new outcome once, using wave-local unit IDs and structured fields. The display message may contain actual AC and is never used as evidence. Replaying the lines in order with the same wave roster and rules reconstructs the observations. Earlier waves remain visible without teaching new enemies.
