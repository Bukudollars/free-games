import type { Character } from "./character";
export class TurnManager {
  readonly order: Character[];
  round = 1;
  private index = 0;
  constructor(
    units: Character[],
    private actions: number,
  ) {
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
    this.active.ap = this.actions;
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
    this.active.ap = 0;
    this.index++;
    if (this.index === this.order.length) {
      this.index = 0;
      this.round++;
    }
    this.begin();
  }
}
