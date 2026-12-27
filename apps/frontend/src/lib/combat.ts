export const fighters = [
  { name: "Knight", hp: 42, power: 12, color: "#429fff", x: -3.9, z: 2.55 },
  { name: "Wizard", hp: 28, power: 16, color: "#b077ff", x: -1.55, z: 0 },
  { name: "Scout", hp: 32, power: 10, color: "#24d9ad", x: -3.9, z: -2.55 },
  { name: "Imp", hp: 46, power: 12, color: "#ff536a", x: 1.95, z: 1.8 },
  { name: "Brute", hp: 65, power: 16, color: "#ff893c", x: 4.15, z: -1.8 },
];
export const enemies = [3, 4];
export const heroes = [0, 1, 2];
export function startBattle() {
  return {
    hp: fighters.map((f) => f.hp),
    actor: 0,
    round: 1,
    potions: 2,
    message: "Choose an enemy to attack.",
    result: "",
    lastTarget: -1,
  };
}
export type Combat = ReturnType<typeof startBattle>;
export function takeTurn(state: Combat, target: number) {
  const { actor, hp, potions } = state;
  const healing = actor === target && actor < 3;
  if (
    state.result ||
    !hp[target] ||
    (healing ? !potions || hp[actor] === fighters[actor].hp : actor < 3 === target < 3)
  )
    return state;
  const next = hp.slice();
  const unit = fighters[actor];
  const amount = healing ? Math.min(24, unit.hp - hp[actor]) : Math.min(unit.power, hp[target]);
  next[target] += healing ? amount : -amount;
  const result = heroes.every((i) => !next[i])
    ? "Defeat"
    : enemies.every((i) => !next[i])
      ? "Victory"
      : "";
  let upcoming = (actor + 1) % fighters.length;
  while (!next[upcoming]) upcoming = (upcoming + 1) % fighters.length;
  return {
    hp: next,
    actor: upcoming,
    round: state.round + Number(!result && upcoming <= actor),
    potions: potions - Number(healing),
    result,
    lastTarget: target,
    message: healing
      ? `${unit.name} recovered ${amount} HP.`
      : `${unit.name} hit ${fighters[target].name} for ${amount} damage.`,
  };
}
