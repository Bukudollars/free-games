import type { Character } from "./character";
export class TurnManager {
  readonly order: Character[];
  round = 1;
  private index = 0;
  constructor(units: Character[]) {
    this.order = [...units].sort(
      (a, b) =>
        b.initiative - a.initiative ||
        b.attributes.dexterity - a.attributes.dexterity ||
        a.id - b.id,
    );
    this.begin();
  }
  get active() {
    return this.order[this.index];
  }
  private begin() {
    this.active.ap = this.active.maxAP;
    this.active.shelter = undefined;
    this.active.defenseBonus = 0;
    this.active.attacks = 0;
  }
  remove(unit: Character) {
    const index = this.order.indexOf(unit);
    this.order.splice(index, 1);
    if (index < this.index) this.index--;
  }
  advance() {
    const actor = this.active;
    for (const id of ["frostBolt", "shockingGrasp", "shieldOfFaith", "bless"] as const) {
      const effect = actor.effects[id];
      if (effect?.turns && --effect.turns === 0) {
        if (id === "frostBolt") actor.speed += effect.value;
        delete actor.effects[id];
      }
    }
    this.active.ap = 0;
    this.index++;
    if (this.index === this.order.length) {
      this.index = 0;
      this.round++;
    }
    this.begin();
  }
}
