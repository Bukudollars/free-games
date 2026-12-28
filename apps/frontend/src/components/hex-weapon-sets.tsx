import { ArrowLeftRight, BowArrow, Swords, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { armorClass, type Character } from "@/lib/hex/character";
import type { CombatManager } from "@/lib/hex/combat-manager";
import type { SetId } from "@/lib/hex/equipment";
import { Button } from "./ui/button";

export function WeaponSets({
  game,
  unit,
  party,
  select,
  close,
  commit,
}: {
  game: CombatManager;
  unit: Character;
  party: Character[];
  select: (id: number) => void;
  close: () => void;
  commit: (set: SetId) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const next = unit.activeSet === 1 ? 2 : 1;
  const preview = game.switchPreview(unit.id, next);
  const cost = game.preparing ? 0 : game.config.switchCost;
  const remaining = unit.ap - cost;
  return (
    <dialog
      ref={ref}
      data-testid="hex-weapons"
      aria-label="Weapon sets"
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto max-h-[92dvh] w-[min(96vw,32rem)] max-w-none overflow-y-auto rounded-2xl border bg-card p-4 text-card-foreground shadow-xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold">
          <ArrowLeftRight className="size-5 text-primary" />
          Weapon sets · {unit.name}
        </h2>
        <Button size="icon-sm" variant="ghost" aria-label="Close weapon sets" onClick={close}>
          <X />
        </Button>
      </div>
      {game.preparing && (
        <div className="my-2 grid grid-cols-4 gap-1">
          {party.map((u) => (
            <Button
              key={u.id}
              size="sm"
              className="px-1"
              variant={unit.id === u.id ? "default" : "outline"}
              aria-pressed={unit.id === u.id}
              onClick={() => select(u.id)}
            >
              {u.name}
            </Button>
          ))}
        </div>
      )}
      <p className="my-2 text-sm text-muted-foreground">
        {game.preparing
          ? "Free between waves · Applies to the next wave"
          : `Switch · ${cost} AP · ${unit.ap} → ${remaining} AP remaining`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {([1, 2] as const).map((set) => {
          const current = unit.activeSet === set;
          const profile = current ? unit : preview ? { ...unit, ...preview.profile } : null;
          if (!profile?.equipment)
            return (
              <p key={set} className="p-3 text-sm">
                {remaining < 0 ? "Not enough AP" : "No compatible set equipped"}
              </p>
            );
          const { weapon, shield, offHand } = profile.equipment;
          const Icon = profile.attack === "shot" ? BowArrow : Swords;
          const abilities = [
            profile.raiseShieldUnlocked && "Raise Shield",
            ...profile.featIds
              .filter((id) => game.config.feats[id].weapon === profile.attack)
              .map((id) => game.config.feats[id].name),
          ].filter(Boolean);
          return (
            <div
              key={set}
              className={`flex min-w-0 flex-col gap-1 rounded-xl border p-2 text-xs sm:p-3 sm:text-sm ${current ? "border-primary bg-primary/10" : ""}`}
            >
              <span className="text-muted-foreground">
                Set {set} · {current ? "Active" : "Available"}
              </span>
              <Icon className="my-1 size-6 text-primary" />
              <strong>{profile.mainHand}</strong>
              <span>
                {weapon.hands === 2
                  ? "Two hands"
                  : `Off hand · ${shield?.name ?? offHand?.name ?? "Empty"}`}
              </span>
              <div className="my-1 border-y py-2 tabular-nums">
                <p>
                  {profile.weaponDice}d{profile.weaponDie} {profile.damageBonus < 0 ? "−" : "+"}{" "}
                  {Math.abs(profile.damageBonus)} {weapon.damageType}
                </p>
                <p>
                  Attack {profile.attackBonus >= 0 ? "+" : ""}
                  {profile.attackBonus} · Range {profile.range}
                </p>
                <p>
                  {profile.equipment.weaponProficient
                    ? `Proficiency +${profile.proficiencyBonus}`
                    : "Not proficient"}
                </p>
                <p>
                  AC {armorClass(profile)} · Shield +{shield?.ac ?? 0}
                </p>
              </div>
              {profile.mainHand !== profile.attackLabel && <p>{profile.attackLabel}</p>}
              <p>{abilities.join(" · ")}</p>
              <div className="mt-auto pt-2">
                <Button
                  size="sm"
                  className="w-full"
                  disabled={current}
                  variant={current ? "secondary" : "default"}
                  data-testid={`hex-set-${set}`}
                  onClick={() => commit(set)}
                >
                  {current ? "Equipped" : `Switch · ${cost} AP`}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Switching keeps your attack penalty and cover.{" "}
        {unit.raisedShieldBonus > 0 && !preview?.profile.equipment?.shield
          ? "Removing the shield ends Raise Shield."
          : unit.spellIds.length
            ? "Learned spells remain available."
            : ""}
      </p>
    </dialog>
  );
}
