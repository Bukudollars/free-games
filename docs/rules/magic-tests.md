# Spell verification

## Testing Requirements

Cover the following cases when implementing magic.

### Mana

Use these regression cases at +3 with no bonuses.

| Class Level | Expected Maximum Mana |
| ----------- | --------------------- |
| 1           | 9                     |
| 2           | 12                    |
| 3           | 15                    |
| 5           | 21                    |
| 10          | 36                    |
| 15          | 51                    |
| 20          | 66                    |

- Check level 1 modifiers +2, +3, +4 and +5 against 8, 9, 10 and 11 MP. A change from +3 to +4 adds exactly 1 capacity at any level. Gaining a level at fixed modifier adds exactly 3.
- Verify equipment bonuses, clamping on removal and no free MP from repeated swaps, leveling or stat recalculation. Check both bounds, including zero.
- Verify unchanged spell prices, overrides, unlocks, upcasting prices, cantrip AP and damage progression. Empowered Spell and Divine Grace add no MP cost. Channel Divinity works at zero MP with a charge and valid target.
- Spellcasting modifier changes.
- Level-up mana progression.
- Spell-specific mana costs.
- Insufficient mana.
- Zero-mana cantrip casting.
- Maximum mana limits.
- Invalid casts consuming no mana.

### Mana Recovery Tests

- Verify short-rest gains of 4, 7 and 10 MP from empty pools of 9, 15 and 21. At 7/9 gain only 2. A long rest fills the pool.

- Full MP on a fresh session and carryover into subsequent encounters.
- Mana remaining unchanged between normal turns.
- Mana remaining unchanged between rounds.
- Individual enemy defeats not restoring mana.
- Wave completion alone granting no MP. Verify partial short-rest and full long-rest gains.
- Rest resolution finishing before the next wave without a second refill on entry or equipment changes.
- Duplicate wave completion events not triggering duplicate recovery.
- Mana recovery respecting current maximum mana.
- Mana recovery not unintentionally restoring HP.
- Mana recovery not unintentionally removing conditions.

### Spell Knowledge

- Starting spell selection.
- Learning new spells.
- Preventing duplicate spells.
- Spell level restrictions.
- External spell acquisition.
- Access to prepared cantrips and leveled spells.
- Hotbar changes preserving spell knowledge.

### Spell Combat

- Spell attack calculations.
- Spell save DC calculations.
- Multiple attack penalties.
- All four degrees of success.
- Natural 20 and natural 1 adjustments.
- Critical spell damage.
- Saving throw damage calculations.
- Automatic-hit spells.
- Cover and line-of-sight restrictions.
- Area-of-effect targeting.
- Resource consumption on misses.
- Invalid casts consuming no resources.

### Modifier Tests

Verify class access, eligibility, mutual exclusion, final resource costs, AP limits and preview accuracy. Check that properties outside a modifier's scope remain unchanged.

### Verify Cantrips

- Damaging cantrips costing 2 AP.
- Utility cantrips costing 1 AP.
- Support cantrips costing 1 AP.
- Zero mana consumption.
- Correct d4 and d6 scaling.
- Correct damage at all power tier boundaries.
- Automatic scaling without spending mana.
- No cantrip upcasting through normal spell ranks.
- Correct empowered cantrip damage.
- Correct scaling against injured Toll the Dead targets.

### Verify Spell Upcasting

- Minimum spell rank validation.
- Maximum unlocked spell rank validation.
- Insufficient mana.
- Correct selected-rank mana cost.
- No double charging of mana.
- Correct additional damage dice.
- Correct additional healing dice.
- Correct interaction with Empowered Spell.
- Correct interaction with Divine Grace.
- Spells without upcasting definitions remaining unaffected.
- Original-rank casting remaining available.
- Invalid or cancelled upcasting consuming no resources.
