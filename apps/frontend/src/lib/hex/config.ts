import type { ArenaConfig } from "./arena";
import { classes } from "./classes";
import type { Terrain } from "./cover";
import { battlefieldBorder, battlefieldCell, waves } from "./encounters";
import { aiDefaults } from "./enemy-memory";
import { equipment } from "./equipment";
import { feats, selfFeats } from "./feats";
import type { Crossing } from "./hex-grid";
import { monsters } from "./monsters";
import { restDefaults } from "./rest-manager";
import { spells } from "./spells";

const low: Terrain = {
  cover: "partial",
  height: 0.52,
  fireOver: true,
  shelter: true,
  destructible: true,
};
const rock: Terrain = { cover: "heavy", height: 1.05 };
const wall: Terrain = { cover: "full", height: 1.6 };
const trench: Terrain = { cover: "none", height: 0.1 };
type Cell = [number, number];
interface Relief {
  levels: [Cell, number][];
  edges: [Cell, Cell, Crossing][];
  stairs: [lower: Cell, step: Cell, upper: Cell][];
}
function arena(columns: number, rows: number, terrain: Record<string, Terrain>) {
  const blocked = Object.keys(terrain).map((key) => key.split(",").map(Number));
  const relief: Relief = { levels: [], edges: [], stairs: [] };
  return { columns, rows, terrain, blocked, relief, arenas: {} as ArenaConfig };
}

export const compactArena = arena(12, 12, {
  "3,4": rock,
  "4,4": low,
  "4,5": low,
  "4,6": low,
  "6,7": low,
  "7,7": rock,
  "7,8": trench,
  "8,4": trench,
  "8,3": rock,
  "2,8": wall,
  "9,7": wall,
});

const battlefield = arena(
  compactArena.columns + 2 * battlefieldBorder,
  compactArena.rows + 2 * battlefieldBorder,
  {
    ...Object.fromEntries(
      compactArena.blocked.map(([x, y]) => [
        battlefieldCell(x, y).join(","),
        compactArena.terrain[`${x},${y}`],
      ]),
    ),
    "5,4": low,
    "9,4": rock,
    "10,4": low,
    "14,3": rock,
    "3,8": rock,
    "4,12": low,
    "16,7": low,
    "16,13": rock,
    "6,15": rock,
    "9,16": low,
    "11,15": rock,
    "14,15": low,
  },
);
battlefield.arenas = {
  1: {
    seed: 174,
    elevationDensity: 0.12,
    maxRamps: 4,
    border: 3,
    obstacles: [
      { count: 7, terrain: low },
      { count: 8, terrain: rock },
    ],
  },
  2: {
    seed: 932,
    border: 3,
    obstacles: [
      { count: 7, terrain: low },
      { count: 8, terrain: rock },
    ],
  },
};
// Northern terrace. Unmarked drops form cliffs.
battlefield.relief.stairs.push(
  [
    [8, 13],
    [8, 14],
    [7, 15],
  ],
  [
    [13, 16],
    [12, 16],
    [11, 16],
  ],
  [
    [11, 18],
    [10, 17],
    [10, 16],
  ],
  [
    [7, 15],
    [8, 15],
    [9, 15],
  ],
);
for (let row = 14; row <= 17; row++)
  for (let col = 7; col <= 12; col++) {
    if (battlefield.relief.stairs.some(([, [x, y]]) => x === col && y === row)) continue;
    const summit = ((col === 9 || col === 10) && row === 15) || (col === 10 && row === 14);
    battlefield.relief.levels.push([[col, row], summit ? 2 : 1]);
  }
battlefield.relief.edges.push(
  [[10, 14], [9, 13], "ladder"],
  [[7, 16], [6, 16], "ladder"],
  [[10, 15], [10, 16], "ladder"],
);
export const rules = {
  ai: aiDefaults,
  ...battlefield,
  radius: 1,
  speed: 6,
  actions: 3,
  moveCost: 1,
  attackCost: 1,
  switchCost: 1,
  feats,
  selfFeats,
  classes,
  waves,
  wavesPerLevel: 2,
  rest: restDefaults,
  monsters,
  mana: {
    baseStartingMana: 6,
    spellcastingModifierContribution: 1,
    manaPerAdditionalClassLevel: 3,
  },
  maxPotionCharges: 1,
  potionCost: 1,
  enemyPotionThreshold: 0.25,
  coverCost: 1,
  coverBonus: { partial: 2, heavy: 4 },
  shieldBlockDie: 6,
  raiseShieldCost: 1,
  raiseShieldBonus: 2,
  range: 1,
  spells,
  equipment,
  adjacentRangedPenalty: 2,
  penalties: [0, 5, 10],
  proficiency: 2,
  proficiencyIncreases: [5, 9, 13, 17],
  powerTierStarts: [1, 5, 11, 17],
  attributeGain: 2,
  attributeCap: 20,
  weaponDie: 8,
  criticalMargin: 10,
  baseAC: 10,
  reinforcementHpMultiplier: 1.5,
  colors: {
    outline: "#c6dcf3",
    hover: "#ffffff",
    selected: "#ffcf32",
    move: "#368cff",
    attack: "#f44050",
    heal: "#36d399",
    path: "#9bdeff",
    blocked: "#141822",
    player: "#fbd268",
    enemy: "#ff606e",
  },
};
export type Rules = typeof rules;
