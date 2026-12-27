export type DamageType =
  | "fire"
  | "cold"
  | "lightning"
  | "thunder"
  | "acid"
  | "poison"
  | "force"
  | "psychic"
  | "necrotic"
  | "radiant"
  | "piercing"
  | "slashing"
  | "bludgeoning";
export type Defenses = Partial<Record<DamageType, "resistant" | "vulnerable" | "immune">>;

export function typedDamage(amount: number, type: DamageType, defenses: Defenses) {
  const response = defenses[type];
  return response === "immune"
    ? 0
    : response === "resistant"
      ? Math.floor(amount / 2)
      : response === "vulnerable"
        ? amount * 2
        : amount;
}
