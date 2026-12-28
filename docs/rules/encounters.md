# Encounters

## Monsters and Wave Formations

The 20×20 arena centers the original 12×12 formation and terrain with a four-hex border on each side. Both waves use the same offset for every combatant. The outer lanes have additional crates and rocks for cover.

Both waves deploy two Imps and two Brutes. Each monster occupies its own tile and rolls initiative independently.

Define each monster once in [monsters.ts](../../apps/frontend/src/lib/hex/monsters.ts). Give it a name, model, base HP and six attributes. Specify natural armor, speed and maximum MP where needed. Apply Constitution to base HP before the existing second-wave multiplier. Natural armor adds to the normal AC calculation.

An optional class supplies equipment, a casting attribute, class resources, spells and feats. The monster keeps its own stats, model and enemy allegiance. Explicit spell or feat ID lists replace the corresponding class defaults. An empty list clears that grant. Classless monsters can also use registered spells and feats. Provide a casting attribute for any spellcaster. Respect weapon compatibility and normal action costs.

Edit [encounters.ts](../../apps/frontend/src/lib/hex/encounters.ts) to place monsters by registry ID, column and row. For example, a wave with two Imps and one Brute can use this formation.

```ts
formation(["imp", 8, 8], ["imp", 10, 4], ["brute", 10, 6]);
```

Use distinct walkable cells. Each occurrence rolls initiative and owns its tile, HP, MP, AP, charges, penalties, effects and animation state. Duplicate names receive numbers in placement order. Defeating one copy only releases its own tile. Only heroes gain victory levels and carry their selected equipment forward. Changing enemy counts or order must preserve hero identity.

See [Enemy AI](enemy-ai.md) for Intelligence tiers, targeting and turn planning.
