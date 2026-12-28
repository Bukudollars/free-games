import { classes } from "./classes";
import type { Terrain } from "./cover";
import { waves } from "./encounters";
import { aiDefaults } from "./enemy-memory";
import { equipment } from "./equipment";
import { feats, selfFeats } from "./feats";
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
export const rules = {
  ai: aiDefaults,
  columns: 12,
  rows: 12,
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
  terrain: {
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
  } as Record<string, Terrain>,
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
  blocked: [
    [3, 4],
    [4, 4],
    [4, 5],
    [4, 6],
    [6, 7],
    [7, 7],
    [7, 8],
    [8, 4],
    [8, 3],
    [2, 8],
    [9, 7],
  ],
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
