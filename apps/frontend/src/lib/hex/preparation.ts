import type { Character } from "./character";
import type { ClassId } from "./classes";
import type { Rules } from "./config";
import type { SpellId } from "./spells";

// 2014 SRD Wizard and Cleric slot progression. Each entry is the class
// level at which one more spell of that rank can be selected.
const fullCaster = [
  [1, 1, 1, 4, 10], // Rank zero uses the Cantrips Known column.
  [1, 1, 2, 3],
  [3, 3, 4],
  [5, 5, 6],
  [7, 7, 8],
  [9, 10, 18],
  [11, 19],
  [13, 20],
  [15],
  [17],
];
const progression: Partial<Record<ClassId, number[][]>> = {
  wizard: fullCaster,
  cleric: fullCaster,
};

export function activeLimit(unit: Pick<Character, "level" | "classId">, rank: number) {
  const row = unit.classId && progression[unit.classId];
  return row?.[rank]?.filter((level) => level <= unit.level).length ?? 0;
}

export function loadout(unit: Character, rules: Rules, selections?: readonly SpellId[]) {
  const used = new Map<number, number>();
  return unit.knownSpellIds.filter((id) => {
    const rank = rules.spells[id].level;
    if (selections && !selections.includes(id)) return false;
    const count = used.get(rank) ?? 0;
    if (count >= activeLimit(unit, rank)) return false;
    used.set(rank, count + 1);
    return true;
  });
}
