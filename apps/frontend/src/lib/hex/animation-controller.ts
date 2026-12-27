import type { PlayAnimation } from "../animations";

export const animationMap = {
  Idle: "Idle_Loop",
  Shoot: "Pistol_Shoot",
  SpellCast: "SpellCast",
  Blessing: "Blessing",
  Cast: "Spell_Simple_Shoot",
  Walk: "Walk_Loop",
  Attack1: "Sword_Regular_A",
  Attack2: "Sword_Regular_B",
  Hit: "Hit_Chest",
  Death: "Death01",
};

import type { Character } from "./character";
export class AnimationController {
  dress?: (unit: Character) => void;
  private stance?: string;
  equip(unit: Character) {
    this.dress?.(unit);
    this.stance =
      unit.attack === "shot"
        ? "Pistol_Idle_Loop"
        : unit.attack === "melee" && unit.activeSet === 2
          ? "Sword_Idle"
          : undefined;
    this.idle();
  }
  constructor(private play?: PlayAnimation) {}
  idle() {
    this.play?.(this.stance);
  }
  walk() {
    this.play?.(animationMap.Walk);
  }
  ranged(attack: "bolt" | "shot" | "radiant", t: number, alternate: boolean) {
    if (attack === "radiant") {
      this.play?.(alternate ? animationMap.Blessing : animationMap.SpellCast, t);
      return;
    }
    this.play?.(attack === "shot" ? animationMap.Shoot : animationMap.Cast, t);
  }
  strike(alternate: boolean, t: number) {
    const key = alternate ? animationMap.Attack2 : animationMap.Attack1;
    if (t < 0.64) this.play?.(key, t / 0.64);
    else this.play?.(`${key}_Rec`, (t - 0.64) / 0.36);
  }
  react(dead: boolean, t: number) {
    this.play?.(dead ? animationMap.Death : animationMap.Hit, t);
  }
}
