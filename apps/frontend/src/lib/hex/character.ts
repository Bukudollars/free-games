import type { Attributes, ClassId } from "./classes";
import type { Rules } from "./config";
import { equipmentAC, resolveEquipment, type SetId } from "./equipment";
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
export function statsAtLevel(id: number, level: number, config: Rules, set: SetId = 1) {
  const spawn = party[id];
  const template = spawn.player ? config.classes[spawn.classId] : spawn;
  const definition = "primary" in template ? template : undefined;
  const { name, baseHP } = template;
  const attributes = { ...template.attributes };
  const primary = definition?.primary ?? "strength";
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
  const profile = combatProfile(
    attributes,
    definition,
    config,
    set,
    level,
    "armor" in template ? template.armor : 0,
  );
  const spellAttackBonus =
    castingModifier === undefined ? undefined : castingModifier + profile.proficiencyBonus;
  const dex = modifier(attributes.dexterity);

  return {
    attributes,
    name,
    classId: spawn.player ? spawn.classId : undefined,
    level,
    primary,
    gain,
    hpPerLevel: hpGain(),
    maxHP,
    ...profile,
    featIds: definition?.featIds.slice() ?? [],
    spellIds: definition?.spellIds.slice() ?? [],
    castingAttribute: definition?.castingAttribute,
    castingModifier,
    maxAP: config.actions,
    initiativeBonus: dex,
    speed: config.speed,

    spellAttackBonus,
    spellSaveDC: spellAttackBonus === undefined ? undefined : 8 + spellAttackBonus,
    maxMP:
      castingModifier === undefined
        ? 0
        : 10 + 2 * castingModifier + (level - 1) * (3 + castingModifier),
  };
}

export function combatProfile(
  attributes: Attributes,
  definition: Rules["classes"][ClassId] | undefined,
  config: Rules,
  set: SetId,
  level: number,
  naturalArmor = 0,
) {
  const proficiencyBonus =
    config.proficiency + config.proficiencyIncreases.filter((start) => level >= start).length;
  const powerTier = config.powerTierStarts.filter((start) => level >= start).length;
  const cantripDice = powerTier + 1;
  const equipment = definition && resolveEquipment(definition.equipment, config.equipment, set);
  const weapon = equipment?.weapon;
  const attack = weapon?.kind ?? "melee";
  const attackAttribute = equipment?.attribute ?? "strength";
  const range = weapon?.kind === "shot" ? weapon.range : config.range;
  const label = weapon?.kind === "shot" ? `${weapon.name} Shot` : "Attack";
  const attackLabel = attack === "melee" && weapon ? weapon.name : label;

  const dex = modifier(attributes.dexterity);
  const attackPower = modifier(attributes[attackAttribute]);
  return {
    equipment,
    activeSet: set,
    proficiencyBonus,
    powerTier,
    cantripDice,
    weaponDie: weapon?.die ?? config.weaponDie,
    weaponDice: weapon?.dice ?? 1,
    ac: equipment ? equipmentAC(equipment, dex, config.baseAC) : config.baseAC + dex + naturalArmor,
    mainHand: weapon?.name,
    attackLabel,
    attack,
    attackName: label,
    range,
    attackBonus: attackPower + proficiencyBonus,
    damageBonus: attackPower,
  };
}
export function character(
  id: number,
  tile: HexTile,
  roll: number,
  config: Rules,
  level = 1,
  set: SetId = 1,
) {
  const { player } = party[id];
  const stats = statsAtLevel(id, player ? level : 1, config, set);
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
