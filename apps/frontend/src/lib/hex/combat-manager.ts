import { attributeNames, type Character, character, party, statsAtLevel } from "./character";
import { calculateAttack, die, type Random } from "./combat-calculator";
import { type Rules, rules } from "./config";
import { distance, HexGrid, type HexTile } from "./hex-grid";
import { Pathfinder } from "./pathfinder";
import { TurnManager } from "./turn-manager";

export type Command = { type: "move" | "attack"; tile: HexTile } | { type: "end" };
export type Resolution =
  | { type: "move"; actor: number; from: HexTile; path: HexTile[] }
  | {
      type: "attack";
      actor: number;
      target: number;
      from: HexTile;
      to: HexTile;
      alternate: boolean;
      damage: number;
      critical: boolean;
      dead: boolean;
    }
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
    const { columns, rows, radius, blocked, actions } = config;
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
        `${unit.name} initiative · d20 (${roll}) + ${unit.initiative - roll} = ${unit.initiative}`,
      );
      return unit;
    });
    for (const [column, row] of blocked) {
      const tile = this.grid.cell(column, row);
      if (tile && tile.occupant === null) tile.blocked = true;
    }
    this.turns = new TurnManager(this.units, actions);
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
  targets() {
    const unit = this.active;
    if (this.result || unit.ap < this.config.attackCost) return [];
    return this.turns.order.filter(
      (enemy) => enemy.player !== unit.player && distance(unit.tile, enemy.tile) <= unit.range,
    );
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
    } else if (command.type === "move") {
      if (unit.ap < moveCost || this.grid.tiles[command.tile.id] !== command.tile) return null;
      const path = this.paths.path(from, command.tile);
      if (!path?.length || path.length > unit.speed) return null;
      from.occupant = null;
      command.tile.occupant = unit.id;
      unit.tile = command.tile;
      unit.ap -= moveCost;
      this.log.push(`${unit.name} moved ${path.length} hex${path.length === 1 ? "" : "es"}.`);
      event = { type: "move", actor: unit.id, from, path };
    } else {
      const target = this.targets().find((u) => u.tile === command.tile);
      if (!target) return null;
      const roll = calculateAttack(unit, target, this.config, this.random);
      unit.ap -= attackCost;
      unit.attacks++;
      target.hp = Math.max(0, target.hp - roll.damage);
      event = {
        type: "attack",
        actor: unit.id,
        target: target.id,
        alternate: unit.swings++ % 2 === 1,
        from,
        to: target.tile,
        damage: roll.damage,
        critical: roll.degree === "Critical success",
        dead: !target.hp,
      };
      const damage = roll.damage
        ? ` · d${unit.weaponDie} (${roll.damageRoll}) + ${unit.damageBonus}${roll.degree === "Critical success" ? " doubled" : ""} → ${roll.damage} damage`
        : " · miss";
      this.log.push(
        `${unit.name}${unit.attack === "melee" ? "" : ` · ${unit.attackName}`} → ${target.name} · d20 (${roll.roll}) + ${unit.attackBonus} − ${roll.penalty} = ${roll.total} vs AC ${target.ac} · ${roll.degree}${damage}`,
      );
      if (!target.hp) {
        target.tile.occupant = null;
        target.ap = 0;
        this.turns.remove(target);
        this.log.push(`${target.name} defeated.`);
        if (this.turns.order.every((u) => u.player === unit.player)) {
          this.result = unit.player ? "Victory" : "Defeat";
          this.log.push(this.result);
          if (this.result === "Victory") this.levelUpParty();
        }
      }
    }
    if (!this.result && (event.type === "end" || unit.ap < Math.min(moveCost, attackCost))) {
      this.turns.advance();
      this.announce();
    }
    return event;
  }
}
