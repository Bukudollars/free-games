# Terrain, cover and resolution

## Terrain and Obstacle Data

Keep logical terrain data separate from rendering. Model the following properties
or existing equivalents. Movement blocking and LOS blocking are independent.

- Movement and visibility use `isWalkable`, `blocksMovement` and `blocksLineOfSight`.
- Cover uses `coverType`, `providesTakeCover`, `allowsAdjacentFireOver`, `coverHeight`
  and `protectedEdges`. Support `isDestructible` for terrain changes.

| Object           | Blocks Movement | Blocks LOS | Cover   |
| ---------------- | --------------- | ---------- | ------- |
| Open ground      | No              | No         | None    |
| Low crate        | Yes             | No         | Partial |
| Low wall         | Yes             | No         | Partial |
| Living character | Yes             | No         | Partial |
| Large rock       | Yes             | No         | Heavy   |
| Solid wall       | Yes             | Yes        | Full    |
| Closed door      | Yes             | Yes        | Full    |
| Open door        | No              | No         | None    |

## Line of Sight (LOS)

Use only the authoritative logical grid. Babylon.js raycasts, mesh geometry,
animation poses and decoration cannot establish legality. Camera angle and frame
rate must never affect results.

1. Trace center to center in axial or cube coordinates. Use a documented
   supercover traversal including every intersected hex, both sides of a
   boundary and all cells touching a crossed corner. Keep geometry symmetric
   under reversal except for explicit directional gameplay rules.
2. Evaluate terrain, obstacles, directional barriers and living occupants.
   Exclude the source and target hexes from intervening character checks.
   Evaluate crossed edges when using edge-based cover.
3. Use full base cover for any solid obstruction blocking the line.
   Otherwise retain the strongest applicable cover, including its source
   and direction for Take Cover.

An attacker firing over adjacent qualifying low terrain ignores that object
only. This exception never removes intervening characters, full cover or
farther obstacles. Heavy terrain does not qualify automatically.

| Firing line from attacker A to target T | Result                                    |
| --------------------------------------- | ----------------------------------------- |
| `A - . - . - T`                         | None on open terrain                      |
| `A - . - C - T`                         | Partial from a low crate                  |
| `A - C - . - T`                         | None when firing over that adjacent crate |
| `A - . - F - T`                         | Partial from a living friendly character  |
| `A - . - H - T`                         | Heavy from a substantial obstacle         |
| `A - . - W - T`                         | Full from a solid wall, attack prohibited |

## Directional Cover

Recalculate cover for each attacker and target, including after movement or
terrain changes. Apply identical rules to both sides. Use the strongest
applicable source only. After terrain, intervening characters and Take Cover,
shift the defender’s cover by **defender elevation − attacker elevation** for
hostile direct attacks. Use the proposed attack hex for previews. Each level
moves one stage along **none → partial → heavy → full**, stopping at either end.
For example, two levels uphill turn none into heavy. Shooting one level downhill
turns full into heavy, even across a solid obstacle. Only the final full stage
blocks targeting. Apply melee and feat exceptions to the resulting stage.
This elevation rule extends the [cover reference](https://2e.aonprd.com/Rules.aspx?ID=2372).
Area geometry and non-attack visibility still use physical barriers.

| Cover Type | Basic Ranged Attack | Aimed Shot         |
| ---------- | ------------------- | ------------------ |
| None       | +0 AC               | +0 AC, +2 accuracy |
| Partial    | +2 AC               | +0 AC, +2 accuracy |
| Heavy      | +4 AC               | +4 AC, +2 accuracy |
| Take Cover | +4 AC               | +4 AC, +2 accuracy |
| Full       | Blocked             | Blocked            |

The Take Cover row applies only across the protected source. None, partial and
heavy permit direct targeting subject to normal validation. Clear firing lanes
give no bonus. Low walls, crates, barricades, low fences, explicitly designated
objects and intervening living characters of either side provide partial cover.
Defeated characters provide none. Large rocks, thick trunks, substantial
barricades and partially exposed building corners can give heavy cover.

Solid walls, closed doors, solid buildings, sight-blocking cliffs and explicit
LOS blockers give full base cover. If it remains full, reject direct targeting, including ranged shots
and melee through solid barriers, before rolling. No accuracy bonus or critical
success bypasses full cover.

`Effective AC = base AC + applicable cover bonus + other valid defensive modifiers`

Partial and heavy bonuses apply against ranged attacks. Adjacent melee ignores
both. Apply cover once to AC before determining success and critical success.
Never also penalize the roll or reduce damage after a hit.

### Take Cover

Adapt [Pathfinder cover](https://2e.aonprd.com/Rules.aspx?ID=459). Spend 1 AP
while adjacent to qualifying partial terrain cover. Open ground, another
character, heavy cover and full cover cannot qualify. Do not stack or repeat
while active. Track the qualifying terrain object or protected hex edge.

Upgrade that source from +2 to +4 AC only for incoming attacks crossing it.
Replace the original bonus. Resolve this upgrade before Aimed Shot ignores
partial cover. The enhanced source counts as heavy and can never grant full
cover. Exposed directions receive no benefit.

End protection on changing hexes (including forced movement), committing an
attack, starting the next turn, losing the qualifying terrain or being defeated.
Damage and weapon switches alone do not end it. Changing shields neither grants nor removes terrain cover. Evaluate direction normally after a switch. Committing an attack still ends protection. Include passive shield AC once in base AC, terrain once in effective AC and adjacency once on the attacker’s roll.

For example, a ranger can spend 2 AP on Aimed Shot and 1 AP on Take Cover.
A return shot through the protected terrain faces heavy cover. A shot from
an exposed direction receives no additional modifier.

## Attack Resolution Order

1. Validate the active character and turn.
2. Validate available action points.
3. Validate weapon and ability requirements.
4. Validate the target and hostility.
5. Validate attack range.
6. Calculate line of sight.
7. Reject attacks blocked by full cover.
8. Determine applicable cover.
9. Apply any relevant Take Cover upgrades.
10. Apply ability-specific cover exceptions.
11. Calculate effective target AC.
12. Calculate the current multiple attack penalty.
13. Apply the relevant attribute, applicable proficiency, ability accuracy, [adjacent hostile penalty](attacks.md#ranged-attacks-in-melee) and other modifiers exactly once.
14. Commit the action and consume AP.
15. Remove the attacker's Take Cover state if applicable.
16. Roll the attack.
17. Resolve the four degrees of success.
18. Apply natural 20 or natural 1 adjustments.
19. Calculate and apply damage.
20. Update the attack counter according to the ability.
21. Resolve defeat and occupancy changes.
22. Update the combat log and presentation.
23. Check victory and defeat conditions.
24. Advance the turn when appropriate.

Invalid or cancelled actions must never consume AP, remove defensive states, increment attack counters, or roll combat dice.
