import type { Character } from "./character";
import type { Rules } from "./config";

export const restDefaults = {
  enabled: true,
  longRestWaveInterval: 2,
  short: { hp: 0.25, mp: 0.5 },
  long: { hp: 1, mp: 1 },
  minimum: 1,
};

type RestType = "short" | "long";
type Settings = typeof restDefaults;

export function scheduledRest(wave: number, settings: Settings): RestType | null {
  if (!settings.enabled) return null;
  if (
    !Number.isInteger(wave) ||
    wave < 1 ||
    !Number.isInteger(settings.longRestWaveInterval) ||
    settings.longRestWaveInterval < 1
  )
    throw Error("Rest scheduling requires positive integer wave numbers and intervals.");
  return wave % settings.longRestWaveInterval === 0 ? "long" : "short";
}

function recovery(before: number, max: number, rate: number, minimum: number) {
  const allowance = rate > 0 ? Math.max(minimum, Math.floor(max * rate)) : 0;
  const after = Math.min(max, before + allowance);
  return { before, after, max, gain: after - before };
}

function plan(hero: Character, type: RestType, rules: Rules) {
  const rates = rules.rest[type];
  const charges = hero.classId ? (rules.classes[hero.classId].channelDivinityCharges ?? 0) : 0;
  return {
    name: hero.name,
    hp: recovery(hero.hp, hero.maxHP, rates.hp, rules.rest.minimum),
    mp: recovery(hero.mp, hero.maxMP, rates.mp, rules.rest.minimum),
    potion: recovery(hero.potionCharges, rules.maxPotionCharges, type === "long" ? 1 : 0, 1),
    secondWind: recovery(hero.secondWindCharges, hero.secondWind?.charges ?? 0, 1, 1),
    channel: recovery(hero.channelDivinityCharges, charges, 1, 1),
  };
}

type Summary = { wave: number; type: RestType; members: ReturnType<typeof plan>[] };

// Each combat owns one rest. Repeated requests return the original receipt.
export class RestManager {
  private completed?: Summary;
  get summary() {
    return this.completed;
  }

  resolve(type: RestType, wave: number, units: readonly Character[], rules: Rules) {
    if (this.completed) return this.completed;
    const rates = rules.rest[type];
    if (
      !Number.isInteger(rules.rest.minimum) ||
      rules.rest.minimum < 1 ||
      [rates.hp, rates.mp].some((rate) => !Number.isFinite(rate) || rate < 0 || rate > 1)
    )
      throw Error("Invalid rest recovery settings.");
    const party = units.filter((u) => u.player);
    const members = party.map((hero) => plan(hero, type, rules));
    for (const [i, hero] of party.entries()) {
      const { hp, mp, channel, potion, secondWind } = members[i];
      hero.ap = hero.maxAP;
      hero.attacks = 0;
      hero.reactionAvailable = true;
      hero.hp = hp.after;
      hero.mp = mp.after;
      hero.secondWindCharges = secondWind.after;
      hero.potionCharges = potion.after;
      hero.channelDivinityCharges = channel.after;
    }
    this.completed = { wave, type, members };
    return this.completed;
  }
}
