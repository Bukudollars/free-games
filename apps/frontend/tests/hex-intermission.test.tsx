import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Intermission } from "../src/components/hex-intermission";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { formation } from "../src/lib/hex/encounters";
import { activeLimit } from "../src/lib/hex/preparation";
import { skirmishRules } from "./hex-fixture";

function win(rest = true) {
  const config = skirmishRules();
  config.rest.enabled = rest;
  config.waves[1] = formation(["imp", 1, 5]);
  const random = vi.fn(() => 0.999);
  const game = new CombatManager(random, config);
  const [fighter, imp, wizard, ranger, cleric] = game.units;
  fighter.hp = 1;
  cleric.mp = 0;
  for (let i = 0; i < game.units.length && game.active !== fighter; i++)
    game.execute({ type: "end" });
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBeNull();
  game.execute({ type: "attack", tile: imp.tile });
  expect(game.result).toBe("Victory");
  random.mockClear().mockReturnValue(0);
  return { game, fighter, imp, wizard, ranger, cleric, random };
}

it("uses post-rest resources once without an action, animation or turn change", () => {
  const { game, fighter, cleric, random } = win();
  const receipt = game.recovery;
  const order = game.turns.order.slice();
  const active = game.active;
  const round = game.turns.round;
  cleric.ap = 0;
  cleric.attacks = 2;
  cleric.channelDivinityCharges = 0;
  const ap = game.units.map((u) => u.ap);
  expect(fighter.hp).toBe(4);
  expect(cleric.mp).toBe(4);
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBe(4);
  expect(game.log.at(-1)).toContain("Cleric · Healing Word → Fighter");
  expect(game.healBetweenWaves(cleric.id, "cure", fighter.id)).toBeNull();
  expect(fighter.hp).toBe(8);
  expect(cleric).toMatchObject({ mp: 1, attacks: 2, channelDivinityCharges: 0, potionCharges: 1 });
  expect(game.units.map((u) => u.ap)).toEqual(ap);
  expect(game.turns.order).toEqual(order);
  expect(game.turns.round).toBe(round);
  expect(game.active).toBe(active);
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBeNull();
  expect(random).toHaveBeenCalledTimes(1);
  expect(game.execute({ type: "end" })).toBeNull();
  expect(game.recovery).toBe(receipt);
  expect(receipt?.members[0].hp.after).toBe(4);
  const next = game.nextWave();
  expect(next?.units[0].hp).toBe(8);
  expect(next?.units[5]).toMatchObject({ mp: 1, channelDivinityCharges: 0 });
  expect(next?.log).toContain(game.log.at(-1));
});

it("rejects invalid, dead, full, hostile and unknown targets or casters without rolling or logging", () => {
  const { game, fighter, imp, wizard, ranger, cleric, random } = win();
  const count = game.log.length;
  expect(game.healBetweenWaves(wizard.id, "heal", fighter.id)).toBeNull();
  cleric.spellIds = ["heal"];
  expect(game.healBetweenWaves(cleric.id, "cure", fighter.id)).toBeNull();
  wizard.hp = 0;
  imp.hp = 1;
  for (const id of [ranger.id, wizard.id, imp.id, -1])
    expect(game.healBetweenWaves(cleric.id, "heal", id)).toBeNull();
  cleric.hp = 0;
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBeNull();
  expect(random).not.toHaveBeenCalled();
  expect(game.log).toHaveLength(count);
  expect(cleric.mp).toBe(4);
  expect(fighter.hp).toBe(4);
});

function openPanel(game: CombatManager) {
  const advance = vi.fn();
  render(
    <Intermission
      game={game}
      refresh={vi.fn()}
      panel={{
        effects: [],
        party: game.units.filter((u) => u.player),
        selected: game.units[0],
        config: game.config,
        threat: 0,
        portrait: () => null,
        select: vi.fn(),
      }}
      advance={advance}
    />,
  );
  return { advance, user: userEvent.setup() };
}

it("shows disabled scheduling, blocks unaffordable healing and still allows Continue", async () => {
  const { game, cleric, fighter, random } = win(false);
  const { user, advance } = openPanel(game);
  expect(screen.getByText(/No scheduled rest/)).toBeVisible();
  expect(screen.getByText("Insufficient MP.")).toBeVisible();
  const cast = screen.getByRole("button", { name: "Cast Healing Word" });
  expect(cast).toBeDisabled();
  await user.click(cast);
  expect(random).not.toHaveBeenCalled();
  expect(fighter.hp).toBe(1);
  expect(cleric.mp).toBe(0);
  expect(advance).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(advance).toHaveBeenCalledOnce();
});

it("offers learned spells per healer and caps self-healing at missing HP", async () => {
  const { game, wizard, cleric } = win();
  wizard.spellIds = ["cure"];
  wizard.hp--;
  const { user } = openPanel(game);
  const healer = screen.getByRole("combobox", { name: "Healer" });
  const target = screen.getByRole("combobox", { name: "Healing target" });
  expect(screen.queryByRole("option", { name: /Healing Word/ })).not.toBeInTheDocument();
  await user.selectOptions(healer, String(cleric.id));
  expect(screen.getByRole("option", { name: /Healing Word/ })).toBeInTheDocument();
  await user.selectOptions(healer, String(wizard.id));
  await user.selectOptions(target, String(wizard.id));
  expect(screen.getByText(/\+1 HP · 3 MP/)).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Cast Cure Wounds" }));
  expect(wizard.hp).toBe(wizard.maxHP);
  expect(wizard.mp).toBe(7);
  expect(screen.getByRole("button", { name: "Cast Cure Wounds" })).toBeDisabled();
  expect(screen.getByText("Choose an injured ally.")).toBeVisible();
});

it("keeps fallen heroes unavailable when automatic recovery is disabled", async () => {
  const { game, cleric, fighter, random } = win(false);
  cleric.hp = 0;
  const { user } = openPanel(game);
  expect(screen.getByText("Fallen · unavailable")).toBeVisible();
  expect(screen.getByText("No living healer available.")).toBeVisible();
  expect(screen.getByRole("combobox", { name: "Healer" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Cast" }));
  expect(random).not.toHaveBeenCalled();
  expect(fighter.hp).toBe(1);
  expect(cleric.hp).toBe(0);
});

it("does not reopen healing or rest when the encounter ends in defeat or final victory", () => {
  const { game, cleric, fighter, random } = win();
  game.result = "Defeat";
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBeNull();
  expect(game.nextWave()).toBeNull();
  expect(random).not.toHaveBeenCalled();
  const final = new CombatManager(random, game.config, 2, game.units);
  final.result = "Victory";
  expect(final.intermissionHealers).toEqual([]);
  expect(final.healBetweenWaves(5, "heal", 0)).toBeNull();
  expect(final.nextWave()).toBeNull();
});

it("locks combat until prepared and limits active spells independently per caster", () => {
  const game = new CombatManager(() => 0.5, skirmishRules(), 1, [], true);
  const [, enemy, , wizard, , cleric] = game.units;
  expect(game.execute({ type: "end" })).toBeNull();
  expect(game.prepareSpell(enemy.id, "blinkStep", true)).toBe(false);
  wizard.knownSpellIds.push("divine");
  expect(game.prepareSpell(wizard.id, "divine", true)).toBe(false);
  expect(game.prepareSpell(wizard.id, "fireBolt", false)).toBe(true);
  expect(game.prepareSpell(wizard.id, "divine", true)).toBe(true);
  expect(wizard.spellIds).not.toContain("fireBolt");
  expect(game.prepareSpell(wizard.id, "blinkStep", true)).toBe(false);
  expect(game.prepareSpell(wizard.id, "burningHands", false)).toBe(true);
  expect(game.prepareSpell(wizard.id, "blinkStep", true)).toBe(true);
  expect(wizard.knownSpellIds).toContain("burningHands");
  expect(wizard.spellIds).not.toContain("burningHands");
  expect(cleric.spellIds).toEqual(expect.arrayContaining(["heal", "cure"]));
  expect(game.beginBattle()).toBe(true);
  expect(game.beginBattle()).toBe(false);
  expect(game.prepareSpell(wizard.id, "blinkStep", false)).toBe(false);
});

it("carries preparation across reordered spawns and keeps spent potions empty on battle entry", () => {
  const { game, wizard, fighter, cleric, imp, random } = win();
  const ap = fighter.ap;
  for (const unit of [wizard, imp]) expect(game.drinkBetweenWaves(unit.id)).toBeNull();
  expect(game.prepareSpell(cleric.id, "heal", false)).toBe(true);
  expect(game.healBetweenWaves(cleric.id, "heal", fighter.id)).toBeNull();
  expect(game.drinkBetweenWaves(fighter.id)).toBeGreaterThan(0);
  expect(game.drinkBetweenWaves(fighter.id)).toBeNull();
  expect(fighter).toMatchObject({ ap, potionCharges: 0 });
  expect(random).toHaveBeenCalledTimes(2);
  const next = game.nextWave();
  expect(next?.units[0]).toMatchObject({ hp: fighter.hp, potionCharges: 0 });
  expect(next?.units[5].spellIds).toEqual(cleric.spellIds);
});

it("tracks each full caster's capacity separately by spell rank", () => {
  for (const classId of ["wizard", "cleric"] as const) {
    expect([1, 3, 4, 9, 10, 20].map((level) => activeLimit({ classId, level }, 0))).toEqual([
      3, 3, 4, 4, 5, 5,
    ]);
    expect([1, 2, 3, 4].map((level) => activeLimit({ classId, level }, 1))).toEqual([2, 3, 4, 4]);
    expect([1, 2, 3, 4].map((level) => activeLimit({ classId, level }, 2))).toEqual([0, 0, 2, 3]);
  }
});
it("directs a living healer with inactive healing spells to preparation", () => {
  const { game, cleric } = win();
  game.prepareSpell(cleric.id, "heal", false);
  game.prepareSpell(cleric.id, "cure", false);
  openPanel(game);
  expect(screen.getByText("Choose a healing spell in Party.")).toBeVisible();
});
