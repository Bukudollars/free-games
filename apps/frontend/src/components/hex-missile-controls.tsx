import { useEffect, useRef } from "react";
import type { CombatManager, MissileCast } from "@/lib/hex/combat-manager";
import { Button } from "./ui/button";

export function MissileControls({
  cast,
  plan,
  spell,
  chooseTarget,
  assign,
  undo,
  cancel,
  confirm,
}: {
  cast: MissileCast;
  plan: ReturnType<CombatManager["missilePlan"]>;
  spell: CombatManager["config"]["spells"]["missile"];
  chooseTarget: () => void;
  assign: (tile: MissileCast["from"]) => void;
  undo: () => void;
  cancel: () => void;
  confirm: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const remaining = spell.projectiles - cast.targets.length;
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <fieldset
      aria-label="Magic Missile allocation"
      data-testid="hex-missiles"
      className="flex w-full min-w-0 flex-wrap items-center justify-center gap-1 text-center text-xs sm:gap-2 sm:text-sm"
    >
      <div aria-live="polite" aria-atomic="true" className="w-full leading-tight">
        <strong>
          {spell.name} · {remaining} remaining
        </strong>{" "}
        · {plan?.cost ?? spell.ap} AP · {spell.mp} MP
        <div className="text-muted-foreground">
          {!plan || (!remaining && !plan.commands.length)
            ? "Cast unavailable. Cancel and choose again."
            : remaining
              ? `${plan.path.length ? "Move, then cast. " : ""}Click an enemy for each missile. Repeats allowed.`
              : `Automatic hit · 1d${spell.die}+${spell.bonus} force per missile`}
          <span className="sr-only">
            {plan?.eligible
              .map((u) => `${u.name} × ${cast.targets.filter((t) => t.unit === u).length}`)
              .join(", ")}
          </span>
        </div>
      </div>
      {!cast.targets.length && (
        <Button size="sm" variant="outline" onClick={chooseTarget}>
          Preview target
        </Button>
      )}
      {plan?.eligible.map((u, index) => {
        const count = cast.targets.filter((t) => t.unit === u).length;
        return (
          <Button
            key={u.id}
            ref={index === 0 ? first : undefined}
            size="sm"
            variant={count ? "secondary" : "outline"}
            aria-label={`Assign missile to ${u.name}, ${count} assigned`}
            aria-disabled={!remaining}
            onClick={() => assign(u.tile)}
          >
            {u.name} ×{count}
          </Button>
        );
      })}
      <Button size="sm" variant="outline" disabled={!cast.targets.length} onClick={undo}>
        Undo
      </Button>
      <Button size="sm" variant="ghost" onClick={cancel}>
        Cancel
      </Button>
      <Button size="sm" disabled={!plan?.commands.length} onClick={confirm}>
        Confirm
      </Button>
    </fieldset>
  );
}
