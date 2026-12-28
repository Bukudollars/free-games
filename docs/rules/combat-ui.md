# Combat interface and previews

## Combat Presentation

Use Babylon.js for 3D rendering and GLB character models. Each elevation level rises one hex width (flat to flat). Ladders stand vertically against the cliff face.

Support the animation mappings `Idle`, `Walk`, `Attack1`, `Attack2`, `Hit`, and `Death`.

- Use Babylon.js `AnimationGroup` objects.
- Alternate between available attack animations.
- Rotate characters toward their attack target.
- Prevent overlapping actions and duplicate input.
- Gameplay calculations must remain independent of animation playback.
- Missing animations must never prevent combat from progressing.

Attach active equipment to appropriate Babylon.js GLB hand bones or attachment points. Show active shields, hide or stow inactive weapons and select matching idle, melee, ranged and two-handed animations. Draw and sheath clips are optional. Missing models or animations cannot block combat or switches. Playback duration never determines AP cost. Cosmetic meshes confer no bonuses and cannot determine range, damage or occupancy.

## Battlefield view

- Fill the battlefield panel at every aspect ratio. Fit the entire grid at 100% zoom and extend the decorative plaza past the camera edges. Only grid hexes accept game actions.

- Scroll or pinch to zoom from 100% to 400% around the pointer or pinch center. Drag to pan while zoomed in. A drag or pinch never selects a hex.
- Click the selected **Move** button or press **1** to deselect it. Camera-only mode hides movement previews and ignores board clicks until you choose an action.
- Use the side controls to zoom or fit the board. With the grid focused, use **+** and **−** to zoom, **Shift + arrows** to pan and **0** to fit.
- Camera changes preserve pending actions and cost no AP. Restarting or starting a wave fits the whole battlefield.

## Grid Highlighting

- White — Hovered hex.
- Yellow — Selected character.
- Blue — Keep all tiles reachable with 1 AP highlighted while the player can move outside camera-only mode, including during targeting, action previews and after cancellation. Path highlights take priority.
- Red — Valid attack targets.
- Preview the full path and total AP cost on hover or keyboard focus, including destinations beyond the blue area. Select a destination to open the action menu. Confirm Move once to travel the entire route. Shift+click and Shift+Enter bypass confirmation only for blue 1 AP moves. Show required and remaining AP for unaffordable routes.
- Right-click or Escape cancels the current selection.

## Combat Interface

The combat HUD should provide the following information and controls.

- Active character name.
- Current and maximum HP.
- Three AP indicators by default, reflecting explicit changes to the AP allowance.
- Available actions.
- Initiative order.
- End Turn button.
- Combat log.
- Dice roll breakdowns.
- Damage results.
- Victory and defeat notifications.

For ranged targeting, preview LOS and mark blocked lines. Show the applicable
cover category, directional indicators where practical, a partial shield for
partial cover, a full shield for heavy cover and a blocked symbol for full
cover. Identify modifiers ignored by Aimed Shot. Highlight eligible Take Cover
terrain and show active protection on characters.

Before committing any attack, show the following information.

- Target name, HP, base AC, cover category, cover bonus and effective AC.
- Attribute, applicable proficiency, ability modifiers, multiple attack penalty, adjacent hostile penalty and final modifier. A threatened second longbow attack with DEX +3 and proficiency +2 shows `+3 + 2 − 5 − 2 = −2`. Show cover separately in target AC.
- Hit probability including critical successes, separate critical hit probability,
  damage range and total AP cost.

Share calculation logic with resolution. Evaluate all 20 possible d20 faces
without consuming randomness, using the same four degrees and natural adjustments.

### Weapon switching controls

Display both sets with weapon icons, main hand and off hand. Highlight the active set. Show switch cost, current damage, attack bonus, range, AC, proficiency and available weapon abilities. Offer **X** by default, a clickable switch button and direct selection of either set. Disable invalid choices, explain why and block duplicate input during resolution.

Before confirmation, compare names, damage dice, attack bonus, range or reach, AC, shield bonus, proficiency, gained and lost abilities, cost and remaining AP without changing state. For example, a proficient STR 16 Fighter with 3 AP and no temporary effects sees the following preview.

| Switch for 1 AP      | Longsword and shield | Greatsword  |
| -------------------- | -------------------- | ----------- |
| Damage               | 1d8 + 3              | 2d6 + 3     |
| AC                   | 18                   | 16          |
| Passive shield bonus | +2                   | 0           |
| Attack bonus         | +5                   | +5          |
| Reach                | 1                    | 1           |
| Proficient           | Yes                  | Yes         |
| Raise Shield         | Available            | Unavailable |
| AP                   | 3                    | 2           |

## Damage Preview

Highlight legal targets and update the preview immediately as position, target, equipment or [spell rank](magic-ui.md#spell-rank-selection) changes. Show applicable base dice, tier, mastery, cantrip scaling, selected rank, upcast benefit, Empowered Spell or Divine Grace, attributes and equipment. Include MAP, adjacency, cover, final damage or healing expression, hit and critical probabilities, AP and MP costs and remaining balances.

Keep valid 1 AP actions accessible after a damaging cantrip. End automatically at zero AP after resolution. Prevent duplicate inputs and unnecessary switch or confirmation prompts. Use the same simulation for preview and resolution independently of Babylon.js animations.
