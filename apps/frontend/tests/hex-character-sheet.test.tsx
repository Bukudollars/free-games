import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PartyPanel } from "../src/components/hex-character-sheet";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { applyEffect, endTurnEffects, statusDetails } from "../src/lib/hex/status-effects";
import { skirmishRules } from "./hex-fixture";

it("shows enemy debuffs and counts down buffs on the recipient's turns", () => {
  const { units, config } = new CombatManager(() => 0.5, skirmishRules());
  const [fighter, enemy, , , , cleric] = units;
  applyEffect(fighter, enemy, "frostBolt", config);
  applyEffect(fighter, cleric, "bless", config);
  const panel = () => (
    <PartyPanel
      party={units.filter((u) => u.player)}
      selected={fighter}
      config={config}
      effects={statusDetails(fighter, config, units)}
      threat={0}
      portrait={() => null}
      select={vi.fn()}
    />
  );
  const { rerender } = render(panel());
  expect(screen.getByText("Debuff").parentElement).toHaveTextContent(
    `Frost Bolt from ${enemy.name}`,
  );
  expect(screen.getByText("Debuff").parentElement).toHaveTextContent("1 turn left");
  expect(screen.getByText("Buff").parentElement).toHaveTextContent("3 turns left");
  endTurnEffects(fighter);
  rerender(panel());
  expect(screen.queryByText("Debuff")).not.toBeInTheDocument();
  expect(screen.getByText("Buff").parentElement).toHaveTextContent("2 turns left");
});

it("lists cantrips before leveled spells and mutes inactive names", () => {
  const { units, config } = new CombatManager(() => 0.5, skirmishRules());
  const wizard = units[3];
  wizard.knownSpellIds = ["blinkStep", "burningHands", "fireBolt", "frostBolt"];
  wizard.spellIds = ["burningHands", "frostBolt"];
  render(
    <PartyPanel
      party={[wizard]}
      selected={wizard}
      config={config}
      effects={[]}
      threat={0}
      portrait={() => null}
      select={vi.fn()}
    />,
  );
  const names = screen.getAllByText(/ · (Active|Inactive)$/);
  expect(names.map((n) => n.textContent)).toEqual([
    "Frost Bolt · Active",
    "Fire Bolt · Inactive",
    "Burning Hands · Active",
    "Blink Step · Inactive",
  ]);
  expect(names[0]).toHaveClass("text-foreground");
  expect(names[1]).toHaveClass("text-muted-foreground");
});
