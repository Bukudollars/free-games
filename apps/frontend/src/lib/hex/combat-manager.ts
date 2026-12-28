import {
  armorClass,
  attributeNames,
  type Character,
  character,
  combatProfile,
  savingThrowBonus,
  statsAtLevel,
} from "./character";
import {
  type Ability,
  attackStats,
  basicSave,
  calculateAttack,
  die,
  previewAttack,
  type Random,
} from "./combat-calculator";
import { type AttackRoll, CombatLog, type MessageKind, visibleProtection } from "./combat-log";
import { type Rules, rules } from "./config";
import { coneTiles, eligible, protection, sight, visible } from "./cover";
import { typedDamage } from "./damage";
import { roster, type Wave } from "./encounters";
import { learnFromCombatLine, tier } from "./enemy-memory";
import { type SetId, validSet } from "./equipment";
import { crossing, distance, HexGrid, type HexTile, walkable } from "./hex-grid";
import { Pathfinder } from "./pathfinder";
import { loadout } from "./preparation";
import { canReact, type ReactionPrompt } from "./reactions";
import { RestManager, scheduledRest } from "./rest-manager";
import {
  type Element,
  elements,
  type HealingId,
  isHealing,
  isSupport,
  type SpellId,
} from "./spells";
import { allowsEffect, applyEffect, clearEffects, removeEffect } from "./status-effects";
import { TurnManager } from "./turn-manager";

interface TargetedAbility {
  type: Ability;
  label: string;
  cost: number;
  range: number;
  spellId?: SpellId;
  accepts: (target: Character) => boolean;
}

export interface MissileCast {
  type: "missile";
  actor: Character;
  round: number;
  from: HexTile;
  targets: readonly { unit: Character; tile: HexTile }[];
}
export type Command =
  | MissileCast
  | {
      type: "move" | Exclude<Ability, "missile">;
      tile: HexTile;
      element?: Element;
      extra?: HexTile[];
      direction?: HexTile;
    }
  | { type: "huntPrey"; tile: HexTile }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "secondWind" }
  | { type: "raiseShield" }
  | { type: "switch"; set: SetId }
  | { type: "end" };
export interface TileAction {
  type:
    | "move"
    | "huntPrey"
    | "approach"
    | `approach-${Ability}`
    | Ability
    | "raiseShield"
    | "potion"
    | "secondWind"
    | "cover";
  source?: HexTile;
  ability?: Ability;
  mp?: number;
  label?: string;
  cost: number;
  path: HexTile[];
  target?: Character;
  commands: Command[];
}
export type Resolution =
  | { type: "huntPrey"; actor: number; target: number }
  | { type: "support"; actor: number; target: number; spellId: SpellId; from: HexTile; to: HexTile }
  | { type: "blinkStep"; actor: number; from: HexTile; to: HexTile }
  | {
      type: "heal";
      spellId?: HealingId;
      actor: number;
      target: number;
      from: HexTile;
      to: HexTile;
      healing: number;
    }
  | { type: "move"; actor: number; from: HexTile; path: HexTile[] }
  | {
      type: "attack";
      actor: number;
      target: number;
      from: HexTile;
      to: HexTile;
      alternate: boolean;
      spellId?: SpellId;
      element?: Element;
      absorbed?: boolean;
      cone?: HexTile[];
      direction?: HexTile;
      missiles?: HexTile[];
      additionalHits?: { target: number; to: HexTile; damage: number; dead: boolean }[];
      damage: number;
      critical: boolean;
      dead: boolean;
    }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "raiseShield" }
  | { type: "switch"; set: SetId; actor: number }
  | { type: "end" };
function canHeal(caster: Character, target: Character) {
  return target.player === caster.player && injured(target);
}

function injured(target: Character) {
  return target.hp > 0 && target.hp < target.maxHP;
}

export class CombatManager {
  readonly grid: HexGrid;
  readonly paths: Pathfinder;
  readonly units: Character[];
  readonly turns: TurnManager;
  private readonly history = new CombatLog();
  get log() {
    return this.history.lines;
  }
  get messages() {
    return this.history.messages;
  }
  private record(kind: MessageKind, message: string) {
    const line = this.history.append({
      kind,
      wave: this.wave,
      round: this.turns?.round ?? 0,
      message,
    });
    if (kind === "result") learnFromCombatLine(line, this.units, this.wave, this.config);
  }
  private recordOutcome(
    actor: Character,
    target: Character,
    action: Ability,
    damage: number,
    message: string,
    attempt?: AttackRoll,
  ) {
    const line = this.history.append({
      kind: "outcome",
      wave: this.wave,
      round: this.turns.round,
      message,
      outcome: {
        actor: actor.id,
        tier: actor.player ? undefined : tier(actor, this.config),
        target: target.id,
        action,
        damage,
        attempt: attempt && { ...attempt, protection: visibleProtection(target, this.config) },
      },
    });
    learnFromCombatLine(line, this.units, this.wave, this.config);
  }
  result: "Victory" | "Defeat" | null = null;

  constructor(
    private random: Random = Math.random,
    readonly config: Rules = rules,
    readonly wave: Wave = 1,
    previous: readonly Character[] = [],
    private opening = false,
  ) {
    const { columns, rows, radius, blocked } = config;
    this.grid = new HexGrid(columns, rows, radius);
    this.paths = new Pathfinder(this.grid);
    for (const [cell, level] of config.relief.levels) {
      const tile = this.grid.cell(...cell);
      if (tile) tile.elevation = level;
    }
    for (const [a, b, kind] of config.relief.edges) {
      const tile = this.grid.cell(...a),
        next = this.grid.cell(...b);
      if (tile && next && distance(tile, next) === 1) {
        tile.crossings ??= new Map();
        tile.crossings.set(next.id, kind);
      }
    }
    this.record("wave", `Wave ${wave} of 2`);
    for (const [column, row] of blocked) {
      const tile = this.grid.cell(column, row);
      if (tile) {
        tile.blocked = true;
        tile.terrain = config.terrain[`${column},${row}`];
      }
    }
    const slots = roster(config, wave);
    this.units = slots.map((slot, id) => {
      const [col, row] = slot.spawn.cell;
      const spawn = this.grid.cell(col, row);
      const tile = spawn && walkable(spawn) ? spawn : this.grid.tiles.find(walkable);
      if (!tile) throw Error("Each combatant needs a unique spawn tile.");
      tile.occupant = id;
      const roll = die(random, 20);
      const hero = slot.spawn.player
        ? previous.find((u) => u.instanceKey === slot.instanceKey)
        : undefined;
      const unit = character(id, tile, roll, config, hero?.level, hero?.activeSet, slot);
      if (unit.player) unit.spellIds = loadout(unit, this.config, hero?.spellIds);
      if (hero) {
        unit.hp = hero.hp;
        unit.mp = Math.min(hero.mp, unit.maxMP);
        unit.potionCharges = hero.potionCharges;
        unit.secondWindCharges = hero.secondWindCharges;
        unit.channelDivinityCharges = hero.channelDivinityCharges;
        if (!unit.hp) tile.occupant = null;
      }
      if (wave === 2 && !unit.player) {
        unit.maxHP = Math.ceil(unit.maxHP * config.reinforcementHpMultiplier);
        unit.hp = unit.maxHP;
      }
      this.record(
        "initiative",
        `${unit.name} initiative · d20 (${roll}) + ${unit.initiativeBonus} = ${unit.initiative}`,
      );
      return unit;
    });
    this.turns = new TurnManager(this.units.filter((unit) => unit.hp > 0));
    this.announce();
  }
  private readonly rest = new RestManager();
  get recovery() {
    return this.rest.summary;
  }
  get upcomingRest() {
    return this.canAdvance ? scheduledRest(this.wave + 1, this.config.rest) : null;
  }
  get preparing() {
    return this.opening || this.canAdvance;
  }
  beginBattle() {
    if (!this.opening || this.result) return false;
    this.opening = false;
    return true;
  }
  prepareSpell(id: number, spellId: SpellId, active: boolean) {
    const unit = this.units[id];
    if (
      !this.preparing ||
      !unit?.player ||
      !unit.knownSpellIds.includes(spellId) ||
      unit.spellIds.includes(spellId) === active
    )
      return false;
    const desired = active
      ? [...unit.spellIds, spellId]
      : unit.spellIds.filter((key) => key !== spellId);
    const next = loadout(unit, this.config, desired);
    if (next.length !== desired.length) return false;
    unit.spellIds = next;
    return true;
  }
  get canAdvance() {
    return this.result === "Victory" && this.wave === 1;
  }
  nextWave() {
    if (!this.canAdvance) return null;
    const next = new CombatManager(this.random, this.config, 2, this.units);
    next.history.prependHistory(this.history);
    return next;
  }
  get didLevelUp() {
    return this.result === "Victory" && this.wave % this.config.wavesPerLevel === 0;
  }
  private levelUpParty() {
    const slots = roster(this.config, this.wave);
    // Include fallen allies without returning them to the finished encounter.
    for (const hero of this.units) {
      if (!hero.player) continue;
      Object.assign(
        hero,
        statsAtLevel(slots[hero.id], hero.level + 1, this.config, hero.activeSet),
        { spellIds: hero.spellIds },
      );
      hero.mp = Math.min(hero.mp, hero.maxMP);
      const { gain, proficiencyGain } = hero;
      const proficiency = proficiencyGain
        ? ` · Proficiency +${proficiencyGain.before} → +${proficiencyGain.after}`
        : "";
      const change = gain ? ` · ${attributeNames[gain.stat]} ${gain.before} → ${gain.after}` : "";
      this.record(
        "levelUp",
        `${hero.name} reached level ${hero.level} · +${hero.hpPerLevel} max HP (${hero.maxHP})${change}${proficiency}`,
      );
    }
  }
  private rewardVictory() {
    if (this.didLevelUp) this.levelUpParty();
    const type = scheduledRest(this.wave, this.config.rest);
    if (type) {
      const summary = this.rest.resolve(type, this.wave, this.units, this.config);
      this.record(
        "rest",
        `${type === "short" ? "Short" : "Long"} rest · ${summary.members.map(({ name, hp, mp, potion, secondWind }) => `${name} +${hp.gain} HP${mp.max ? ` +${mp.gain} MP` : ""}${potion.gain ? " · Potion refilled" : ""}${secondWind.gain ? " · Second Wind restored" : ""}`).join(" · ")}`,
      );
    }
  }
  get active() {
    return this.turns.active;
  }
  private announce() {
    this.record("turn", `Round ${this.turns.round} · ${this.active.name}’s turn`);
  }
  movementAP(path: HexTile[]) {
    if (!path.length) return 0;
    const actor = this.active;
    let cost = Math.ceil(path.length / actor.speed) * this.config.moveCost;
    let previous = actor.tile;
    for (const tile of path) {
      if (crossing(previous, tile) === "ladder") cost++;
      previous = tile;
    }
    return cost;
  }
  movePath(tile: HexTile) {
    const actor = this.active;
    const path = this.travelPath(tile);
    if (!path?.length) return;
    if (path.length <= actor.speed && this.movementAP(path) <= actor.ap) return path;
    // A cheaper multi-Move detour can exceed the step limit for a single Move.
    if (distance(actor.tile, tile) > actor.speed) return;
    return this.paths.routes(actor.tile, actor.speed, actor.ap - this.config.moveCost).get(tile);
  }
  travelPath(tile: HexTile) {
    return this.paths.path(
      this.active.tile,
      tile,
      0,
      undefined,
      this.active.speed / this.config.moveCost,
    );
  }
  reachable() {
    if (this.result || this.active.ap < this.config.moveCost) return new Map<HexTile, number>();
    return this.paths.reachable(
      this.active.tile,
      this.active.speed,
      this.active.ap - this.config.moveCost,
    );
  }
  // Both targeting and execution use the same ability requirements.
  private abilities(): TargetedAbility[] {
    const actor = this.active;
    const hostile = (target: Character) => target.player !== actor.player;
    const abilities: TargetedAbility[] = [];
    abilities.push({
      type: "attack",
      label: "Attack",
      cost: this.config.attackCost,
      range: actor.range,
      accepts: hostile,
    });
    for (const id of actor.spellIds) {
      const spell = this.config.spells[id];
      if (actor.mp < spell.mp || spell.kind === "teleport") continue;
      abilities.push({
        spellId: id,
        type: id,
        label: spell.name,
        cost: spell.ap,
        range: spell.range,
        accepts:
          spell.kind === "healing"
            ? (target) => canHeal(actor, target)
            : isSupport(id)
              ? (target) =>
                  target.player === actor.player && target !== actor && allowsEffect(target, id)
              : (target) => hostile(target) && allowsEffect(target, id),
      });
    }
    for (const id of actor.featIds) {
      const feat = this.config.feats[id];
      if (actor.attack !== feat.weapon || (id === "huntedShot" && actor.huntedShotUsed)) continue;
      abilities.push({
        type: id,
        label: feat.name,
        cost: feat.ap,
        range: actor.range,
        accepts:
          id === "huntedShot" ? (target) => hostile(target) && actor.preyId === target.id : hostile,
      });
    }
    return abilities;
  }
  coverSources() {
    const actor = this.active;
    if (this.result || actor.ap < this.config.coverCost || protection(actor)) return [];
    return this.grid.neighbors(actor.tile).filter(eligible);
  }
  healingPreview(id: HealingId, target: Character, caster = this.active) {
    const spell = this.config.spells[id];
    const bonus = caster.castingModifier ?? 0;
    const missing = target.maxHP - target.hp;
    return { bonus, min: Math.min(missing, 1 + bonus), max: Math.min(missing, spell.die + bonus) };
  }
  // The party regroups between waves. No battlefield positions or turns apply.
  get intermissionHealers() {
    if (!this.canAdvance) return [];
    return this.units.filter((u) => u.player && u.hp > 0 && u.spellIds.some(isHealing));
  }
  get intermissionTargets() {
    return this.canAdvance ? this.units.filter((u) => u.player && injured(u)) : [];
  }
  healBetweenWaves(casterId: number, id: HealingId, targetId: number) {
    const caster = this.intermissionHealers.find((u) => u.id === casterId);
    const target = this.units[targetId];
    if (
      !caster ||
      !isHealing(id) ||
      !caster.spellIds.includes(id) ||
      !target ||
      !canHeal(caster, target) ||
      caster.mp < this.config.spells[id].mp
    )
      return null;
    return this.applyHealing(caster, id, target);
  }
  private applyHealing(unit: Character, id: HealingId, target: Character) {
    const spell = this.config.spells[id];
    const { bonus, max } = this.healingPreview(id, target, unit);
    const roll = die(this.random, spell.die);
    const healing = Math.min(max, roll + bonus);

    unit.mp -= spell.mp;
    target.hp += healing;
    this.record(
      "heal",
      `${unit.name} · ${spell.name} → ${target.name} · d${spell.die} (${roll}) + ${bonus} ${attributeNames[unit.castingAttribute ?? unit.primary]} · +${healing} HP (${target.hp}/${target.maxHP}) · −${spell.mp} MP · ${unit.mp}/${unit.maxMP} MP remaining`,
    );
    return healing;
  }
  // Test melee contact separately from the shot's line to its selected target.
  threatPenalty(unit: Character, from = unit.tile) {
    if (unit.hp <= 0) return 0;
    const threatened = this.grid.neighbors(from).some((tile) => {
      const other = tile.occupant === null ? undefined : this.units[tile.occupant];
      return (
        other &&
        other.hp > 0 &&
        other.player !== unit.player &&
        sight(this.grid, unit, other, this.config, "attack", from).cover !== "full"
      );
    });
    return threatened ? this.config.adjacentRangedPenalty : 0;
  }
  blinkTiles() {
    const unit = this.active,
      spell = this.config.spells.blinkStep;
    if (
      this.result ||
      !unit.spellIds.includes("blinkStep") ||
      unit.mp < spell.mp ||
      unit.ap < spell.ap
    )
      return [];
    return this.grid.tiles.filter(
      (tile) =>
        walkable(tile) &&
        distance(unit.tile, tile) <= spell.range &&
        visible(this.grid, unit.tile, tile),
    );
  }
  private savingThrow(
    target: Character,
    attribute: keyof Character["attributes"],
    dc: number,
    damage: number,
  ) {
    const effect = target.effects.resistance ?? target.effects.bless;
    const extra = effect ? die(this.random, effect.value) : 0;
    if (removeEffect(target, "resistance"))
      this.record("consumeEffect", `${target.name} · Resistance used on this save.`);
    const bonus = savingThrowBonus(target, attribute) + extra;
    const save = basicSave(this.random, bonus, dc, damage, this.config);
    return { ...save, bonus, extra };
  }
  // A cone originates at the casting position. Reserve the spell cost before
  // finding positions, then use the normal movement commands for the chosen path.
  coneCenters() {
    const centers = new Map<HexTile, number>();
    const actor = this.active;
    const {
      moveCost,
      spells: { burningHands: spell },
    } = this.config;
    if (
      this.result ||
      !actor.spellIds.includes("burningHands") ||
      actor.mp < spell.mp ||
      actor.ap < spell.ap
    )
      return centers;
    const budget = Math.floor((actor.ap - spell.ap) / moveCost) * actor.speed;
    const positions = this.paths.reachable(actor.tile, budget);
    positions.set(actor.tile, 0);
    for (const tile of positions.keys()) {
      if (
        this.turns.order.some(
          (u) =>
            u.player !== actor.player &&
            distance(tile, u.tile) <= spell.range &&
            visible(this.grid, tile, u.tile),
        )
      ) {
        const path = this.travelPath(tile);
        if (!path) continue;
        const cost = spell.ap + this.movementAP(path);
        if (cost <= actor.ap) centers.set(tile, cost);
      }
    }
    return centers;
  }
  conePlan(center: HexTile, direction: HexTile): TileAction | undefined {
    const actor = this.active,
      spell = this.config.spells.burningHands;
    if (
      this.grid.tiles[direction.id] !== direction ||
      center === direction ||
      this.grid.tiles[center.id] !== center ||
      (!walkable(center) && center !== actor.tile)
    )
      return;
    const path = this.travelPath(center);
    if (!path || (path.length && !actor.speed)) return;
    const cost = spell.ap + this.movementAP(path);
    if (cost > actor.ap) return;
    const area = this.burningHands(direction, center);
    const target = this.targets("burningHands", center).find((u) => area.victims.includes(u));
    if (!target) return;
    return {
      type: path.length ? "approach-burningHands" : "burningHands",
      ability: "burningHands",
      label: path.length ? `Move ${path.length} · ${spell.name}` : spell.name,
      path,
      cost,
      mp: spell.mp,
      commands: [
        ...this.movementCommands(path),
        { type: "burningHands", tile: target.tile, direction },
      ],
    };
  }
  burningHands(aim: HexTile, from = this.active.tile) {
    const spell = this.config.spells.burningHands;
    const tiles = coneTiles(this.grid, from, aim, spell.range);
    const victims = this.turns.order.filter(
      (u) =>
        u !== this.active &&
        (spell.friendlyFire || u.player !== this.active.player) &&
        tiles.includes(u.tile),
    );
    return { tiles, victims };
  }
  preview(
    target: Character,
    ability: Ability = "attack",
    from = this.active.tile,
    element?: Element,
  ) {
    const line = sight(this.grid, this.active, target, this.config, ability, from);
    if (
      isSupport(ability) ||
      ability === "sacredFlame" ||
      ability === "blinkStep" ||
      ability === "burningHands" ||
      isHealing(ability) ||
      line.cover === "full"
    )
      return { ...line, stats: null, secondShot: undefined };
    return {
      ...line,
      secondShot:
        ability === "huntedShot"
          ? previewAttack(
              {
                ...this.active,
                attacks: this.active.attacks + this.config.feats.huntedShot.attackSteps,
              },
              { ...target, effects: { ...target.effects, guidingBolt: undefined } },
              this.config,
              ability,
              line.bonus,
              this.threatPenalty(this.active, from),
            )
          : undefined,
      stats: previewAttack(
        this.active,
        target,
        this.config,
        ability,
        line.bonus,
        this.threatPenalty(this.active, from),
        element,
      ),
    };
  }
  approach(target: Character, range: number) {
    return this.paths.path(
      this.active.tile,
      target.tile,
      range,
      (from) => sight(this.grid, this.active, target, this.config, "attack", from).cover !== "full",
      this.active.speed / this.config.moveCost,
    );
  }
  targets(type: Ability = "attack", from = this.active.tile) {
    const unit = this.active;
    const ability = this.abilities().find((a) => a.type === type);
    if (this.result || !ability || unit.ap < ability.cost) return [];
    return this.turns.order.filter(
      (target) =>
        ability.accepts(target) &&
        distance(from, target.tile) <= ability.range &&
        sight(this.grid, unit, target, this.config, type, from).cover !== "full",
    );
  }
  missileCast(targets: readonly Character[], from = this.active.tile): MissileCast {
    return {
      type: "missile",
      actor: this.active,
      round: this.turns.round,
      from,
      targets: targets.map((unit) => ({ unit, tile: unit.tile })),
    };
  }
  focusedMissiles(target: Character, from = this.active.tile) {
    return this.missileCast(Array(this.config.spells.missile.projectiles).fill(target), from);
  }
  private movementCommands(path: HexTile[]): Command[] {
    const commands: Command[] = [];
    for (let i = 0; i < path.length; i += this.active.speed) {
      commands.push({ type: "move", tile: path[Math.min(i + this.active.speed, path.length) - 1] });
    }
    return commands;
  }
  // Rebuild the approach before spending even the first movement AP.
  missilePlan(cast: MissileCast) {
    const { actor, round, from, targets } = cast;
    const { missile } = this.config.spells;
    if (
      this.result ||
      actor !== this.active ||
      actor.hp <= 0 ||
      round !== this.turns.round ||
      this.grid.tiles[from.id] !== from ||
      !Number.isSafeInteger(missile.projectiles) ||
      missile.projectiles < 1
    )
      return null;
    const path = actor.tile === from ? [] : this.travelPath(from);
    if (!path || (path.length && actor.speed <= 0)) return null;
    const cost = missile.ap + this.movementAP(path);
    if (cost > actor.ap) return null;
    const eligible = this.targets("missile", from).filter(
      (u) => u.hp > 0 && u.tile.occupant === u.id && this.grid.tiles[u.tile.id] === u.tile,
    );
    if (!eligible.length) return null;
    const complete =
      Array.isArray(targets) &&
      targets.length === missile.projectiles &&
      Array.from(targets).every((t) => t && eligible.includes(t.unit) && t.tile === t.unit.tile);
    const commands = complete ? [...this.movementCommands(path), cast] : [];
    return { path, cost, eligible, commands };
  }
  get secondWindLimit() {
    const unit = this.active;
    const ability = unit.secondWind;
    if (
      this.opening ||
      this.result ||
      !ability ||
      !injured(unit) ||
      unit.secondWindCharges <= 0 ||
      unit.ap < ability.ap
    )
      return 0;
    return Math.min(unit.maxHP - unit.hp, ability.die + unit.level);
  }
  private potionLimit(unit: Character) {
    if (unit.potionCharges <= 0 || !injured(unit)) return 0;
    const { sides, bonus } = this.config.equipment.healingPotion;
    return Math.min(unit.maxHP - unit.hp, 2 * sides + bonus);
  }
  get potionHealingLimit() {
    return this.result || this.active.ap < this.config.potionCost
      ? 0
      : this.potionLimit(this.active);
  }
  private drinkPotion(unit: Character, limit: number) {
    const { sides, bonus } = this.config.equipment.healingPotion;
    const first = die(this.random, sides),
      second = die(this.random, sides);
    const healed = Math.min(limit, first + second + bonus);
    unit.hp += healed;
    unit.potionCharges--;
    this.record(
      "potion",
      `${unit.name} drinks a potion · +${healed} HP (2d${sides} + ${bonus} = ${first} + ${second} + ${bonus} · ${unit.hp}/${unit.maxHP}).`,
    );
    return healed;
  }
  preparationPotion(id: number) {
    const unit = this.units[id];
    if (!this.canAdvance || !unit?.player) return null;
    const max = this.potionLimit(unit);
    return max ? { min: Math.min(max, 2 + this.config.equipment.healingPotion.bonus), max } : null;
  }
  drinkBetweenWaves(id: number) {
    const preview = this.preparationPotion(id);
    return preview ? this.drinkPotion(this.units[id], preview.max) : null;
  }
  // Preview and commit share the same validation and derived values.
  switchPreview(id: number, set: SetId) {
    const unit = this.units[id];
    if (
      !unit?.player ||
      !unit.classId ||
      unit.activeSet === set ||
      (this.result && !this.canAdvance)
    )
      return null;
    const definition = this.config.classes[unit.classId];
    if (!validSet(definition.equipment, set, this.config.equipment, definition)) return null;
    const cost = this.preparing ? 0 : this.config.switchCost;
    if (!this.preparing && (unit !== this.active || unit.hp <= 0 || unit.ap < cost)) return null;
    const profile = combatProfile(unit.attributes, definition, this.config, set, unit.level);
    const raisedShieldBonus =
      profile.equipment?.shield && unit.equipment?.shield ? unit.raisedShieldBonus : 0;
    return { cost, profile: { ...profile, raisedShieldBonus } };
  }
  private equip(id: number, set: SetId) {
    const change = this.switchPreview(id, set);
    if (!change) return false;
    const unit = this.units[id];
    Object.assign(unit, change.profile);
    unit.ap -= change.cost;
    this.record(
      "switch",
      `${unit.name} switches to set ${set} · ${unit.mainHand} · ${change.cost} AP · AC ${armorClass(unit)}.`,
    );
    return true;
  }
  prepareSet(id: number, set: SetId) {
    return this.preparing && this.equip(id, set);
  }
  get canRaiseShield() {
    return (
      !this.result &&
      !!this.active.equipment?.shield &&
      !this.active.raisedShieldBonus &&
      this.active.ap >= this.config.raiseShieldCost
    );
  }
  get huntPrey() {
    const id = this.active.classId;
    return id ? this.config.classes[id].huntPrey : undefined;
  }
  huntPlan(tile: HexTile): (TileAction & { target: Character }) | undefined {
    const hunter = this.active;
    const hunt = this.huntPrey;
    const target = tile.occupant === null ? undefined : this.units[tile.occupant];
    if (
      this.result ||
      !hunt ||
      hunter.ap < hunt.ap ||
      !target ||
      target.tile !== tile ||
      !target.hp ||
      target.player === hunter.player ||
      distance(hunter.tile, tile) > hunt.range ||
      !visible(this.grid, hunter.tile, tile)
    )
      return;
    return {
      type: "huntPrey",
      label: "Hunt Prey",
      cost: hunt.ap,
      path: [],
      target,
      commands: [{ type: "huntPrey", tile }],
    };
  }
  tileActions(tile: HexTile): TileAction[] {
    const actor = this.active;
    if (this.result || !actor.player || this.grid.tiles[tile.id] !== tile) return [];
    const { moveCost } = this.config;
    const shelters = this.coverSources().map(
      (source): TileAction => ({
        type: "cover",
        source,
        cost: this.config.coverCost,
        path: [],
        commands: [{ type: "cover", tile: source }],
      }),
    );
    if (tile.blocked) return shelters.filter((action) => action.source === tile);
    const choices: TileAction[] = [];
    if (tile === actor.tile) {
      const actions: TileAction[] = this.canRaiseShield
        ? [
            {
              type: "raiseShield",
              cost: this.config.raiseShieldCost,
              path: [],
              commands: [{ type: "raiseShield" }],
            },
          ]
        : [];
      if (this.potionHealingLimit)
        actions.push({
          type: "potion",
          cost: this.config.potionCost,
          path: [],
          commands: [{ type: "potion" }],
        });
      if (actor.secondWind && this.secondWindLimit)
        actions.push({
          type: "secondWind",
          label: `Second Wind · 1d${actor.secondWind.die}+${actor.level} HP`,
          cost: actor.secondWind.ap,
          path: [],
          commands: [{ type: "secondWind" }],
        });
      choices.push(...actions, ...shelters);
    }
    const occupant = tile.occupant === null ? undefined : this.units[tile.occupant];
    // A selected landing hex fixes the route. For a unit, find the closest
    // legal destination separately for each distinct ability range.
    const routes = new Map<number, HexTile[] | null>();
    const route = (range: number) => {
      if (occupant === actor) return [];
      if (!routes.has(range))
        routes.set(
          range,
          occupant ? this.approach(occupant, range) : (this.movePath(tile) ?? null),
        );
      return routes.get(range);
    };
    if (!occupant) {
      const path = route(0);
      if (!path?.length || path.length > actor.speed || moveCost > actor.ap) return [];
      choices.push({
        type: "move",
        cost: this.movementAP(path),
        path,
        commands: [{ type: "move", tile }],
      });
    }
    for (const ability of this.abilities()) {
      if (
        ability.type === "burningHands" ||
        ability.cost > actor.ap ||
        (occupant && !ability.accepts(occupant))
      )
        continue;
      const path = route(occupant ? ability.range : 0);
      if (!path || (path.length && actor.speed <= 0)) continue;
      const moves = path.length ? Math.ceil(path.length / actor.speed) : 0;
      const cost = this.movementAP(path) + ability.cost;
      if (cost > actor.ap) continue;
      const destination = path.at(-1) ?? actor.tile;
      for (const target of occupant ? [occupant] : this.turns.order) {
        if (
          (target === actor && path.length > 0) ||
          !ability.accepts(target) ||
          distance(destination, target.tile) > ability.range ||
          sight(this.grid, actor, target, this.config, ability.type, destination).cover === "full"
        )
          continue;
        const commands = this.movementCommands(path);
        commands.push(
          ability.type === "missile"
            ? this.focusedMissiles(target, destination)
            : { type: ability.type, tile: target.tile },
        );
        choices.push({
          ability: ability.type,
          mp: ability.spellId ? this.config.spells[ability.spellId].mp : undefined,
          type: !moves
            ? ability.type
            : ability.type === "attack"
              ? "approach"
              : `approach-${ability.type}`,
          label: !moves
            ? ability.label
            : `Move to ${ability.label === "Attack" ? "attack" : ability.label}`,
          cost,
          path,
          target,
          commands,
        });
      }
    }
    return choices;
  }
  private applyDamage(target: Character, damage: number) {
    target.hp = Math.max(0, target.hp - damage);
    if (target.hp) return;
    target.tile.occupant = null;
    target.shelter = undefined;
    target.ap = 0;
    for (const hunter of this.units) if (hunter.preyId === target.id) hunter.preyId = undefined;
    this.turns.remove(target);
    this.record("defeat", `${target.name} defeated.`);
  }
  private *strike(
    unit: Character,
    target: Character,
    ability: Pick<TargetedAbility, "type" | "label" | "spellId">,
    element?: Element,
    reaction = false,
    volley?: { rawDamage: number },
  ): Generator<ReactionPrompt, Resolution, boolean> {
    const cast = ability.spellId ? this.config.spells[ability.spellId] : undefined;
    const line = sight(this.grid, unit, target, this.config, ability.type);
    const stats = attackStats(
      reaction ? { ...unit, attacks: 0 } : unit,
      target,
      this.config,
      ability.type,
      line.bonus,
      this.threatPenalty(unit),
    );

    const roll = calculateAttack(unit, target, this.config, this.random, ability.type, stats);
    const type =
      ability.type === "chromaticOrb"
        ? element
        : cast?.kind === "bolt" || cast?.kind === "strike"
          ? cast.damage
          : unit.equipment?.weapon.damageType;
    if (removeEffect(target, "guidingBolt"))
      this.record("consumeEffect", `${target.name} · Guiding Bolt used on this attack.`);
    if (
      roll.dice.length &&
      (ability.type === "guidingBolt" ||
        ability.type === "shockingGrasp" ||
        ability.type === "frostBolt")
    )
      applyEffect(target, unit, ability.type, this.config);
    if (type) {
      // Apply only the increment so resistance rounds once across both hits.
      const previous = volley?.rawDamage ?? 0;
      if (volley) volley.rawDamage += roll.damage;
      roll.damage =
        typedDamage(previous + roll.damage, type, target.defenses) -
        typedDamage(previous, type, target.defenses);
    }
    if (!reaction) unit.attacks += stats.attackSteps;
    // Natural melee attacks without a weapon also deal physical damage.
    if (
      roll.damage > 0 &&
      ((!cast && !type) || type === "piercing" || type === "slashing" || type === "bludgeoning") &&
      canReact(target, "shieldBlock")
    ) {
      const reductionDie = this.config.shieldBlockDie;
      if (
        !target.player ||
        (yield {
          type: "reaction",
          id: "shieldBlock",
          reactor: target,
          opponent: unit,
          damage: roll.damage,
          reductionDie,
        })
      ) {
        target.reactionAvailable = false;
        const block = die(this.random, reductionDie);
        const prevented = Math.min(roll.damage, block + target.proficiencyBonus);
        this.record(
          "shieldBlock",
          `${target.name} · Shield Block · d${reductionDie} (${block}) + ${target.proficiencyBonus} · prevented ${prevented} of ${roll.damage} damage.`,
        );
        roll.damage -= prevented;
      }
    }
    const event: Resolution = {
      type: "attack",
      actor: unit.id,
      target: target.id,
      alternate: unit.swings++ % 2 === 1,
      from: unit.tile,
      to: target.tile,
      spellId: ability.spellId,
      element: ability.type === "chromaticOrb" ? element : undefined,
      absorbed: roll.dice.length > 0 && roll.damage === 0,
      damage: roll.damage,
      critical: roll.degree === "Critical success",
      dead: target.hp <= roll.damage,
    };
    const damageType =
      cast?.kind === "bolt" || cast?.kind === "strike"
        ? ` ${type}`
        : ` + ${stats.damageBonus}${unit.equipment ? ` ${unit.equipment.weapon.damageType}` : ""}`;
    const damage = roll.dice.length
      ? ` · ${stats.count > 1 ? stats.count : ""}d${stats.weaponDie} (${roll.dice.join(" + ")})${damageType}${roll.degree === "Critical success" ? " doubled" : ""} → ${roll.damage} damage${type && target.defenses[type] ? ` · ${target.defenses[type]}` : ""}`
      : " · miss";
    this.recordOutcome(
      unit,
      target,
      ability.type,
      roll.damage,
      `${unit.name}${reaction || ability.type !== "attack" ? ` · ${ability.label}` : unit.equipment ? ` · ${unit.attackLabel}` : ""} → ${target.name} · d20 (${roll.roll}) + ${stats.attackBonus}${roll.blessing ? ` + ${roll.blessing} (Bless)` : ""}${roll.aimBonus ? ` + ${roll.aimBonus} (aim)` : ""} − ${roll.penalty}${stats.adjacentPenalty ? ` − ${stats.adjacentPenalty} (adjacent hostile)` : ""} = ${roll.total} vs AC ${stats.ac}${line.cover === "none" ? "" : ` (${line.cover} cover ${line.ignored ? "ignored" : `+${line.bonus}`})`} · ${roll.degree}${damage}${cast?.mp ? ` · −${cast.mp} MP` : ""}${roll.dice.length && cast?.kind === "strike" && "turns" in cast ? ` · ${cast.detail}` : ""}`,
      { hit: roll.dice.length > 0, roll: roll.roll, total: roll.total, cover: line.bonus },
    );
    this.applyDamage(target, roll.damage);
    return event;
  }

  // Synchronous simulations pass on optional player reactions by default.
  execute(
    command: Command,
    decide: (prompt: ReactionPrompt) => boolean = () => false,
  ): Resolution | null {
    const action = this.resolve(command);
    let step = action.next();
    while (!step.done) step = action.next(step.value.type === "reaction" && decide(step.value));
    return step.value;
  }
  // A single command may pause for a decision or play a partial path before a strike.
  // No other command can commit until the interrupted action finishes.
  private resolving = false;
  *resolve(command: Command): Generator<ReactionPrompt | Resolution, Resolution | null, boolean> {
    if (this.resolving) return null;
    this.resolving = true;
    try {
      return yield* this.perform(command);
    } finally {
      this.resolving = false;
    }
  }
  private *perform(
    command: Command,
  ): Generator<ReactionPrompt | Resolution, Resolution | null, boolean> {
    if (this.opening || this.result) return null;
    const unit = this.active;
    const { moveCost, attackCost } = this.config;
    const from = unit.tile;
    let event: Resolution;
    if (command.type === "end") {
      event = { type: "end" };
      this.record("end", `${unit.name} ended the turn.`);
    } else if (command.type === "switch") {
      if (!this.equip(unit.id, command.set)) return null;
      event = { ...command, actor: unit.id };
    } else if (command.type === "huntPrey") {
      const plan = this.huntPlan(command.tile);
      if (!plan) return null;
      unit.ap -= plan.cost;
      unit.preyId = plan.target.id;
      event = { type: "huntPrey", actor: unit.id, target: plan.target.id };
      this.record("huntPrey", `${unit.name} · Hunt Prey · ${plan.target.name}`);
    } else if (command.type === "cover") {
      if (!this.coverSources().includes(command.tile)) return null;
      unit.ap -= this.config.coverCost;
      unit.shelter = { source: command.tile, position: from, terrain: command.tile.terrain };
      event = command;
      this.record(
        "cover",
        `${unit.name} takes cover · heavy protection across hex ${command.tile.id}.`,
      );
    } else if (command.type === "secondWind") {
      const limit = this.secondWindLimit;
      const ability = unit.secondWind;
      if (!limit || !ability) return null;
      const roll = die(this.random, ability.die);
      const healing = Math.min(limit, roll + unit.level);
      unit.ap -= ability.ap;
      unit.secondWindCharges--;
      unit.hp += healing;
      this.record(
        "secondWind",
        `${unit.name} · Second Wind · +${healing} HP (1d${ability.die} (${roll}) + ${unit.level} · ${unit.hp}/${unit.maxHP})`,
      );
      event = { type: "heal", actor: unit.id, target: unit.id, from, to: from, healing };
    } else if (command.type === "potion") {
      const limit = this.potionHealingLimit;
      if (!limit) return null;
      this.drinkPotion(unit, limit);
      unit.ap -= this.config.potionCost;
      event = { type: "potion" };
    } else if (command.type === "raiseShield") {
      if (!this.canRaiseShield) return null;
      unit.ap -= this.config.raiseShieldCost;
      unit.raisedShieldBonus = this.config.raiseShieldBonus;
      event = { type: "raiseShield" };
      this.record(
        "raiseShield",
        `${unit.name} uses Raise Shield · +${unit.raisedShieldBonus} AC (${armorClass(unit)}) until next turn.`,
      );
    } else if (command.type === "blinkStep") {
      if (!this.blinkTiles().includes(command.tile)) return null;
      const spell = this.config.spells.blinkStep;
      unit.ap -= spell.ap;
      unit.mp -= spell.mp;
      unit.shelter = undefined;
      from.occupant = null;
      unit.tile = command.tile;
      unit.tile.occupant = unit.id;
      event = { type: "blinkStep", from, to: unit.tile, actor: unit.id };
      this.record(
        "teleport",
        `${unit.name} · Blink Step · ${distance(from, unit.tile)} hexes · −${spell.mp} MP`,
      );
    } else if (command.type === "move") {
      if (unit.ap < moveCost || this.grid.tiles[command.tile.id] !== command.tile) return null;
      const path = this.movePath(command.tile);
      if (!path?.length || path.length > unit.speed) return null;
      unit.shelter = undefined;
      unit.ap -= moveCost;
      let start = from;
      let segment: HexTile[] = [];
      let steps = 0;
      for (const next of path) {
        for (const foe of this.turns.order) {
          if (
            foe.player === unit.player ||
            !canReact(foe, "reactiveStrike") ||
            distance(foe.tile, unit.tile) !== 1 ||
            distance(foe.tile, next) <= foe.range ||
            !visible(this.grid, foe.tile, unit.tile)
          )
            continue;
          if (segment.length) {
            yield { type: "move", actor: unit.id, from: start, path: segment };
            start = unit.tile;
            segment = [];
          }
          if (foe.player) {
            const { hit, critical, min, max } = previewAttack(
              { ...foe, attacks: 0 },
              unit,
              this.config,
              "attack",
              0,
              0,
            );
            const use = yield {
              type: "reaction",
              id: "reactiveStrike",
              reactor: foe,
              opponent: unit,
              hit,
              critical,
              min,
              max,
            };
            if (!use) continue;
          }
          foe.reactionAvailable = false;
          foe.shelter = undefined;
          const strike = yield* this.strike(
            foe,
            unit,
            { type: "attack", label: "Reactive Strike" },
            undefined,
            true,
          );
          yield strike;
          if (!unit.hp) break;
        }
        if (!unit.hp) break;
        if (crossing(unit.tile, next) === "ladder") unit.ap--;
        unit.tile.occupant = null;
        unit.tile = next;
        next.occupant = unit.id;
        segment.push(next);
        steps++;
      }
      if (steps) this.record("move", `${unit.name} moved ${steps} hex${steps === 1 ? "" : "es"}.`);
      event = { type: "move", actor: unit.id, from: start, path: segment };
    } else {
      const ability = this.abilities().find((a) => a.type === command.type);
      if (!ability) return null;
      const destinations =
        command.type === "missile" &&
        command.from === from &&
        this.missilePlan(command)?.commands.length
          ? command.targets.map((t) => t.unit)
          : [];
      const target =
        command.type === "missile"
          ? destinations[0]
          : this.targets(command.type).find((u) => u.tile === command.tile);
      if (!target) return null;
      if (
        command.type === "burningHands" &&
        command.direction &&
        (this.grid.tiles[command.direction.id] !== command.direction ||
          !this.burningHands(command.direction).victims.includes(target))
      )
        return null;
      if (
        command.type === "chromaticOrb" &&
        (!command.element || !elements.includes(command.element))
      )
        return null;
      const group = [target];
      if (command.type === "bless") {
        const eligible = this.targets("bless");
        for (const tile of command.extra ?? []) {
          const ally = eligible.find((u) => u.tile === tile);
          if (!ally || group.includes(ally) || group.length >= this.config.spells.bless.limit)
            return null;
          group.push(ally);
        }
      }
      unit.ap -= ability.cost;
      if (!isHealing(command.type) && !isSupport(command.type)) unit.shelter = undefined;
      const cast = ability.spellId ? this.config.spells[ability.spellId] : undefined;
      if (cast && cast.kind !== "healing") unit.mp -= cast.mp;
      if (isHealing(command.type)) {
        const healing = this.applyHealing(unit, command.type, target);
        event = {
          type: "heal",
          spellId: command.type,
          actor: unit.id,
          target: target.id,
          from,
          to: target.tile,
          healing,
        };
      } else if (isSupport(command.type)) {
        const spell = this.config.spells[command.type];
        for (const ally of group) applyEffect(ally, unit, command.type, this.config);
        this.record(
          "support",
          `${unit.name} · ${spell.name} → ${group.map((u) => u.name).join(", ")} · ${spell.detail} · −${spell.mp} MP`,
        );
        event = {
          type: "support",
          actor: unit.id,
          target: target.id,
          from,
          to: target.tile,
          spellId: command.type,
        };
      } else if (command.type === "burningHands" || command.type === "sacredFlame") {
        const spell = this.config.spells[command.type];
        const { tiles, victims } =
          spell.kind === "cone"
            ? this.burningHands(command.direction ?? target.tile)
            : { tiles: undefined, victims: [target] };
        const count = spell.kind === "cone" ? spell.dice : unit.cantripDice;
        const dice = Array.from({ length: count }, () => die(this.random, spell.die));
        const total = dice.reduce((a, b) => a + b, 0);
        const dc = unit.spellSaveDC ?? 8;
        this.record(
          "cast",
          `${unit.name} · ${spell.name} · ${count}d${spell.die} (${dice.join(" + ")}) = ${total} ${spell.damage} · −${spell.mp} MP`,
        );
        const [primary, ...additionalHits] = [target, ...victims.filter((u) => u !== target)].map(
          (victim) => {
            const save = this.savingThrow(victim, spell.saveAttribute, dc, total);
            const proficiency = victim.saveProficiencies.includes(spell.saveAttribute)
              ? ` (includes +${victim.proficiencyBonus} proficiency)`
              : "";
            const damage = typedDamage(save.damage, spell.damage, victim.defenses);
            this.recordOutcome(
              unit,
              victim,
              spell.kind === "cone" ? "burningHands" : "sacredFlame",
              damage,
              `${victim.name} · ${attributeNames[spell.saveAttribute]} save d20 (${save.roll}) + ${save.bonus}${proficiency}${save.extra ? ` (includes +${save.extra} magic)` : ""} vs DC ${dc} · ${save.degree} → ${damage} ${spell.damage} damage${victim.defenses[spell.damage] ? ` · ${victim.defenses[spell.damage]}` : ""}`,
            );
            this.applyDamage(victim, damage);
            return { target: victim.id, to: victim.tile, damage, dead: !victim.hp };
          },
        );
        event = {
          type: "attack",
          actor: unit.id,
          from,
          alternate: unit.swings++ % 2 === 1,
          critical: false,
          spellId: command.type,
          cone: tiles,
          direction: tiles ? command.direction : undefined,
          ...primary,
          additionalHits,
        };
      } else if (command.type === "missile") {
        const spell = this.config.spells.missile;

        // Roll in assignment order, then apply one simultaneous hit per enemy.
        const rolls = new Map<Character, number[]>();
        for (const victim of destinations) {
          const hits = rolls.get(victim) ?? [];
          hits.push(die(this.random, spell.die) + spell.bonus);
          rolls.set(victim, hits);
        }
        const [primary, ...additionalHits] = Array.from(rolls, ([victim, hits]) => {
          const damage = typedDamage(
            hits.reduce((sum, n) => sum + n, 0),
            spell.damage,
            victim.defenses,
          );
          this.recordOutcome(
            unit,
            victim,
            "missile",
            damage,
            `${unit.name} · ${spell.name} → ${victim.name} · ${hits.join(" + ")} → ${damage} force damage`,
          );
          this.applyDamage(victim, damage);
          return { target: victim.id, to: victim.tile, damage, dead: !victim.hp };
        });
        event = {
          type: "attack",
          actor: unit.id,
          from,
          alternate: unit.swings++ % 2 === 1,
          critical: false,
          spellId: ability.spellId,
          missiles: destinations.map((u) => u.tile),
          ...primary,
          additionalHits,
        };
        this.record(
          "mana",
          `${spell.name} · −${spell.mp} MP · ${unit.mp}/${unit.maxMP} MP remaining`,
        );
      } else {
        const volley = command.type === "huntedShot" ? { rawDamage: 0 } : undefined;
        if (volley) unit.huntedShotUsed = true;
        event = yield* this.strike(unit, target, ability, command.element, false, volley);
        if (volley && target.hp > 0) {
          yield event;
          event = yield* this.strike(unit, target, ability, command.element, false, volley);
        }
      }
    }
    if (this.turns.order.every((u) => u.player === this.active.player)) {
      this.result = this.active.player ? "Victory" : "Defeat";
      this.record("result", this.result);
      for (const member of this.units) {
        clearEffects(member);
        member.preyId = undefined;
        member.raisedShieldBonus = 0;
        member.shelter = undefined;
      }
      if (this.result === "Victory") this.rewardVictory();
    }
    if (!this.result && !unit.hp) this.announce();
    else if (
      !this.result &&
      (event.type === "end" ||
        (unit.ap < Math.min(moveCost, attackCost) &&
          !this.switchPreview(unit.id, unit.activeSet === 1 ? 2 : 1) &&
          !this.canRaiseShield &&
          !this.secondWindLimit &&
          !this.potionHealingLimit &&
          !this.coverSources().length))
    ) {
      for (const id of this.turns.advance())
        this.record("expire", `${unit.name} · ${this.config.spells[id].name} expired.`);
      this.announce();
    }
    return event;
  }
}
