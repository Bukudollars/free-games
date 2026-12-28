import type { Character } from "./character";
import { clearEffects, endTurnEffects } from "./status-effects";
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
    this.active.raisedShieldBonus = 0;
    this.active.attacks = 0;
    this.active.huntedShotUsed = false;
    this.active.reactionAvailable = true;
  }
  remove(unit: Character) {
    const index = this.order.indexOf(unit);
    clearEffects(unit);
    this.order.splice(index, 1);
    if (index < this.index) this.index--;
    // A reaction can defeat the mover. Its successor now occupies the same index.
    else if (index === this.index && this.order.length) this.startNext();
  }
  advance() {
    const actor = this.active;
    const expired = endTurnEffects(actor);
    this.active.ap = 0;
    this.index++;
    this.startNext();
    return expired;
  }
  private startNext() {
    if (this.index === this.order.length) {
      this.index = 0;
      this.round++;
    }
    this.begin();
  }
}
