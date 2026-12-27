import {
  armorClass,
  attributeNames,
  type Character,
  character,
  modifier,
  party,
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
import { distance, HexGrid, type HexTile } from "./hex-grid";
import { Pathfinder } from "./pathfinder";
import { TurnManager } from "./turn-manager";

interface TargetedAbility {
  type: Ability;
  label: string;
  cost: number;
  range: number;
  accepts: (target: Character) => boolean;
}

export type Command =
  | { type: "move" | Ability; tile: HexTile; split?: HexTile }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "defend" }
  | { type: "end" };
export interface TileAction {
  type: "move" | "approach" | `approach-${Ability}` | Ability | "defend" | "potion" | "cover";
  source?: HexTile;
  ability?: Ability;
  label?: string;
  cost: number;
  path: HexTile[];
  target?: Character;
  split?: Character;
  commands: Command[];
}
export type Resolution =
  | { type: "heal"; actor: number; target: number; from: HexTile; to: HexTile; healing: number }
  | { type: "move"; actor: number; from: HexTile; path: HexTile[] }
  | {
      type: "attack";
      actor: number;
      target: number;
      from: HexTile;
      to: HexTile;
      alternate: boolean;
      divine?: boolean;
      missiles?: HexTile[];
      secondary?: { target: number; to: HexTile; damage: number; dead: boolean };
      damage: number;
      critical: boolean;
      dead: boolean;
    }
  | { type: "cover"; tile: HexTile }
  | { type: "potion" }
  | { type: "defend" }
  | { type: "end" };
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
    readonly wave: 1 | 2 = 1,
    previous: readonly Character[] = [],
  ) {
    const { columns, rows, radius, blocked } = config;
    this.grid = new HexGrid(columns, rows, radius);
    this.paths = new Pathfinder(this.grid);
    this.log.push(`Wave ${wave} of 2`);
    this.units = party.map(({ cell, reinforcementCell }, id) => {
      const [col, row] = wave === 2 && reinforcementCell ? reinforcementCell : cell;
      const spawn = this.grid.cell(col, row);
      const tile =
        spawn?.occupant === null ? spawn : this.grid.tiles.find((t) => t.occupant === null);
      if (!tile) throw Error("Each combatant needs a unique spawn tile.");
      tile.occupant = id;
      const roll = die(random, 20);
      const unit = character(id, tile, roll, config, previous[id]?.level);
      if (wave === 2 && !unit.player) {
        unit.maxHP = Math.ceil(unit.maxHP * config.reinforcementHpMultiplier);
        unit.hp = unit.maxHP;
      }
      this.log.push(
        `${unit.name} initiative · d20 (${roll}) + ${unit.initiativeBonus} = ${unit.initiative}`,
      );
      return unit;
    });
    for (const [column, row] of blocked) {
      const tile = this.grid.cell(column, row);
      if (tile && tile.occupant === null) {
        tile.blocked = true;
        tile.terrain = config.terrain[`${column},${row}`];
      }
    }
    this.turns = new TurnManager(this.units);
    this.announce();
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
  private levelUpParty() {
    // Include fallen allies without returning them to the finished encounter.
    for (const hero of this.units) {
      if (!hero.player) continue;
      Object.assign(hero, statsAtLevel(hero.id, hero.level + 1, this.config));
      if (hero.maxMP) {
        hero.mp = hero.maxMP;
        this.log.push(`${hero.name} mana restored · ${hero.mp}/${hero.maxMP} MP`);
      }
      const { gain } = hero;
      const change = gain ? ` · ${attributeNames[gain.stat]} ${gain.before} → ${gain.after}` : "";
      this.log.push(
        `${hero.name} reached level ${hero.level} · +${hero.hpPerLevel} max HP (${hero.maxHP})${change}`,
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
    const abilities: TargetedAbility[] = [
      {
        type: "attack",
        label: actor.attack === "bolt" ? actor.attackName : "Attack",
        cost: this.config.attackCost,
        range: actor.range,
        accepts: hostile,
      },
    ];
    if (actor.divineBolt)
      abilities.push({
        type: "divine",
        label: "Divine Bolt",
        cost: this.config.attackCost,
        range: actor.divineBolt.range,
        accepts: hostile,
      });
    const heal = this.config.healingWord;
    if (actor.progression === "cleric" && actor.mp >= heal.mp)
      abilities.push({
        type: "heal",
        label: "Healing Word",
        cost: heal.ap,
        range: heal.range,
        accepts: (target) =>
          target.player === actor.player && target.hp > 0 && target.hp < target.maxHP,
      });
    const missile = this.config.missile;
    if (actor.attack === "bolt" && actor.mp >= missile.mp)
      abilities.push({
        type: "missile",
        label: "Magic Missile",
        cost: missile.ap,
        range: missile.range,
        accepts: hostile,
      });
    if (actor.progression === "fighter")
      abilities.push({
        type: "power",
        label: "Power Attack",
        cost: this.config.powerAttackCost,
        range: actor.range,
        accepts: hostile,
      });
    if (actor.attack === "shot")
      abilities.push({
        type: "aimed",
        label: "Aimed Shot",
        cost: this.config.aimedShotCost,
        range: actor.range,
        accepts: hostile,
      });
    return abilities;
  }
  coverSources() {
    const actor = this.active;
    if (this.result || actor.ap < this.config.coverCost || protection(actor)) return [];
    return this.grid.neighbors(actor.tile).filter(eligible);
  }
  healingWordPreview(target: Character) {
    const spell = this.config.healingWord;
    const bonus = modifier(this.active.attributes.wisdom);
    const missing = target.maxHP - target.hp;
    return { bonus, min: Math.min(missing, 1 + bonus), max: Math.min(missing, spell.die + bonus) };
  }
  preview(target: Character, ability: Ability = "attack", from = this.active.tile) {
    const line = sight(this.grid, this.active, target, this.config, ability, from);
    if (ability === "heal" || line.cover === "full") return { ...line, stats: null };
    return { ...line, stats: previewAttack(this.active, target, this.config, ability, line.bonus) };
  }
  approach(target: Character, range: number) {
    return this.paths.path(
      this.active.tile,
      target.tile,
      range,
      (from) => sight(this.grid, this.active, target, this.config, "attack", from).cover !== "full",
    );
  }
  targets(type: Ability = "attack") {
    const unit = this.active;
    const ability = this.abilities().find((a) => a.type === type);
    if (this.result || !ability || unit.ap < ability.cost) return [];
    return this.turns.order.filter(
      (target) =>
        ability.accepts(target) &&
        distance(unit.tile, target.tile) <= ability.range &&
        sight(this.grid, unit, target, this.config, type).cover !== "full",
    );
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
    const { sides, bonus } = this.config.healingPotion;
    return Math.min(unit.maxHP - unit.hp, 2 * sides + bonus);
  }
  get canDefend() {
    return !this.result && !this.active.defenseBonus && this.active.ap >= this.config.defendCost;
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
        const commands: Command[] = [];
        for (let step = 1; step <= moves; step++) {
          commands.push({
            type: "move",
            tile: path[Math.min(step * actor.speed, path.length) - 1],
          });
        }
        commands.push({ type: ability.type, tile: target.tile });
        choices.push({
          ability: ability.type,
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
        if (ability.type === "missile") {
          const base = choices[choices.length - 1];
          for (const split of this.turns.order) {
            if (
              split === target ||
              !ability.accepts(split) ||
              distance(destination, split.tile) > ability.range ||
              sight(this.grid, actor, split, this.config, "missile", destination).cover === "full"
            )
              continue;
            choices.push({
              ...base,
              split,
              commands: [
                ...commands.slice(0, -1),
                { type: "missile", tile: target.tile, split: split.tile },
              ],
            });
          }
        }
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
    } else if (command.type === "cover") {
      if (!this.coverSources().includes(command.tile)) return null;
      unit.ap -= this.config.coverCost;
      unit.shelter = { source: command.tile, position: from, terrain: command.tile.terrain };
      event = command;
      this.log.push(`${unit.name} takes cover · heavy protection across hex ${command.tile.id}.`);
    } else if (command.type === "potion") {
      const limit = this.potionHealingLimit;
      if (!limit) return null;
      const { sides, bonus } = this.config.healingPotion;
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
      const power = command.type === "power";
      const ability = this.abilities().find((a) => a.type === command.type);
      if (!ability) return null;
      const target = this.targets(command.type).find((u) => u.tile === command.tile);
      if (!target) return null;
      const split = command.split && this.targets("missile").find((u) => u.tile === command.split);
      if (command.split && (command.type !== "missile" || !split || split === target)) return null;
      unit.ap -= ability.cost;
      if (command.type !== "heal") unit.shelter = undefined;
      if (command.type === "heal") {
        const spell = this.config.healingWord;
        const { bonus, max } = this.healingWordPreview(target);
        const roll = die(this.random, spell.die);
        const healing = Math.min(max, roll + bonus);
        unit.mp -= spell.mp;
        target.hp += healing;
        event = { type: "heal", actor: unit.id, target: target.id, from, to: target.tile, healing };
        this.log.push(
          `${unit.name} · Healing Word → ${target.name} · d${spell.die} (${roll}) + ${bonus} WIS · +${healing} HP (${target.hp}/${target.maxHP}) · −${spell.mp} MP · ${unit.mp}/${unit.maxMP} MP remaining`,
        );
      } else if (command.type === "missile") {
        const spell = this.config.missile;
        unit.mp -= spell.mp;
        const destinations = [target, target, split ?? target];
        const rolls = destinations.map(() => die(this.random, spell.die) + spell.bonus);
        const impact = (victim: Character) => {
          const hits = rolls.filter((_, i) => destinations[i] === victim);
          const damage = hits.reduce((sum, n) => sum + n, 0);
          this.log.push(
            `${unit.name} · Magic Missile → ${victim.name} · ${hits.join(" + ")} → ${damage} force damage`,
          );
          this.applyDamage(victim, damage);
          return { target: victim.id, to: victim.tile, damage, dead: !victim.hp };
        };
        event = {
          type: "attack",
          actor: unit.id,
          from,
          alternate: unit.swings++ % 2 === 1,
          critical: false,
          missiles: destinations.map((u) => u.tile),
          ...impact(target),
          secondary: split ? impact(split) : undefined,
        };
        this.log.push(`Magic Missile · −${spell.mp} MP · ${unit.mp}/${unit.maxMP} MP remaining`);
      } else {
        const line = sight(this.grid, unit, target, this.config, ability.type);
        const stats = attackStats(unit, target, this.config, ability.type, line.bonus);

        const roll = calculateAttack(unit, target, this.config, this.random, ability.type, stats);
        unit.attacks += power ? 2 : 1;
        event = {
          type: "attack",
          actor: unit.id,
          target: target.id,
          alternate: unit.swings++ % 2 === 1,
          from,
          to: target.tile,
          divine: command.type === "divine",
          damage: roll.damage,
          critical: roll.degree === "Critical success",
          dead: target.hp <= roll.damage,
        };
        const damageType =
          command.type === "divine"
            ? " radiant"
            : unit.attack === "bolt"
              ? " fire"
              : ` + ${stats.damageBonus}${unit.equipment ? ` ${unit.equipment.weapon.damageType}` : ""}`;
        const damage = roll.damage
          ? ` · ${power ? "2" : ""}d${stats.weaponDie} (${roll.dice.join(" + ")})${damageType}${roll.degree === "Critical success" ? " doubled" : ""} → ${roll.damage} damage`
          : " · miss";
        this.log.push(
          `${unit.name}${ability.type !== "attack" ? ` · ${ability.label}` : unit.equipment ? ` · ${unit.equipment.weapon.name}` : unit.attack === "melee" ? "" : ` · ${unit.attackName}`} → ${target.name} · d20 (${roll.roll}) + ${stats.attackBonus}${roll.aimBonus ? ` + ${roll.aimBonus} (aim)` : ""} − ${roll.penalty} = ${roll.total} vs AC ${stats.ac}${line.cover === "none" ? "" : ` (${line.cover} cover ${line.ignored ? "ignored" : `+${line.bonus}`})`} · ${roll.degree}${damage}`,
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
        if (this.result === "Victory") this.levelUpParty();
      }
    }
    if (
      !this.result &&
      (event.type === "end" ||
        (unit.ap < Math.min(moveCost, attackCost) &&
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
