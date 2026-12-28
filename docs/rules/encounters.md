# Encounters and enemy turns

## Monsters and Wave Formations

Both waves deploy two Imps and two Brutes. Each monster occupies its own tile and rolls initiative independently.

Define each monster once in [monsters.ts](../../apps/frontend/src/lib/hex/monsters.ts). Give it a name, model, base HP and six attributes. Specify natural armor, speed and maximum MP where needed. Apply Constitution to base HP before the existing second-wave multiplier. Natural armor adds to the normal AC calculation.

An optional class supplies equipment, a casting attribute, class resources, spells and feats. The monster keeps its own stats, model and enemy allegiance. Explicit spell or feat ID lists replace the corresponding class defaults. An empty list clears that grant. Classless monsters can also use registered spells and feats. Provide a casting attribute for any spellcaster. Respect weapon compatibility and normal action costs.

Edit [encounters.ts](../../apps/frontend/src/lib/hex/encounters.ts) to place monsters by registry ID, column and row. For example, a wave with two Imps and one Brute can use this formation.

```ts
formation(["imp", 8, 8], ["imp", 10, 4], ["brute", 10, 6]);
```

Use distinct walkable cells. Each occurrence rolls initiative and owns its tile, HP, MP, AP, charges, penalties, effects and animation state. Duplicate names receive numbers in placement order. Defeating one copy only releases its own tile. Only heroes gain victory levels and carry their selected equipment forward. Changing enemy counts or order must preserve hero identity.

## Enemy AI

Apply the same validation, action costs, movement, penalties, LOS and cover
rules to enemies. Never attack through full cover or grant hidden exceptions.
Use the acting monster’s current Intelligence score. Emergency potions and healing allies at or below half HP take priority at all scores.

- **INT 1–3**. Use the first legal offensive feat or spell in definition order, then the first legal basic target. Otherwise approach the nearest reachable hero.
- **INT 4–7**. Follow the same priorities as INT 1–3, but remember the last four attack rolls across turns. After three misses against one target in that window, prefer another foe that can be attacked immediately. After four, also move toward the nearest reachable alternative. Keep attacking the original target if no alternative is available. Blocked hits count as hits.
- **INT 8+**. Prioritize available saving-throw spells, then compare expected damage as described below.

Compare one approach per enemy and attack range. Deduct movement AP, then estimate an opening basic attack, compatible feat or supported single-target spell followed by affordable basic attacks. Weight average damage by hit chance plus critical chance, applying estimated AC and successive attack penalties. Prefer shorter paths on ties. Replan after each command. Leaving reach can trigger [Reactive Strike](../../classes/FIGHTER.md#baseline-abilities). If no attack fits, approach the nearest reachable hero.

For attack and cover decisions, estimate AC from equipped armor (or base AC when unarmored) plus the active shield’s equipment bonus. Ignore Dexterity, natural armor, Raise Shield and magical AC bonuses. Apply visible cover separately. Actual attacks and player previews still use full AC.

Tactical considerations include the following.

- Remaining AP, current attack penalty, LOS, target cover and expected damage.
- Power Attack versus repeated basic attacks and Aimed Shot versus basic shots.
- Movement to improve angles, avoid obstacles or flank protected targets.
- Take Cover when eligible with enough AP remaining.

Compare switching with movement using target distance, reach, ranged threats, melee positioning, shield benefits, cover, expected damage and AP left for useful follow-up actions. Require ownership, legal combinations and the same proficiency checks as players. No hidden bonuses, counter resets or free switches without an explicit ability. Avoid switching back and forth without progress.

End the turn when no useful legal action remains. Prevent infinite decision loops.
