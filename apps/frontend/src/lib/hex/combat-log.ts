import type { Character } from "./character";
import type { Ability } from "./combat-calculator";
import type { Rules } from "./config";
import type { tier } from "./enemy-memory";
import { equipmentAC } from "./equipment";

export type AttackRoll = { roll: number; total: number; cover: number; hit: boolean };
export type CombatOutcome = {
  actor: number;
  tier?: ReturnType<typeof tier>;
  target: number;
  action: Ability;
  damage: number;
  attempt?: AttackRoll & { protection: number };
};
export type MessageKind =
  | "wave"
  | "initiative"
  | "levelUp"
  | "rest"
  | "turn"
  | "heal"
  | "consumeEffect"
  | "potion"
  | "switch"
  | "defeat"
  | "shieldBlock"
  | "end"
  | "cover"
  | "huntPrey"
  | "secondWind"
  | "raiseShield"
  | "teleport"
  | "move"
  | "support"
  | "cast"
  | "mana"
  | "result"
  | "expire";
type LogEntry = { wave: number; round: number; message: string } & (
  | { kind: MessageKind; outcome?: never }
  | { kind: "outcome"; outcome: CombatOutcome }
);

export function visibleProtection(target: Character, rules: Rules) {
  const gear = target.equipment ? equipmentAC(target.equipment, 0, rules.baseAC) : rules.baseAC;
  return gear + target.raisedShieldBonus + (target.effects.shieldOfFaith?.value ?? 0);
}

// Only entries produced by this simulation are consumed. Each string is one
// complete JSON Lines record, even when the display message contains newlines.
export function parseCombatLine(line: string): LogEntry {
  return JSON.parse(line);
}

export class CombatLog {
  private readonly records: string[] = [];
  private readonly display: string[] = [];

  get lines(): readonly string[] {
    return this.records;
  }
  get messages(): readonly string[] {
    return this.display;
  }
  append(entry: LogEntry) {
    const line = JSON.stringify(entry);
    this.records.push(line);
    this.display.push(entry.message);
    return line;
  }
  prependHistory(previous: CombatLog) {
    this.records.unshift(...previous.records);
    this.display.unshift(...previous.display);
  }
}
