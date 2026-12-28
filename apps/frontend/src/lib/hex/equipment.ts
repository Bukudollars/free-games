import type { DamageType } from "./damage";

// Class loadouts reference these items by slot. Encounter resources stay on the unit.
type Weapon = {
  category: "simple" | "martial";
  name: string;
  die: number;
  damageType: DamageType;
  dice?: number;
  hands?: 2;
  finesse?: boolean;
} & ({ kind: "melee" } | { kind: "shot"; range: number });
export type ArmorType = "light" | "medium" | "heavy";
type Armor = { category: ArmorType; name: string; ac: number; dexCap: number | null };

export const equipment = {
  weapons: {
    longsword: {
      category: "martial",
      name: "Longsword",
      die: 8,
      damageType: "slashing",
      kind: "melee",
    },
    mace: { category: "simple", name: "Mace", die: 6, damageType: "bludgeoning", kind: "melee" },
    quarterstaff: {
      category: "simple",
      name: "Quarterstaff",
      die: 6,
      damageType: "bludgeoning",
      kind: "melee",
    },
    greatsword: {
      category: "martial",
      name: "Greatsword",
      die: 6,
      dice: 2,
      hands: 2,
      damageType: "slashing",
      kind: "melee",
    },
    shortsword: {
      category: "martial",
      name: "Shortsword",
      die: 6,
      finesse: true,
      damageType: "piercing",
      kind: "melee",
    },
    crossbow: {
      category: "simple",
      name: "Light Crossbow",
      die: 8,
      damageType: "piercing",
      kind: "shot",
      range: 8,
      hands: 2,
    },
    longbow: {
      category: "martial",
      hands: 2,
      name: "Longbow",
      die: 8,
      damageType: "piercing",
      kind: "shot",
      range: 8,
    },
  } satisfies Record<string, Weapon>,
  armor: {
    chainMail: { category: "heavy", name: "Chain Mail", ac: 16, dexCap: 0 },
    scaleMail: { category: "medium", name: "Scale Mail", ac: 14, dexCap: 2 },
    leather: { category: "light", name: "Leather Armor", ac: 11, dexCap: null },
  } satisfies Record<string, Armor>,
  shields: { shield: { name: "Shield", ac: 2 } },
  gear: {
    handaxes: "Handaxe × 2",
    shortswords: "Shortsword × 2",
    explorerPack: "Explorer’s Pack",
    scholarPack: "Scholar’s Pack",
    holySymbol: "Holy Symbol",
    spellbook: "Spellbook",
    quiver: "Quiver with 20 arrows",
  },
  healingPotion: { name: "Healing Potion", sides: 4, bonus: 2 },
};
type Catalog = typeof equipment;
export type WeaponProficiency = Weapon["category"] | keyof Catalog["weapons"];
export type SetId = 1 | 2;
export interface Hands {
  weapon: keyof Catalog["weapons"];
  shield?: keyof Catalog["shields"];
  offHand?: keyof Catalog["weapons"];
}
export interface Loadout extends Hands {
  secondary?: Hands;
  armor?: keyof Catalog["armor"];

  gear?: (keyof Catalog["gear"])[];
}

export interface EquipmentTraining {
  weaponProficiencies: WeaponProficiency[];
  armorProficiencies: ArmorType[];
  shieldProficient: boolean;
}

function trainedArmor(loadout: Loadout, catalog: Catalog, training: EquipmentTraining) {
  const armor = loadout.armor && catalog.armor[loadout.armor];
  return armor && training.armorProficiencies.includes(armor.category) ? armor : undefined;
}

// Configured slots are the class's owned kit. Commands select a set, never arbitrary items.
export function validSet(ids: Loadout, set: SetId, catalog: Catalog, training: EquipmentTraining) {
  if (ids.armor && !trainedArmor(ids, catalog, training)) return false;
  const hands = set === 1 ? ids : set === 2 ? ids.secondary : undefined;
  if (!hands || !Object.hasOwn(catalog.weapons, hands.weapon)) return false;
  const weapon: Weapon = catalog.weapons[hands.weapon];
  if (
    hands.shield &&
    (!training.shieldProficient || !catalog.shields[hands.shield] || hands.offHand)
  )
    return false;
  if (weapon.hands === 2 && (hands.shield || hands.offHand)) return false;
  if (hands.offHand) {
    const other: Weapon = catalog.weapons[hands.offHand];
    if (!other || other.hands === 2) return false;
  }
  return true;
}

export function resolveEquipment(
  loadout: Loadout,
  catalog: Catalog,
  training: EquipmentTraining,
  set: SetId = 1,
) {
  const ids = set === 2 && loadout.secondary ? loadout.secondary : loadout;
  const weapon: Weapon = catalog.weapons[ids.weapon];
  const proficiencies = training.weaponProficiencies;
  const proficient = (id: Hands["weapon"]) =>
    proficiencies.includes(id) || proficiencies.includes(catalog.weapons[id].category);

  return {
    weapon,
    weaponId: ids.weapon,
    weaponProficient: proficient(ids.weapon),
    offHandProficient: ids.offHand && proficient(ids.offHand),
    offHandId: ids.offHand,
    offHand: ids.offHand && catalog.weapons[ids.offHand],
    attribute:
      weapon.kind === "shot" || weapon.finesse ? ("dexterity" as const) : ("strength" as const),
    armor: trainedArmor(loadout, catalog, training),
    shield: training.shieldProficient && ids.shield ? catalog.shields[ids.shield] : undefined,
    gear: loadout.gear?.map((id) => catalog.gear[id]) ?? [],
  };
}

export function equipmentAC(
  items: ReturnType<typeof resolveEquipment>,
  dex: number,
  baseAC: number,
) {
  const { armor, shield } = items;
  const bonus = armor?.dexCap === 0 ? 0 : Math.min(dex, armor?.dexCap ?? dex);
  return (armor?.ac ?? baseAC) + bonus + (shield?.ac ?? 0);
}
