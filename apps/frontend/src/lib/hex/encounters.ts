import type { ClassId } from "./classes";
import type { Rules } from "./config";
import type { MonsterId } from "./monsters";

export type Wave = 1 | 2;
type Spawn = { cell: [number, number] } & (
  | { player: true; classId: ClassId }
  | { player: false; monsterId: MonsterId }
);

// Each occurrence is a separate combatant. Preserve deployment order for seeded initiative.
export function formation(
  ...enemies: [monster: MonsterId, column: number, row: number][]
): Spawn[] {
  return [
    { player: true, classId: "fighter", cell: [2, 5] },
    ...enemies.map(
      ([monsterId, col, row]): Spawn => ({ player: false, monsterId, cell: [col, row] }),
    ),
    { player: true, classId: "wizard", cell: [2, 7] },
    { player: true, classId: "ranger", cell: [3, 3] },
    { player: true, classId: "cleric", cell: [3, 9] },
  ];
}

// An even border preserves stagger parity when centering the formation.
export const battlefieldBorder = 4;
export function battlefieldCell(column: number, row: number): [number, number] {
  return [column + battlefieldBorder, row + battlefieldBorder];
}
function centered(spawns: Spawn[]): Spawn[] {
  return spawns.map((spawn) => ({ ...spawn, cell: battlefieldCell(...spawn.cell) }));
}

export const waves: Record<Wave, Spawn[]> = {
  1: centered([
    ...formation(["imp", 8, 8], ["brute", 10, 4]),
    { player: false, monsterId: "imp", cell: [9, 2] },
    { player: false, monsterId: "brute", cell: [10, 9] },
  ]),
  2: centered([
    ...formation(["imp", 9, 5], ["brute", 6, 8]),
    { player: false, monsterId: "imp", cell: [9, 9] },
    { player: false, monsterId: "brute", cell: [7, 2] },
  ]),
};

export function roster(config: Rules, wave: Wave) {
  const entries = config.waves[wave];
  if (!entries.some((s) => s.player) || !entries.some((s) => !s.player))
    throw Error("Each wave requires heroes and monsters.");
  const counts = new Map<string, number>();
  const slots = entries.map((spawn) => {
    const key = spawn.player ? `hero:${spawn.classId}` : `monster:${spawn.monsterId}`;
    const ordinal = (counts.get(key) ?? 0) + 1;
    counts.set(key, ordinal);
    return { spawn, key, ordinal };
  });
  return slots.map(({ spawn, key, ordinal }) => {
    const definition = spawn.player
      ? config.classes[spawn.classId]
      : config.monsters[spawn.monsterId];
    const model = spawn.player ? spawn.classId : config.monsters[spawn.monsterId].model;
    return {
      spawn,
      model,
      instanceKey: `${key}:${ordinal}`,
      name: counts.get(key) === 1 ? definition.name : `${definition.name} ${ordinal}`,
    };
  });
}
export type Slot = ReturnType<typeof roster>[number];
