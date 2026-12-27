import {
  armorClass,
  attributeNames,
  type Character,
  character,
  combatProfile,
  statsAtLevel,
} from "./character";
import {
  type Ability,
  attackStats,
  calculateAttack,
  die,
  previewAttack,
  type Random,
} from "./combat-calculator";
import { type Rules, rules } from "./config";
import { eligible, protection, sight } from "./cover";
import { roster, type Wave } from "./encounters";
import { type SetId, validSet } from "./equipment";
import { distance, HexGrid, type HexTile, walkable } from "./hex-grid";
import { Pathfinder } from "./pathfinder";
import { RestManager, scheduledRest } from "./rest-manager";
import { type HealingId, isHealing, type SpellId } from "./spells";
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
  | { type: "move" | Exclude<Ability, "missile">; tile: HexTile }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "defend" }
  | { type: "switch"; set: SetId }
  | { type: "end" };
export interface TileAction {
  type: "move" | "approach" | `approach-${Ability}` | Ability | "defend" | "potion" | "cover";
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
  | {
      type: "heal";
      spellId: HealingId;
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
      missiles?: HexTile[];
      additionalHits?: { target: number; to: HexTile; damage: number; dead: boolean }[];
      damage: number;
      critical: boolean;
      dead: boolean;
    }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "defend" }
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
  readonly log: string[] = [];
  result: "Victory" | "Defeat" | null = null;

  constructor(
    private random: Random = Math.random,
    readonly config: Rules = rules,
    readonly wave: Wave = 1,
    previous: readonly Character[] = [],
  ) {
    const { columns, rows, radius, blocked } = config;
    this.grid = new HexGrid(columns, rows, radius);
    this.paths = new Pathfinder(this.grid);
    this.log.push(`Wave ${wave} of 2`);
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
      if (hero) {
        unit.hp = hero.hp;
        unit.mp = hero.mp;
        unit.channelDivinityCharges = hero.channelDivinityCharges;
        if (!unit.hp) tile.occupant = null;
      }
      if (wave === 2 && !unit.player) {
        unit.maxHP = Math.ceil(unit.maxHP * config.reinforcementHpMultiplier);
        unit.hp = unit.maxHP;
      }
      this.log.push(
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
  get canAdvance() {
    return this.result === "Victory" && this.wave === 1;
  }
  nextWave() {
    if (!this.canAdvance) return null;
    const next = new CombatManager(this.random, this.config, 2, this.units);
    next.log.unshift(...this.log);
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
      );
      const { gain } = hero;
      const change = gain ? ` · ${attributeNames[gain.stat]} ${gain.before} → ${gain.after}` : "";
      this.log.push(
        `${hero.name} reached level ${hero.level} · +${hero.hpPerLevel} max HP (${hero.maxHP})${change}`,
      );
    }
  }
  private rewardVictory() {
    if (this.didLevelUp) this.levelUpParty();
    const type = scheduledRest(this.wave, this.config.rest);
    if (type) {
      const summary = this.rest.resolve(type, this.wave, this.units, this.config);
      this.log.push(
        `${type === "short" ? "Short" : "Long"} rest · ${summary.members.map(({ name, hp, mp }) => `${name} +${hp.gain} HP${mp.max ? ` +${mp.gain} MP` : ""}`).join(" · ")}`,
      );
    }
  }
  get active() {
    return this.turns.active;
  }
  private announce() {
    this.log.push(`Round ${this.turns.round} · ${this.active.name}’s turn`);
  }
  reachable() {
    if (this.result || this.active.ap < this.config.moveCost) return new Map<HexTile, number>();
    return this.paths.reachable(this.active.tile, this.active.speed);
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
      if (actor.mp < spell.mp) continue;
      abilities.push({
        spellId: id,
        type: id,
        label: spell.name,
        cost: spell.ap,
        range: spell.range,
        accepts: spell.kind === "healing" ? (target) => canHeal(actor, target) : hostile,
      });
    }
    for (const id of actor.featIds) {
      const feat = this.config.feats[id];
      if (actor.attack !== feat.weapon) continue;
      abilities.push({
        type: id,
        label: feat.name,
        cost: feat.ap,
        range: actor.range,
        accepts: hostile,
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
    this.log.push(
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
  preview(target: Character, ability: Ability = "attack", from = this.active.tile) {
    const line = sight(this.grid, this.active, target, this.config, ability, from);
    if (isHealing(ability) || line.cover === "full") return { ...line, stats: null };
    return {
      ...line,
      stats: previewAttack(
        this.active,
        target,
        this.config,
        ability,
        line.bonus,
        this.threatPenalty(this.active, from),
      ),
    };
  }
  approach(target: Character, range: number) {
    return this.paths.path(
      this.active.tile,
      target.tile,
      range,
      (from) => sight(this.grid, this.active, target, this.config, "attack", from).cover !== "full",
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
    const path = actor.tile === from ? [] : this.paths.path(actor.tile, from);
    if (!path || (path.length && actor.speed <= 0)) return null;
    const moves = path.length ? Math.ceil(path.length / actor.speed) : 0;
    const cost = missile.ap + moves * this.config.moveCost;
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
  get potionHealingLimit() {
    const unit = this.active;
    if (
      this.result ||
      !unit.potionCharges ||
      unit.ap < this.config.potionCost ||
      unit.hp <= 0 ||
      unit.hp >= unit.maxHP
    )
      return 0;
    const { sides, bonus } = this.config.equipment.healingPotion;
    return Math.min(unit.maxHP - unit.hp, 2 * sides + bonus);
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
    if (!validSet(definition.equipment, set, this.config.equipment)) return null;
    const cost = this.canAdvance ? 0 : this.config.switchCost;
    if (!this.canAdvance && (unit !== this.active || unit.hp <= 0 || unit.ap < cost)) return null;
    const profile = combatProfile(unit.attributes, definition, this.config, set, unit.level);
    const defenseBonus =
      profile.equipment?.shield && unit.equipment?.shield ? unit.defenseBonus : 0;
    return { cost, profile: { ...profile, defenseBonus } };
  }
  private equip(id: number, set: SetId) {
    const change = this.switchPreview(id, set);
    if (!change) return false;
    const unit = this.units[id];
    Object.assign(unit, change.profile);
    unit.ap -= change.cost;
    this.log.push(
      `${unit.name} switches to set ${set} · ${unit.mainHand} · ${change.cost} AP · AC ${armorClass(unit)}.`,
    );
    return true;
  }
  prepareSet(id: number, set: SetId) {
    return this.canAdvance && this.equip(id, set);
  }
  get canDefend() {
    return (
      !this.result &&
      !!this.active.equipment?.shield &&
      !this.active.defenseBonus &&
      this.active.ap >= this.config.defendCost
    );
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
      const actions: TileAction[] = this.canDefend
        ? [
            {
              type: "defend",
              cost: this.config.defendCost,
              path: [],
              commands: [{ type: "defend" }],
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
          occupant ? this.approach(occupant, range) : this.paths.path(actor.tile, tile),
        );
      return routes.get(range);
    };
    if (!occupant) {
      const path = route(0);
      if (!path?.length || path.length > actor.speed || moveCost > actor.ap) return [];
      choices.push({ type: "move", cost: moveCost, path, commands: [{ type: "move", tile }] });
    }
    for (const ability of this.abilities()) {
      if (ability.cost > actor.ap || (occupant && !ability.accepts(occupant))) continue;
      const path = route(occupant ? ability.range : 0);
      if (!path || (path.length && actor.speed <= 0)) continue;
      const moves = path.length ? Math.ceil(path.length / actor.speed) : 0;
      const cost = moves * moveCost + ability.cost;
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
    this.turns.remove(target);
    this.log.push(`${target.name} defeated.`);
  }
  execute(command: Command): Resolution | null {
    if (this.result) return null;
    const unit = this.active;
    const { moveCost, attackCost } = this.config;
    const from = unit.tile;
    let event: Resolution;
    if (command.type === "end") {
      event = { type: "end" };
      this.log.push(`${unit.name} ended the turn.`);
    } else if (command.type === "switch") {
      if (!this.equip(unit.id, command.set)) return null;
      event = { ...command, actor: unit.id };
    } else if (command.type === "cover") {
      if (!this.coverSources().includes(command.tile)) return null;
      unit.ap -= this.config.coverCost;
      unit.shelter = { source: command.tile, position: from, terrain: command.tile.terrain };
      event = command;
      this.log.push(`${unit.name} takes cover · heavy protection across hex ${command.tile.id}.`);
    } else if (command.type === "potion") {
      const limit = this.potionHealingLimit;
      if (!limit) return null;
      const { sides, bonus } = this.config.equipment.healingPotion;
      const first = die(this.random, sides),
        second = die(this.random, sides);
      const healed = Math.min(limit, first + second + bonus);
      unit.hp += healed;
      unit.ap -= this.config.potionCost;
      unit.potionCharges--;
      event = { type: "potion" };
      this.log.push(
        `${unit.name} drinks a potion · +${healed} HP (2d${sides} + ${bonus} = ${first} + ${second} + ${bonus} · ${unit.hp}/${unit.maxHP}).`,
      );
    } else if (command.type === "defend") {
      if (!this.canDefend) return null;
      unit.ap -= this.config.defendCost;
      unit.defenseBonus = this.config.defendBonus;
      event = { type: "defend" };
      this.log.push(
        `${unit.name} defends · +${unit.defenseBonus} AC (${armorClass(unit)}) until next turn.`,
      );
    } else if (command.type === "move") {
      if (unit.ap < moveCost || this.grid.tiles[command.tile.id] !== command.tile) return null;
      const path = this.paths.path(from, command.tile);
      if (!path?.length || path.length > unit.speed) return null;
      unit.shelter = undefined;
      from.occupant = null;
      command.tile.occupant = unit.id;
      unit.tile = command.tile;
      unit.ap -= moveCost;
      this.log.push(`${unit.name} moved ${path.length} hex${path.length === 1 ? "" : "es"}.`);
      event = { type: "move", actor: unit.id, from, path };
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
      unit.ap -= ability.cost;
      if (!isHealing(command.type)) unit.shelter = undefined;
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
          const damage = hits.reduce((sum, n) => sum + n, 0);
          this.log.push(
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
        this.log.push(`${spell.name} · −${spell.mp} MP · ${unit.mp}/${unit.maxMP} MP remaining`);
      } else {
        const line = sight(this.grid, unit, target, this.config, ability.type);
        const stats = attackStats(
          unit,
          target,
          this.config,
          ability.type,
          line.bonus,
          this.threatPenalty(unit),
        );

        const roll = calculateAttack(unit, target, this.config, this.random, ability.type, stats);
        unit.attacks += stats.attackSteps;
        event = {
          type: "attack",
          actor: unit.id,
          target: target.id,
          alternate: unit.swings++ % 2 === 1,
          from,
          to: target.tile,
          spellId: ability.spellId,
          damage: roll.damage,
          critical: roll.degree === "Critical success",
          dead: target.hp <= roll.damage,
        };
        const damageType =
          cast?.kind === "bolt"
            ? ` ${cast.damage}`
            : ` + ${stats.damageBonus}${unit.equipment ? ` ${unit.equipment.weapon.damageType}` : ""}`;
        const damage = roll.damage
          ? ` · ${stats.count > 1 ? stats.count : ""}d${stats.weaponDie} (${roll.dice.join(" + ")})${damageType}${roll.degree === "Critical success" ? " doubled" : ""} → ${roll.damage} damage`
          : " · miss";
        this.log.push(
          `${unit.name}${ability.type !== "attack" ? ` · ${ability.label}` : unit.equipment ? ` · ${unit.attackLabel}` : ""} → ${target.name} · d20 (${roll.roll}) + ${stats.attackBonus}${roll.aimBonus ? ` + ${roll.aimBonus} (aim)` : ""} − ${roll.penalty}${stats.adjacentPenalty ? ` − ${stats.adjacentPenalty} (adjacent hostile)` : ""} = ${roll.total} vs AC ${stats.ac}${line.cover === "none" ? "" : ` (${line.cover} cover ${line.ignored ? "ignored" : `+${line.bonus}`})`} · ${roll.degree}${damage}`,
        );
        this.applyDamage(target, roll.damage);
      }
      if (this.turns.order.every((u) => u.player === unit.player)) {
        this.result = unit.player ? "Victory" : "Defeat";
        this.log.push(this.result);
        for (const member of this.units) {
          member.defenseBonus = 0;
          member.shelter = undefined;
        }
        if (this.result === "Victory") this.rewardVictory();
      }
    }
    if (
      !this.result &&
      (event.type === "end" ||
        (unit.ap < Math.min(moveCost, attackCost) &&
          !this.switchPreview(unit.id, unit.activeSet === 1 ? 2 : 1) &&
          !this.canDefend &&
          !this.potionHealingLimit &&
          !this.coverSources().length))
    ) {
      this.turns.advance();
      this.announce();
    }
    return event;
  }
}
