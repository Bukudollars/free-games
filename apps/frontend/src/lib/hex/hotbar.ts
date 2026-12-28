import type { Ability } from "./combat-calculator";
import type { CombatManager } from "./combat-manager";
import type { HexTile } from "./hex-grid";
import { isHealing, isSupport, spellDetail } from "./spells";

export type SlotId =
  Ability | "huntPrey" | "move" | "switch" | "raiseShield" | "cover" | "potion" | "secondWind";
export interface ActionSlot {
  id: SlotId;
  name: string;
  label?: string;
  buttonId?: string;
  group: "maneuver" | "weapon" | "magic" | "utility";
  ap: number;
  mp?: number;
  count?: number;
  range?: number;
  detail: string;
  reason?: string;
  targets?: Map<HexTile, number>;
}

// Snapshot once per resolved action. Tile menus own approach legality and total cost.
export function buildHotbar(game: CombatManager, moves = game.reachable()) {
  const actor = game.active;
  const rules = game.config;
  const slots: ActionSlot[] = [];
  if (game.result || !actor.player) return slots;
  const plans = new Map<Ability, Map<HexTile, number>>();
  for (const unit of game.turns.order) {
    for (const option of game.tileActions(unit.tile)) {
      if (!option.ability) continue;
      const targets = plans.get(option.ability) ?? new Map();
      targets.set(unit.tile, option.cost);
      plans.set(option.ability, targets);
    }
  }
  function add(slot: ActionSlot) {
    if (slot.ap > actor.ap) slot.reason = `Needs ${slot.ap} AP · ${actor.ap} left`;
    if ((slot.mp ?? 0) > actor.mp) slot.reason = `Needs ${slot.mp} MP · ${actor.mp} left`;
    slots.push(slot);
  }
  function targeted(id: Ability, slot: Omit<ActionSlot, "id">) {
    const targets = plans.get(id) ?? new Map();
    const missing = isSupport(id)
      ? "No eligible ally within reach"
      : isHealing(id)
        ? game.turns.order.some((u) => u.player && u.hp < u.maxHP)
          ? "No injured ally within reach"
          : "Party at full HP"
        : "No enemy in reach with available AP and sight";
    add({ ...slot, id, targets, reason: slot.reason ?? (targets.size ? undefined : missing) });
  }
  add({
    id: "move",
    name: "Move",
    group: "maneuver",
    ap: rules.moveCost,
    detail: `${actor.speed} hexes per Move · Up to ${Math.floor(actor.ap / rules.moveCost) * actor.speed} hexes this turn`,
    reason: moves.size ? undefined : "No reachable hex",
  });
  targeted("attack", {
    name: actor.attackName,
    label: actor.mainHand,
    group: "weapon",
    ap: rules.attackCost,
    range: actor.range,
    detail: `${actor.attackLabel} · ${actor.weaponDice}d${actor.weaponDie} ${actor.damageBonus >= 0 ? "+" : ""}${actor.damageBonus} damage`,
  });
  for (const id of actor.featIds) {
    const feat = rules.feats[id];
    targeted(id, {
      name: feat.name,
      group: "weapon",
      ap: feat.ap,
      range: actor.range,
      reason:
        actor.attack !== feat.weapon
          ? `Switch to a ${feat.weapon === "shot" ? "ranged" : "melee"} weapon`
          : id === "huntedShot" && actor.huntedShotUsed
            ? "Already used this turn"
            : id === "huntedShot" && actor.preyId === undefined
              ? "Use Hunt Prey first"
              : undefined,
      detail:
        id === "huntedShot"
          ? "Two shots against hunted prey · Once per turn"
          : feat.extraWeaponDice
            ? `+${feat.extraWeaponDice} weapon die · Counts as ${feat.attackSteps} attacks`
            : `+${feat.accuracyBonus} to hit${feat.ignoresPartialCover ? " · Ignores partial cover" : ""}`,
    });
  }
  const hunt = game.huntPrey;
  if (hunt) {
    const targets = new Map<HexTile, number>();
    for (const unit of game.turns.order) {
      const plan = game.huntPlan(unit.tile);
      if (plan) targets.set(unit.tile, plan.cost);
    }
    add({
      id: "huntPrey",
      name: "Hunt Prey",
      group: "weapon",
      ...hunt,
      targets,
      detail:
        actor.classId && rules.classes[actor.classId].flurry
          ? "Mark one visible enemy · Flurry reduces weapon attack penalties against it"
          : "Mark one visible enemy · Preserves attack penalty",
      reason: targets.size ? undefined : "No visible enemy in range",
    });
  }
  for (const id of actor.spellIds) {
    const spell = rules.spells[id];
    const detail = spellDetail(id, rules.spells, actor);
    if (spell.kind === "teleport") {
      const targets = new Map(game.blinkTiles().map((tile) => [tile, spell.ap]));
      add({
        id,
        name: spell.name,
        group: "magic",
        ap: spell.ap,
        mp: spell.mp,
        range: spell.range,
        detail,
        targets,
        reason: targets.size ? undefined : "No visible open hex",
      });
      continue;
    }
    if (spell.kind === "cone") plans.set(id, game.coneCenters());
    targeted(id, {
      name: spell.name,
      buttonId: spell.kind === "healing" ? spell.buttonId : id,
      group: "magic",
      ap: spell.ap,
      mp: spell.mp,
      range: spell.range,
      detail,
    });
  }
  if (actor.classId && rules.classes[actor.classId].equipment.secondary) {
    const next = game.switchPreview(actor.id, actor.activeSet === 1 ? 2 : 1);
    add({
      id: "switch",
      name: "Switch weapons",
      label: "Switch",
      group: "utility",
      ap: rules.switchCost,
      detail: `Set ${actor.activeSet} → ${next?.profile.mainHand ?? "alternate set"} · Preview before switching`,
      reason: next ? undefined : "No valid alternate set",
    });
  }
  if (actor.equipment?.shield)
    add({
      id: "raiseShield",
      name: "Raise Shield",
      group: "utility",
      ap: rules.raiseShieldCost,
      detail: `+${rules.raiseShieldBonus} AC until next turn`,
      reason: game.canRaiseShield ? undefined : "Shield already raised",
    });
  add({
    id: "cover",
    name: "Take Cover",
    group: "utility",
    ap: rules.coverCost,
    detail: "Choose an adjacent crate for directional cover",
    reason: game.coverSources().length
      ? undefined
      : actor.shelter
        ? "Already taking cover"
        : "Stand beside a cover crate",
  });
  const { sides, bonus } = rules.equipment.healingPotion;
  add({
    id: "potion",
    name: "Drink Potion",
    label: "Potion",
    group: "utility",
    ap: rules.potionCost,
    count: actor.potionCharges,
    detail: `Restore 2d${sides}+${bonus} HP · Refills on long rest`,
    reason: game.potionHealingLimit
      ? undefined
      : actor.potionCharges
        ? "Already at full HP"
        : "Empty · Refills on long rest",
  });
  if (actor.secondWind)
    add({
      id: "secondWind",
      name: actor.secondWind.name,
      group: "utility",
      ap: actor.secondWind.ap,
      count: actor.secondWindCharges,
      detail: `Restore 1d${actor.secondWind.die}+${actor.level} HP · Recharges on short or long rest`,
      reason: game.secondWindLimit
        ? undefined
        : actor.secondWindCharges
          ? "Already at full HP"
          : "Spent · Rest to recharge",
    });
  return slots;
}
