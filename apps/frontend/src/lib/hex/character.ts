import type { Attributes, ClassId } from "./classes";
import type { Rules } from "./config";
import type { HexTile } from "./hex-grid";

export const modifier = (score: number) => Math.floor((score - 10) / 2);

type Spawn = { cell: [number, number]; reinforcementCell?: [number, number] } & (
  | { player: true; classId: ClassId }
  | { player: false; name: string; baseHP: number; armor: number; attributes: Attributes }
);
export const party: Spawn[] = [
  { classId: "fighter", player: true, cell: [2, 5] },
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
  { classId: "wizard", player: true, cell: [2, 7] },
  { classId: "ranger", player: true, cell: [3, 3] },
  { classId: "cleric", player: true, cell: [3, 9] },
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
  const spawn = party[id];
  const template = spawn.player ? config.classes[spawn.classId] : spawn;
  const definition = "primary" in template ? template : undefined;
  const { name, baseHP, armor } = template;
  const attributes = { ...template.attributes };
  const attack = definition?.attack ?? "melee";
  const primary = definition?.primary ?? "strength";
  const {
    attribute: attackAttribute,
    range,
    label,
  } = (
    {
      melee: { attribute: "strength", range: config.range, label: "Attack" },
      shot: { attribute: "dexterity", range: config.shotRange, label: "Pistol Shot" },
      bolt: {
        attribute: definition?.castingAttribute ?? primary,
        range: config.spells.fireBolt.range,
        label: config.spells.fireBolt.name,
      },
    } as const
  )[attack];
  let maxHP = baseHP + modifier(attributes.constitution);
  const hpGain = () =>
    definition ? Math.max(1, definition.hpPerLevel + modifier(attributes.constitution)) : 0;
  let gain: AttributeGain | null = null;
  for (let n = 2; definition && n <= level; n++) {
    const stat = attributes[primary] < config.attributeCap ? primary : "constitution";
    const before = attributes[stat];
    const after =
      before + Math.max(0, Math.min(config.attributeGain, config.attributeCap - before));
    attributes[stat] = after;
    gain = after > before ? { stat, before, after } : null;
    maxHP += hpGain();
  }
  const castingModifier = definition?.castingAttribute
    ? modifier(attributes[definition.castingAttribute])
    : undefined;
  const spellAttackBonus =
    castingModifier === undefined ? undefined : castingModifier + config.proficiency;
  const equipment = definition?.equipment;
  const dex = modifier(attributes.dexterity);
  const attackPower = modifier(attributes[attackAttribute]);
  return {
    attributes,
    name,
    classId: spawn.player ? spawn.classId : undefined,
    level,
    primary,
    gain,
    hpPerLevel: hpGain(),
    maxHP,
    equipment,
    featIds: definition?.featIds.slice() ?? [],
    spellIds: definition?.spellIds.slice() ?? [],
    castingAttribute: definition?.castingAttribute,
    castingModifier,
    proficiencyBonus: config.proficiency,
    maxAP: config.actions,
    initiativeBonus: dex,
    speed: config.speed,
    weaponDie:
      attack === "bolt" ? config.spells.fireBolt.die : (equipment?.weapon.die ?? config.weaponDie),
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
  const { player } = party[id];
  const stats = statsAtLevel(id, player ? level : 1, config);
  return {
    id,
    player,
    tile,
    ...stats,
    hp: stats.maxHP,
    mp: stats.maxMP,
    initiative: roll + stats.initiativeBonus,
    ap: 0,
    potionCharges: 1,
    channelDivinityCharges: stats.classId
      ? (config.classes[stats.classId].channelDivinityCharges ?? 0)
      : 0,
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
