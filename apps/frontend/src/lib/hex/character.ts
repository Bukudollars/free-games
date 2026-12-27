import type { Rules } from "./config";
import type { HexTile } from "./hex-grid";

export type Attributes = {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
};
export const modifier = (score: number) => Math.floor((score - 10) / 2);

export const party = [
  {
    name: "Knight",
    progression: "fighter" as const,
    player: true,
    cell: [2, 5],
    baseHP: 36,
    armor: 3,
    attributes: {
      strength: 18,
      dexterity: 16,
      constitution: 16,
      intelligence: 10,
      wisdom: 12,
      charisma: 12,
    },
  },
  {
    name: "Imp",
    player: false,
    cell: [8, 8],
    reinforcementCell: [9, 5],
    baseHP: 11,
    armor: 0,
    attributes: {
      strength: 10,
      dexterity: 14,
      constitution: 10,
      intelligence: 8,
      wisdom: 9,
      charisma: 6,
    },
  },
  {
    name: "Brute",
    player: false,
    cell: [10, 4],
    reinforcementCell: [6, 8],
    baseHP: 18,
    armor: 2,
    attributes: {
      strength: 16,
      dexterity: 10,
      constitution: 14,
      intelligence: 7,
      wisdom: 10,
      charisma: 7,
    },
  },
  {
    name: "Mage",
    progression: "wizard" as const,
    player: true,
    cell: [2, 7],
    baseHP: 20,
    armor: 0,
    attack: "bolt" as const,
    attributes: {
      strength: 8,
      dexterity: 12,
      constitution: 12,
      intelligence: 18,
      wisdom: 14,
      charisma: 12,
    },
  },
  {
    name: "Ranger",
    progression: "ranger" as const,
    player: true,
    cell: [3, 3],
    baseHP: 24,
    armor: 1,
    attack: "shot" as const,
    attributes: {
      strength: 12,
      dexterity: 18,
      constitution: 14,
      intelligence: 10,
      wisdom: 14,
      charisma: 10,
    },
  },
  {
    name: "Cleric",
    progression: "cleric" as const,
    player: true,
    cell: [3, 9],
    baseHP: 22,
    armor: 2,
    attack: "radiant" as const,
    attributes: {
      strength: 12,
      dexterity: 10,
      constitution: 14,
      intelligence: 10,
      wisdom: 18,
      charisma: 14,
    },
  },
];
export function character(id: number, tile: HexTile, roll: number, config: Rules) {
  const {
    name,
    player,
    baseHP,
    armor,
    attributes,
    progression,
    attack = "melee" as const,
  } = party[id];
  const dexterity = modifier(attributes.dexterity);
  const profile = {
    melee: { power: modifier(attributes.strength), range: config.range, label: "Attack" },
    bolt: {
      power: modifier(attributes.intelligence),
      range: config.boltRange,
      label: "Magic Bolt",
    },
    radiant: { power: modifier(attributes.wisdom), range: config.boltRange, label: "Holy Light" },
    shot: { power: dexterity, range: config.shotRange, label: "Pistol Shot" },
  }[attack];
  const { power, range, label } = profile;
  const constitution = modifier(attributes.constitution);
  const maxHP = baseHP + constitution;
  return {
    id,
    name,
    player,
    attributes,
    tile,
    level: 1,
    hpPerLevel: progression ? Math.max(1, config.hpPerLevel[progression] + constitution) : 0,
    hp: maxHP,
    maxHP,
    ac: config.baseAC + dexterity + armor,
    speed: config.speed,
    initiative: roll + dexterity,
    attack,
    attackName: label,
    range,
    attackBonus: power + config.proficiency,
    weaponDie: config.weaponDie,
    damageBonus: power,
    ap: 0,
    attacks: 0,
    swings: 0,
  };
}
export type Character = ReturnType<typeof character>;
