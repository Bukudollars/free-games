# Spell controls and previews

## Magic User Interface

### Caster HUD

- Current and maximum HP.
- Current and maximum mana.
- Remaining AP.
- Spell attack bonus.
- Spell save DC.
- Active magical effects.
- Available [reactions](../../COMBAT_RULES.md#reactions) in Party details.

Mana should have a visually distinct resource bar.

Update the mana display immediately when mana is spent or restored.

Show actual MP gained in the [rest summary](../../REST_RULES.md#rest-user-interface).

### Spellbook

Display all learned spells.

Provide the following filters.

- Cantrip.
- Spell level.
- Offensive.
- Defensive.
- Battlefield control.
- Utility.
- Damage type.
- Mana cost.
- Action cost.

Show active counts and limits for each rank in preparation.

### Spell Hotbar

- Allow players to assign learned spells to a customizable hotbar.
- Hotbar changes consume no AP or mana.
- Removing a spell from the hotbar does not remove spell knowledge.
- The spellbook can display inactive spells for inspection.
- Grey out unavailable spells.
- Display why a spell cannot currently be cast.

### Modifier Controls

Offer only the caster's eligible class modifiers. Show the active modifier, revised AP and MP costs, dice, expected damage or healing and other affected properties. Disable unaffordable choices and explain why.

#Both modifiers cost +1 AP and +0 MP with a total ceiling of 3 AP. Apply one extra primary die after scaling. Each example costs 2 AP normally or 3 AP modified. Accuracy, DC and MAP behavior stay unchanged.

### Empowered Spell

Eligible Wizard damage gains one die. Fire Bolt costs zero MP.

| Character Level | Normal Fire Bolt | Empowered Fire Bolt |
| --------------- | ---------------- | ------------------- |
| 1–4             | 2d6              | 3d6                 |
| 5–10            | 3d6              | 4d6                 |
| 11–16           | 4d6              | 5d6                 |
| 17–20           | 5d6              | 6d6                 |

| Chromatic Orb Rank | Mana | Normal Damage | Empowered Damage |
| ------------------ | ---- | ------------- | ---------------- |
| 1                  | 3    | 3d8           | 4d8              |
| 2                  | 5    | 4d8           | 5d8              |
| 3                  | 8    | 5d8           | 6d8              |
| 4                  | 12   | 6d8           | 7d8              |
| 5                  | 17   | 7d8           | 8d8              |

### Divine Grace

Eligible Cleric direct healing gains one die. Exclude temporary HP and individual ongoing ticks. These examples assume WIS +3.

| Cure Wounds Rank | Mana | Normal Healing | Divine Grace |
| ---------------- | ---- | -------------- | ------------ |
| 1                | 3    | 1d8 + 3        | 2d8 + 3      |
| 2                | 5    | 2d8 + 3        | 3d8 + 3      |
| 3                | 8    | 3d8 + 3        | 4d8 + 3      |
| 4                | 12   | 4d8 + 3        | 5d8 + 3      |
| 5                | 17   | 5d8 + 3        | 6d8 + 3      |

## Spell Targeting Preview

Show the following details when applicable.

- Spell name.
- Spell level.
- AP cost.
- Mana cost.
- Remaining mana after casting.
- Range.
- Damage or healing dice.
- Damage type.
- Area of effect.
- Spell attack modifier.
- Saving throw attribute.
- Spell save DC.
- Hit probability.
- Critical hit probability.
- Applicable cover.
- Affected targets.
- Status effects.
- Effect duration.

Previews must use the same gameplay calculations as actual spell resolution.

Previews must never consume resources or random numbers.

## Spell Rank Selection

Offer the original rank and unlocked, defined higher ranks. Show each price and benefit. Disable unaffordable options. Remember the last selection where helpful while requiring clear selection before any extra MP spend. Update the [preview](combat-ui.md#damage-preview) immediately without extra confirmation dialogs.
