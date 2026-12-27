import { ArrowRight, BookOpen, FlaskRound, HeartPulse, Swords } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CombatManager } from "@/lib/hex/combat-manager";
import { activeLimit } from "@/lib/hex/preparation";
import { type HealingId, isHealing, spellDetail } from "@/lib/hex/spells";
import { Button } from "./ui/button";

const field =
  "mt-1 block w-full min-w-0 rounded-md border bg-background px-2 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary";

export function Intermission({
  game,
  refresh,
  prepare,
  advance,
  ready = true,
}: {
  game: CombatManager;
  refresh: () => void;
  prepare: () => void;
  advance: () => void;
  ready?: boolean;
}) {
  const [page, setPage] = useState<"party" | "spells">("party");
  const opening = !game.canAdvance;
  const healerSelect = useRef<HTMLSelectElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const [healerId, setHealer] = useState<number>();
  const [ability, setAbility] = useState<HealingId>();
  const [targetId, setTarget] = useState<number>();
  const [message, setMessage] = useState("");
  const {
    recovery,
    intermissionHealers: healers,
    intermissionTargets: targets,
    config: { spells },
  } = game;
  const healer = healers.find((u) => u.id === healerId) ?? healers[0];
  const known = healer?.spellIds.filter(isHealing) ?? [];
  const id =
    ability && known.includes(ability)
      ? ability
      : (known.find((key) => spells[key].mp <= healer.mp) ?? known[0]);
  const spell = id && spells[id];
  const target = targetId === undefined ? targets[0] : targets.find((u) => u.id === targetId);
  const preview = target && id && game.healingPreview(id, target, healer);
  const reason = !healer
    ? game.units.some((unit) => unit.player && unit.hp > 0 && unit.knownSpellIds.some(isHealing))
      ? "Choose a healing spell in Active spells."
      : "No living healer available."
    : !targets.length
      ? "No injured living allies."
      : !spell || healer.mp < spell.mp
        ? "Insufficient MP."
        : !target
          ? "Choose an injured ally."
          : null;
  function cast() {
    if (reason || !target || !spell || !id) return;
    const amount = game.healBetweenWaves(healer.id, id, target.id);
    if (amount === null) return;
    setTarget(target.id);
    setMessage(`${spell.name} · ${target.name} +${amount} HP · ${healer.name} −${spell.mp} MP`);
    refresh();
  }
  const party = game.units.filter((u) => u.player);
  const casters = party.filter((u) => u.spellIds.length > 0);
  return (
    <section
      aria-label="Intermission"
      className="@container absolute inset-0 z-20 flex flex-col bg-background text-sm"
    >
      <div className="border-b bg-card px-3 py-2">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2">
          <h3 ref={heading} tabIndex={-1} className="font-bold outline-none @md:text-lg">
            Prepare for wave {opening ? game.wave : game.wave + 1}
          </h3>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={page === "party" ? "default" : "outline"}
              aria-pressed={page === "party"}
              onClick={() => setPage("party")}
            >
              <HeartPulse />
              Party
            </Button>
            <Button
              size="sm"
              variant={page === "spells" ? "default" : "outline"}
              aria-pressed={page === "spells"}
              onClick={() => setPage("spells")}
              disabled={!casters.length}
            >
              <BookOpen />
              Active spells
            </Button>
          </div>
        </div>
      </div>
      <div
        hidden={page !== "party"}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 @xl:p-5"
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          <div data-testid="hex-rest">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <h4 className="font-semibold">
                {opening ? (
                  "Starting party"
                ) : (
                  <>
                    Wave {game.wave} complete ·{" "}
                    {recovery
                      ? recovery.type === "short"
                        ? "Short rest"
                        : "Long rest"
                      : "No scheduled rest"}
                  </>
                )}
              </h4>
              {healer && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    healerSelect.current?.focus({ preventScroll: true });
                    healerSelect.current?.closest("fieldset")?.scrollIntoView({ block: "start" });
                  }}
                >
                  Heal party
                </Button>
              )}
            </div>
            <ul className="grid gap-2 @md:grid-cols-2">
              {party.map((unit, i) => {
                const gain = recovery?.members[i];
                const potion = game.preparationPotion(unit.id);
                const returned = gain?.hp.before === 0 && unit.hp > 0;
                return (
                  <li key={unit.id} className="rounded-lg border bg-card p-2 tabular-nums">
                    <div className="flex flex-wrap items-center justify-between gap-x-2">
                      <strong>{unit.name}</strong>
                      <span className="text-xs text-muted-foreground">
                        {!unit.hp
                          ? "Fallen · unavailable"
                          : returned
                            ? "Recovered · returns next wave"
                            : unit.hp === unit.maxHP
                              ? "Healthy"
                              : "Injured"}
                      </span>
                    </div>
                    <div className="font-medium">
                      HP {unit.hp}/{unit.maxHP}
                      {unit.maxMP > 0 && (
                        <>
                          {" "}
                          · MP {unit.mp}/{unit.maxMP}
                        </>
                      )}
                    </div>
                    {gain && (
                      <div className="text-xs text-muted-foreground">
                        Rest · HP {gain.hp.before} → {gain.hp.after}/{gain.hp.max} (+{gain.hp.gain})
                        {gain.mp.max > 0 && (
                          <>
                            {" "}
                            · MP {gain.mp.before} → {gain.mp.after}/{gain.mp.max} (+{gain.mp.gain})
                          </>
                        )}
                        {gain.channel.gain > 0 && <> · Channel Divinity +{gain.channel.gain}</>}
                      </div>
                    )}
                    <div className="mt-1 text-xs text-muted-foreground">
                      {unit.mainHand}
                      {unit.equipment?.shield && " + Shield"}
                    </div>
                    {unit.knownSpellIds.length > 0 && (
                      <div className="mt-1 text-xs">
                        Active ·{" "}
                        {unit.spellIds
                          .filter((key) => spells[key].level > 0)
                          .map((key) => spells[key].name)
                          .join(", ") || "Cantrips only"}
                      </div>
                    )}
                    {!opening && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 w-full"
                        aria-label={`Drink potion · ${unit.name}`}
                        disabled={!potion}
                        onClick={() => {
                          const amount = game.drinkBetweenWaves(unit.id);
                          if (amount === null) return;
                          setMessage(`${unit.name} drank a potion · +${amount} HP`);
                          refresh();
                        }}
                      >
                        <FlaskRound />
                        {!unit.potionCharges
                          ? "Potion used"
                          : potion
                            ? `Drink · +${potion.min}${potion.min !== potion.max ? `–${potion.max}` : ""} HP`
                            : "Potion ×1"}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
            {opening ? (
              <p className="mt-3 text-muted-foreground">
                Change weapon sets and active spells for free before combat.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Use an unspent potion for 0 AP. Each hero gets one fresh charge next wave.
              </p>
            )}
            <p role="status" className="text-xs font-medium text-primary not-empty:mt-2">
              {message}
            </p>
          </div>
          {!opening && (
            <fieldset className="min-w-0 rounded-xl border bg-muted/40 p-3">
              <legend className="flex items-center gap-2 px-1 font-semibold">
                <HeartPulse className="size-4 text-primary" />
                Party healing · 0 AP
              </legend>
              <p className="mb-2 text-xs text-muted-foreground">
                The party is together. Heal living allies without using a turn. Spent mana carries
                into the next wave.
              </p>
              <div className="grid gap-2 @xl:grid-cols-3">
                <label className="min-w-0 text-xs font-medium">
                  Healer
                  <select
                    className={field}
                    ref={healerSelect}
                    disabled={!healer}
                    value={healer?.id ?? ""}
                    onChange={(e) => {
                      setHealer(Number(e.target.value));
                      setAbility(undefined);
                    }}
                  >
                    {!healer && <option value="">None available</option>}
                    {healers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.mp} MP
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 text-xs font-medium">
                  Healing ability
                  <select
                    className={field}
                    disabled={!spell}
                    value={id ?? ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (isHealing(value)) setAbility(value);
                    }}
                  >
                    {!spell && <option value="">None available</option>}
                    {known.map((key) => (
                      <option key={key} value={key} disabled={healer.mp < spells[key].mp}>
                        {spells[key].name} · {spells[key].mp} MP
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 text-xs font-medium">
                  Healing target
                  <select
                    className={field}
                    disabled={!targets.length}
                    value={target?.id ?? ""}
                    onChange={(e) => setTarget(Number(e.target.value))}
                  >
                    {!target && (
                      <option value="" disabled>
                        {targets.length ? "Choose ally" : "None injured"}
                      </option>
                    )}
                    {targets.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.hp}/{u.maxHP}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p aria-live="polite" className="text-sm">
                  {reason ??
                    (preview && spell && (
                      <>
                        +{preview.min}
                        {preview.max !== preview.min && `–${preview.max}`} HP · {spell.mp} MP (
                        {healer.mp - spell.mp} left)
                      </>
                    ))}
                </p>
                <Button disabled={!!reason} onClick={cast}>
                  Cast{spell && ` ${spell.name}`}
                </Button>
              </div>
            </fieldset>
          )}
        </div>
      </div>
      {page === "spells" && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 @xl:p-5">
          <ActiveSpells game={game} refresh={refresh} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t bg-card p-2">
        <span className="hidden text-xs text-muted-foreground @lg:inline">
          Wave {opening ? game.wave : game.wave + 1}
          {game.upcomingRest && ` · Next rest: ${game.upcomingRest}`}
        </span>
        <Button size="sm" variant="outline" data-testid="hex-prepare" onClick={prepare}>
          <Swords /> Weapon sets · Free
        </Button>
        <Button size="sm" data-testid="hex-start-wave" disabled={!ready} onClick={advance}>
          {!ready ? "Loading…" : opening ? "Start battle" : "Continue"} <ArrowRight />
        </Button>
      </div>
    </section>
  );
}

function ActiveSpells({ game, refresh }: { game: CombatManager; refresh: () => void }) {
  const { spells } = game.config;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Select spells for the next battle. Uncheck an active spell to free a space in its rank.
        Repeated casts use MP. Cantrips are always available.
      </p>
      {game.units
        .filter((unit) => unit.player && unit.knownSpellIds.length)
        .map((unit) => {
          const ranks = [...new Set(unit.knownSpellIds.map((key) => spells[key].level))]
            .filter((rank) => rank > 0)
            .sort((a, b) => a - b);
          return (
            <section
              key={unit.instanceKey}
              aria-label={unit.name}
              className="rounded-xl border bg-card p-3"
            >
              <h4 className="flex justify-between gap-2 font-bold">
                {unit.name}
                <span className="text-xs text-muted-foreground">
                  Level {unit.level} · {unit.mp}/{unit.maxMP} MP
                </span>
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Cantrips ·{" "}
                {unit.knownSpellIds
                  .filter((key) => spells[key].level === 0)
                  .map((key) => spells[key].name)
                  .join(", ")}
              </p>
              {ranks.map((rank) => {
                const count = unit.spellIds.filter((key) => spells[key].level === rank).length;
                const limit = activeLimit(unit, rank);
                return (
                  <fieldset key={rank} className="mt-3 min-w-0">
                    <legend aria-live="polite" className="mb-2 font-semibold">
                      Rank {rank} · {count}/{limit} active
                    </legend>
                    <div className="grid gap-2 @md:grid-cols-2">
                      {unit.knownSpellIds
                        .filter((key) => spells[key].level === rank)
                        .map((key) => {
                          const spell = spells[key],
                            checked = unit.spellIds.includes(key);
                          return (
                            <label
                              key={key}
                              className="flex cursor-pointer items-start gap-2 rounded-lg border p-2 has-checked:border-primary has-checked:bg-primary/10 has-disabled:cursor-default has-focus-visible:ring-2 has-focus-visible:ring-primary"
                            >
                              <input
                                type="checkbox"
                                aria-label={spell.name}
                                className="mt-0.5 size-4 shrink-0 accent-primary"
                                checked={checked}
                                disabled={!checked && count >= limit}
                                onChange={(e) => {
                                  if (game.prepareSpell(unit.id, key, e.target.checked)) refresh();
                                }}
                              />
                              <span className="min-w-0">
                                <strong className="block">{spell.name}</strong>
                                <span className="block text-xs">
                                  {spell.ap} AP · {spell.mp} MP · Range {spell.range}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                  {spellDetail(key, spells, unit)}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </fieldset>
                );
              })}
            </section>
          );
        })}
    </div>
  );
}
