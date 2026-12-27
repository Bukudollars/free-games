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
    player: true,
    cell: [2, 7],
    baseHP: 20,
    armor: 0,
    magic: true,
    attributes: {
      strength: 8,
      dexterity: 12,
      constitution: 12,
      intelligence: 18,
      wisdom: 14,
      charisma: 12,
    },
  },
];
export function character(id: number, tile: HexTile, roll: number, config: Rules) {
  const { name, player, baseHP, armor, attributes, magic = false } = party[id];
  const power = modifier(magic ? attributes.intelligence : attributes.strength),
    dexterity = modifier(attributes.dexterity);
  const maxHP = baseHP + modifier(attributes.constitution);
  return {
    id,
    name,
    player,
    attributes,
    tile,
    hp: maxHP,
    maxHP,
    ac: config.baseAC + dexterity + armor,
    speed: config.speed,
    initiative: roll + dexterity,
    magic,
    range: magic ? config.boltRange : config.range,
    attackBonus: power + config.proficiency,
    weaponDie: config.weaponDie,
    damageBonus: power,
    ap: 0,
    attacks: 0,
    swings: 0,
  };
}
export type Character = ReturnType<typeof character>;
