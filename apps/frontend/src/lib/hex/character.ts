import type { Attributes, ClassId } from "./classes";
import type { Rules } from "./config";
import { roster, type Slot } from "./encounters";
import type { EnemyMemory } from "./enemy-memory";
import { equipmentAC, resolveEquipment, type SetId } from "./equipment";
import { passiveFeats } from "./feats";
import type { HexTile } from "./hex-grid";
import type { Effects } from "./status-effects";

export const modifier = (score: number) => Math.floor((score - 10) / 2);

export function proficiencyAtLevel(level: number, config: Rules) {
  return config.proficiency + config.proficiencyIncreases.filter((start) => level >= start).length;
}

export const attributeNames = {
  strength: "STR",
  dexterity: "DEX",
  constitution: "CON",
  intelligence: "INT",
  wisdom: "WIS",
  charisma: "CHA",
} as const;

type AttributeGain = { stat: keyof Attributes; before: number; after: number };

export function baseMaximumMana(level: number, modifier: number, mana: Rules["mana"]) {
  return (
    mana.baseStartingMana +
    modifier * mana.spellcastingModifierContribution +
    (level - 1) * mana.manaPerAdditionalClassLevel
  );
}

// Build a fresh stat block before initiative is sorted. Replaying the deterministic
// gains keeps party templates and previous combat snapshots untouched.
export function statsAtLevel(source: number | Slot, level: number, config: Rules, set: SetId = 1) {
  const slot = typeof source === "number" ? roster(config, 1)[source] : source;
  const { spawn, name, model, instanceKey } = slot;
  const monster = spawn.player ? undefined : config.monsters[spawn.monsterId];
  const classId = spawn.player ? spawn.classId : monster?.classId;
  const definition = classId && config.classes[classId];
  const template = monster ?? definition;
  if (!template) throw Error("Missing combatant definition");
  const { baseHP } = template;
  const attributes = { ...template.attributes };
  const primary = definition?.primary ?? monster?.castingAttribute ?? "strength";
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
  const castingAttribute = monster?.castingAttribute ?? definition?.castingAttribute;
  const spellIds = (monster?.spellIds ?? definition?.spellIds ?? []).slice();
  if (spellIds.length && !castingAttribute) throw Error(`${name} needs a casting attribute`);
  const castingModifier = castingAttribute ? modifier(attributes[castingAttribute]) : undefined;
  const profile = combatProfile(attributes, definition, config, set, level, monster?.naturalArmor);
  const spellcastingProficient =
    monster?.spellcastingProficient ?? definition?.spellcastingProficient ?? false;
  const spellcastingBonus =
    castingModifier === undefined
      ? undefined
      : castingModifier + (spellcastingProficient ? profile.proficiencyBonus : 0);
  const dex = modifier(attributes.dexterity);

  return {
    attributes,
    name,
    classId,
    instanceKey,
    model,
    monsterId: spawn.player ? undefined : spawn.monsterId,
    level,
    primary,
    gain,
    proficiencyGain:
      level > 1 && config.proficiencyIncreases.includes(level)
        ? { before: proficiencyAtLevel(level - 1, config), after: profile.proficiencyBonus }
        : null,
    hpPerLevel: hpGain(),
    maxHP,
    ...profile,
    saveProficiencies: definition?.saveProficiencies.slice() ?? [],
    featIds: (monster?.featIds ?? definition?.featIds ?? []).slice(),
    reactionFeatIds: (monster?.reactionFeatIds ?? definition?.reactionFeatIds ?? []).slice(),
    defenses: { ...definition?.defenses, ...monster?.defenses },
    knownSpellIds: [...spellIds],
    spellIds,
    castingAttribute,
    castingModifier,
    secondWind: definition?.selfFeatIds?.includes("secondWind")
      ? config.selfFeats.secondWind
      : undefined,
    maxAP: config.actions,
    initiativeBonus: dex,
    speed: monster?.speed ?? config.speed,

    spellcastingProficient,
    spellAttackBonus: spellcastingBonus,
    spellSaveDC: spellcastingBonus === undefined ? undefined : 8 + spellcastingBonus,
    maxMP:
      monster?.maxMP ??
      (castingModifier === undefined ? 0 : baseMaximumMana(level, castingModifier, config.mana)),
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
  const proficiencyBonus = proficiencyAtLevel(level, config);
  const powerTier = config.powerTierStarts.filter((start) => level >= start).length;
  const cantripDice = powerTier + 1;
  const equipment =
    definition && resolveEquipment(definition.equipment, config.equipment, definition, set);
  const weapon = equipment?.weapon;
  const attack = weapon?.kind ?? "melee";
  const attackAttribute = equipment?.attribute ?? "strength";
  const range = weapon?.kind === "shot" ? weapon.range : config.range;
  const label = weapon?.kind === "shot" ? `${weapon.name} Shot` : "Attack";
  const attackLabel = attack === "melee" && weapon ? weapon.name : label;

  const dex = modifier(attributes.dexterity);
  const attackPower = modifier(attributes[attackAttribute]);
  const hasArchery = definition?.passiveFeatIds?.includes("archery") ?? false;
  const archeryBonus =
    hasArchery && weapon?.kind === "shot" ? passiveFeats.archery.accuracyBonus : 0;
  const hasDueling = definition?.passiveFeatIds?.includes("dueling") ?? false;
  const duelingActive =
    hasDueling && weapon?.kind === "melee" && weapon.hands !== 2 && !equipment?.offHand;
  return {
    equipment,
    activeSet: set,
    proficiencyBonus,
    powerTier,
    cantripDice,
    weaponDie: weapon?.die ?? config.weaponDie,
    weaponDice: weapon?.dice ?? 1,
    ac:
      (equipment ? equipmentAC(equipment, dex, config.baseAC) : config.baseAC + dex) + naturalArmor,
    mainHand: weapon?.name,
    attackLabel,
    attack,
    attackName: label,
    range,
    // Natural attacks retain their existing accuracy.
    attackBonus:
      attackPower +
      (!equipment || equipment.weaponProficient ? proficiencyBonus : 0) +
      archeryBonus,
    hasArchery,
    archeryBonus,
    hasDueling,
    duelingActive,
    damageBonus: attackPower + (duelingActive ? passiveFeats.dueling.damageBonus : 0),
  };
}
export function character(
  id: number,
  tile: HexTile,
  roll: number,
  config: Rules,
  level = 1,
  set: SetId = 1,
  slot: Slot = roster(config, 1)[id],
) {
  const { player } = slot.spawn;
  const stats = statsAtLevel(slot, player ? level : 1, config, set);
  return {
    id,
    player,
    tile,
    ...stats,
    hp: stats.maxHP,
    mp: stats.maxMP,
    initiative: roll + stats.initiativeBonus,
    ap: 0,
    potionCharges: config.maxPotionCharges,
    secondWindCharges: stats.secondWind?.charges ?? 0,
    channelDivinityCharges: stats.classId
      ? (config.classes[stats.classId].channelDivinityCharges ?? 0)
      : 0,
    shelter: undefined as
      | { source: HexTile; position: HexTile; terrain: HexTile["terrain"] }
      | undefined,
    effects: {} as Effects,
    raisedShieldBonus: 0,
    huntedShotUsed: false,
    preyId: undefined as number | undefined,
    attacks: 0,
    memory: undefined as EnemyMemory | undefined,
    reactionAvailable: true,
    swings: 0,
  };
}
export type Character = ReturnType<typeof character>;

export function savingThrowBonus(
  unit: Pick<Character, "attributes" | "saveProficiencies" | "proficiencyBonus">,
  attribute: keyof Attributes,
) {
  const proficiency = unit.saveProficiencies.includes(attribute) ? unit.proficiencyBonus : 0;
  return modifier(unit.attributes[attribute]) + proficiency;
}

export function armorClass(unit: Pick<Character, "ac" | "raisedShieldBonus" | "effects">) {
  return unit.ac + unit.raisedShieldBonus + (unit.effects.shieldOfFaith?.value ?? 0);
}
