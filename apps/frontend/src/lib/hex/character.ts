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
    name: "Fighter",
    progression: "fighter" as const,
    player: true,
    cell: [2, 5],
    baseHP: 10,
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
    baseHP: 6,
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
    baseHP: 10,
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
    baseHP: 8,
    armor: 0,
    attributes: {
      strength: 14,
      dexterity: 10,
      constitution: 14,
      intelligence: 10,
      wisdom: 16,
      charisma: 12,
    },
  },
];
export const attributeNames = {
  strength: "STR",
  dexterity: "DEX",
  constitution: "CON",
  intelligence: "INT",
  wisdom: "WIS",
  charisma: "CHA",
} as const;

type AttributeGain = { stat: keyof Attributes; before: number; after: number };

// Build a fresh stat block before initiative is sorted. Replaying the deterministic
// gains keeps party templates and previous combat snapshots untouched.
export function statsAtLevel(id: number, level: number, config: Rules) {
  const { baseHP, armor, progression, attack = "melee" as const } = party[id];
  const attributes = { ...party[id].attributes };
  const {
    primary: attackAttribute,
    range,
    label,
  } = (
    {
      melee: { primary: "strength", range: config.range, label: "Attack" },
      bolt: { primary: "intelligence", range: config.fireBolt.range, label: "Fire Bolt" },
      shot: { primary: "dexterity", range: config.shotRange, label: "Pistol Shot" },
    } as const
  )[attack];
  const divineBolt = progression === "cleric" ? config.divineBolt : undefined;
  const primary: keyof Attributes = divineBolt ? "wisdom" : attackAttribute;
  let maxHP = baseHP + modifier(attributes.constitution);
  const hpGain = () =>
    progression
      ? Math.max(1, config.hpPerLevel[progression] + modifier(attributes.constitution))
      : 0;
  let gain: AttributeGain | null = null;
  for (let n = 2; progression && n <= level; n++) {
    const stat = attributes[primary] < config.attributeCap ? primary : "constitution";
    const before = attributes[stat];
    const after =
      before + Math.max(0, Math.min(config.attributeGain, config.attributeCap - before));
    attributes[stat] = after;
    gain = after > before ? { stat, before, after } : null;
    maxHP += hpGain();
  }
  const castingModifier =
    attack === "bolt" || divineBolt ? modifier(attributes[primary]) : undefined;
  const spellAttackBonus =
    castingModifier === undefined ? undefined : castingModifier + config.proficiency;
  const equipment = progression === "cleric" ? config.clericEquipment : undefined;
  const dex = modifier(attributes.dexterity);
  const attackPower = modifier(attributes[attackAttribute]);
  return {
    attributes,
    progression,
    level,
    primary,
    gain,
    hpPerLevel: hpGain(),
    maxHP,
    equipment,
    divineBolt,
    proficiencyBonus: config.proficiency,
    maxAP: config.actions,
    initiativeBonus: dex,
    speed: config.speed,
    weaponDie:
      attack === "bolt" ? config.fireBolt.die : (equipment?.weapon.die ?? config.weaponDie),
    spellAttackBonus,
    spellSaveDC: spellAttackBonus === undefined ? undefined : 8 + spellAttackBonus,
    ac: equipment
      ? equipment.armor.ac + Math.min(dex, equipment.armor.dexCap) + equipment.shield.ac
      : config.baseAC + dex + armor,
    attack,
    attackName: label,
    range,
    attackBonus: attackPower + config.proficiency,
    damageBonus: attack === "bolt" ? 0 : attackPower,
    maxMP:
      castingModifier === undefined
        ? 0
        : 10 + 2 * castingModifier + (level - 1) * (3 + castingModifier),
  };
}

export function character(id: number, tile: HexTile, roll: number, config: Rules, level = 1) {
  const { name, player } = party[id];
  const stats = statsAtLevel(id, player ? level : 1, config);
  return {
    id,
    name,
    player,
    tile,
    ...stats,
    hp: stats.maxHP,
    mp: stats.maxMP,
    initiative: roll + stats.initiativeBonus,
    ap: 0,
    potionCharges: 1,
    channelDivinityCharges: party[id].progression === "cleric" ? 1 : 0,
    shelter: undefined as
      | { source: HexTile; position: HexTile; terrain: HexTile["terrain"] }
      | undefined,
    defenseBonus: 0,
    attacks: 0,
    swings: 0,
  };
}
export type Character = ReturnType<typeof character>;

export function armorClass(unit: Character) {
  return unit.ac + unit.defenseBonus;
}
