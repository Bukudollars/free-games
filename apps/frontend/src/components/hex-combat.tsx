import {
  ArrowLeftRight,
  Ban,
  ChevronRight,
  FlaskRound,
  Footprints,
  Hexagon,
  LoaderCircle,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Shield,
  ShieldCheck,
  ShieldHalf,
  Swords,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { seededRandom, testOptions } from "@/lib/arena-mode";
import { boardLayout, type Mode } from "@/lib/hex/board";
import { armorClass, attributeNames, modifier } from "@/lib/hex/character";
import { isRangedAttack, totalAttackPenalty } from "@/lib/hex/combat-calculator";
import {
  CombatManager,
  type Command,
  type MissileCast,
  type Resolution,
} from "@/lib/hex/combat-manager";
import { protection } from "@/lib/hex/cover";
import { enemyAction } from "@/lib/hex/enemy-ai";
import { isFeat } from "@/lib/hex/feats";
import { directions, type HexTile } from "@/lib/hex/hex-grid";
import type { HexScene } from "@/lib/hex/scene";
import { type HealingId, isHealing } from "@/lib/hex/spells";
import { useGameDialog } from "./game-dialog";
import { CharacterSheet, Equipment } from "./hex-character-sheet";
import { Intermission } from "./hex-intermission";
import { MissileControls } from "./hex-missile-controls";
import { WeaponSets } from "./hex-weapon-sets";
import { Button } from "./ui/button";

const signed = (value: number) => (value >= 0 ? `+${value}` : String(value));
const attributes = Object.keys(attributeNames) as (keyof typeof attributeNames)[];

type Impact = Extract<Resolution, { type: "attack" | "heal" }> & { id: number };

function start() {
  const seed = new URLSearchParams(window.location.search).get("seed");
  const mode = testOptions(window.location.search);
  return new CombatManager(
    seed !== null || mode ? seededRandom(Number(seed ?? mode?.seed)) : Math.random,
  );
}

// Keep the previous HUD visible while Babylon plays a resolved command.
function snapshot(game: CombatManager) {
  const healingTargets = new Map<HealingId, HexTile[]>();
  for (const id of game.active.spellIds) if (isHealing(id)) healingTargets.set(id, []);
  if (healingTargets.size)
    for (const unit of game.turns.order) {
      if (!unit.player || unit.hp >= unit.maxHP) continue;
      for (const action of game.tileActions(unit.tile)) {
        if (isHealing(action.ability)) healingTargets.get(action.ability)?.push(unit.tile);
      }
    }
  return {
    active: { ...game.active },
    threats: game.units.map((u) => game.threatPenalty(u)),
    party: game.units.filter((u) => u.player).map((u) => ({ ...u })),
    order: game.turns.order.map((unit) => ({ ...unit })),
    round: game.turns.round,
    result: game.result,
    canAdvance: game.canAdvance,
    recovery: game.recovery,
    rewards: game.didLevelUp
      ? game.units
          .filter((u) => u.player)
          .map(({ name, level, hpPerLevel, gain }) => ({ name, level, hpPerLevel, gain }))
      : [],
    log: game.log
      .slice()
      .reverse()
      .map((text, index) => ({ text, id: game.log.length - index })),
    moves: game.reachable(),
    healingTargets,
    fireTargets: game.targets("fireBolt").map((u) => u.tile),
    divineTargets: game.targets("divine").map((u) => u.tile),
    targets: game.targets().map((u) => u.tile),
  };
}
export function CombatUI({ close }: { close: () => void }) {
  const { dialogProps, fullscreenButton } = useGameDialog(close);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HexScene | null>(null);
  const [initial] = useState(start);
  const current = useRef(initial);
  const [view, setView] = useState(() => snapshot(initial));
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [allocation, setAllocation] = useState<MissileCast>();
  const [mode, select] = useState<Mode>(null);
  const [hover, setHover] = useState<HexTile>();
  const [menu, setMenu] = useState<{ tile: HexTile; index: number; potionOnly?: boolean }>();
  const menuRef = useRef<HTMLFieldSetElement>(null);
  const menuKey = menu?.potionOnly ? "potion" : menu?.tile.id;
  useEffect(() => {
    if (menuKey !== undefined)
      menuRef.current
        ?.querySelector<HTMLButtonElement>("button[data-preview]")
        ?.focus({ preventScroll: true });
  }, [menuKey]);
  const [moving, setMoving] = useState<number>();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [weaponId, setWeaponId] = useState<number>();
  const [partyOpen, setPartyOpen] = useState(false);
  const [inspectedKey, inspect] = useState<string>();
  const sidebarLabel = sidebarOpen ? "Hide sidebar" : "Show sidebar";
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const impactId = useRef(0);
  const [impacts, setImpacts] = useState<Impact[]>([]);
  const game = current.current;
  const { active, order, round, log, result, moves, targets } = view;
  const inspected =
    view.party.find((u) => u.instanceKey === (inspectedKey ?? active.instanceKey)) ?? view.party[0];
  const portraits = scene.current?.portraits;
  const activeIndex = order.findIndex((unit) => unit.id === active.id);
  const upcoming = result ? [] : [...order.slice(activeIndex + 1), ...order.slice(0, activeIndex)];
  function portrait(unit: typeof active, size: string) {
    const src = portraits?.[unit.id];
    return (
      <span
        aria-hidden="true"
        className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-muted font-bold`}
        style={{ borderColor: unit.player ? game.config.colors.player : game.config.colors.enemy }}
      >
        {src ? (
          <img className="size-full object-cover brightness-125" src={src} alt="" />
        ) : (
          unit.name[0]
        )}
      </span>
    );
  }
  const layout = boardLayout(game.grid);
  const canAct = status === "ready" && !busy && !result && active.player;
  const missilePlan = allocation ? game.missilePlan(allocation) : null;
  const weaponUnit = view.party.find((u) => u.id === weaponId);
  const hasAlternate =
    active.player && active.classId && game.config.classes[active.classId].equipment.secondary;
  function openWeapons() {
    if (allocation) return;
    if (((!canAct || !hasAlternate) && !view.canAdvance) || busy || partyOpen || locked.current)
      return;
    setWeaponId(view.canAdvance ? view.party[0].id : active.id);
  }
  const choices = menu
    ? game.tileActions(menu.tile).filter((action) => !menu.potionOnly || action.type === "potion")
    : [];
  const preview = menu && choices[menu.index];
  const { missile, divine, fireBolt } = game.config.spells;
  const healingMode = isHealing(mode) ? game.config.spells[mode] : undefined;
  const healing =
    preview?.target && isHealing(preview.ability)
      ? {
          ...game.healingPreview(preview.ability, preview.target),
          spell: game.config.spells[preview.ability],
        }
      : undefined;
  const shelters = canAct ? game.coverSources() : [];
  const foe =
    preview?.target ??
    (canAct && !menu && !healingMode
      ? order.find((u) => !u.player && u.tile === hover)
      : undefined);
  const origin = allocation?.from ?? preview?.path.at(-1) ?? active.tile;
  const aim =
    foe &&
    game.preview(
      foe,
      allocation
        ? "missile"
        : (preview?.ability ?? (mode === "divine" || mode === "fireBolt" ? mode : "attack")),
      origin,
    );
  const stats = aim?.stats;
  const focus = preview?.source ?? foe?.tile;
  const lineStart = layout.project(origin);
  const lineEnd = focus && layout.project(focus);
  const anchor = menu && layout.project(menu.tile);
  const pendingCost =
    weaponUnit && canAct ? game.config.switchCost : (missilePlan?.cost ?? preview?.cost);
  const spending = (i: number) => i < active.ap && i >= active.ap - (pendingCost ?? 0);
  const path =
    missilePlan?.path ??
    (preview
      ? preview.path
      : canAct && mode === "move" && hover && moves.has(hover)
        ? (game.paths.path(active.tile, hover) ?? [])
        : []);
  const cancel = useCallback(() => {
    setMenu(undefined);
    setAllocation(undefined);
    select(null);
    setHover(undefined);
  }, []);
  const resolve = useCallback(
    async (...commands: Command[]) => {
      const renderer = scene.current;
      if (!renderer || locked.current) return;
      const match = current.current;
      locked.current = true;
      setBusy(true);
      cancel();
      const actor = match.active;
      try {
        while (!match.result) {
          const next = match.active.player
            ? match.active === actor
              ? commands.shift()
              : undefined
            : enemyAction(match);
          if (!next) break;
          const action = match.execute(next);
          if (!action) break;
          if (action.type === "move") setMoving(action.actor);
          await renderer.play(action, (attack) => {
            const impact = { ...attack, id: ++impactId.current };
            setImpacts((previous) => [
              ...previous.filter((item) => item.target !== attack.target),
              impact,
            ]);
          });
          if (scene.current !== renderer) return;
          setMoving(undefined);
          setView(snapshot(match));
        }
      } finally {
        if (scene.current === renderer) {
          locked.current = false;
          setBusy(false);
          // The focused tile action disappears on commit. Keep board shortcuts available.
          if (document.activeElement === document.body)
            canvas.current?.focus({ preventScroll: true });
          if (!match.result)
            select(
              match.targets().length
                ? "attack"
                : match.targets("fireBolt").length
                  ? "fireBolt"
                  : "move",
            );
        }
      }
    },
    [cancel],
  );
  useEffect(() => {
    let disposed = false;
    async function init() {
      const { createHexScene } = await import("@/lib/hex/scene");
      if (disposed || !canvas.current) return;
      const renderer = createHexScene(
        canvas.current,
        initial,
        !!testOptions(window.location.search),
      );
      scene.current = renderer;
      await renderer.ready;
      if (disposed) return;
      setStatus("ready");
      await resolve();
    }
    void init().catch((error) => {
      if (!disposed) {
        console.error("Unable to start hex scene", error);
        setStatus("error");
      }
    });
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [initial, resolve]);
  useEffect(() => {
    if (status !== "ready") return;
    scene.current?.highlight({
      selected: result || busy ? undefined : active.tile,
      moves: canAct ? moves : new Map(),
      healing: preview ? isHealing(preview.ability) : isHealing(mode),
      targets: allocation
        ? (missilePlan?.eligible.map((u) => u.tile) ?? [])
        : preview?.target
          ? [preview.target.tile]
          : canAct && isHealing(mode)
            ? (view.healingTargets.get(mode) ?? [])
            : canAct && mode === "fireBolt"
              ? view.fireTargets
              : canAct && mode === "divine"
                ? view.divineTargets
                : canAct && mode === "attack"
                  ? targets
                  : [],
      hover: menu?.tile ?? (canAct ? hover : undefined),
      path,
    });
  });
  function resetBattle(advance: boolean) {
    if (locked.current || !scene.current) return;
    const fresh = advance ? current.current.nextWave() : start();
    if (!fresh) return;
    setImpacts([]);
    current.current = fresh;
    scene.current.reset(fresh);
    setView(snapshot(fresh));
    void resolve();
  }
  function beginMissiles(from = game.active.tile) {
    cancel();
    setAllocation(game.missileCast([], from));
  }
  function confirmMissiles() {
    if (!allocation || !canAct) return;
    const plan = game.missilePlan(allocation);
    if (plan?.commands.length) void resolve(...plan.commands);
    else cancel();
  }
  function confirm(tile?: HexTile, preferred = mode) {
    if (!canAct) return;
    if (allocation) {
      const unit = missilePlan?.eligible.find((u) => u.tile === tile);
      if (unit && tile && allocation.targets.length < missile.projectiles)
        setAllocation({ ...allocation, targets: [...allocation.targets, { unit, tile }] });
      return;
    }
    const actions = tile ? game.tileActions(tile) : [];
    const index =
      preferred === "fireBolt" || preferred === "divine" || isHealing(preferred)
        ? actions.findIndex((a) => a.ability === preferred)
        : 0;
    if (isHealing(preferred) && index < 0) {
      setMenu(undefined);
      return;
    }
    setMenu(tile && actions.length ? { tile, index: Math.max(0, index) } : undefined);
    if (tile === active.tile && !healingMode)
      select(targets.length ? "attack" : view.fireTargets.length ? "fireBolt" : "move");
  }
  function pick(event: { clientX: number; clientY: number }) {
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect) return;
    return layout.pick(
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,
    );
  }
  const threat = view.threats[active.id];
  const { penalty, total: basicPenalty } = totalAttackPenalty(
    active,
    "attack",
    game.config,
    threat,
  );
  const { sides, bonus } = game.config.equipment.healingPotion;
  const potionDice = `2d${sides}+${bonus}`;
  const potionHint = !active.potionCharges
    ? "Potion used this wave"
    : active.hp === active.maxHP
      ? "Drink Potion · Already at full HP"
      : `Drink Potion · ${potionDice} HP (up to ${game.potionHealingLimit}) · ${game.config.potionCost} AP`;
  const defenseHint = `Defend · +${game.config.defendBonus} AC until next turn · ${game.config.defendCost} AP`;
  const feat = preview && isFeat(preview.ability) ? game.config.feats[preview.ability] : undefined;
  const hint =
    result ??
    (healingMode && !preview
      ? `${healingMode.name} · ${healingMode.ap} AP · ${healingMode.mp} MP · Range ${healingMode.range} · Choose an injured ally or yourself`
      : preview?.ability === "missile"
        ? `${missile.name} · ${preview.cost} AP · ${missile.mp} MP · ${active.mp - missile.mp} MP left`
        : preview?.source
          ? `Take Cover · +${game.config.coverBonus.heavy} AC across this crate`
          : !menu && aim
            ? aim.cover === "full"
              ? "Full cover · Firing line blocked"
              : `${foe?.name} · ${aim.cover} cover · AC ${stats?.ac}`
            : !menu && hover?.terrain
              ? `${hover.terrain.cover === "none" ? "No" : hover.terrain.cover} cover${shelters.includes(hover) ? " · Click to Take Cover" : ""}`
              : preview && feat?.accuracyBonus
                ? `${preview.label} · +${feat.accuracyBonus} to hit · ${preview.cost} AP`
                : preview && feat?.extraWeaponDice
                  ? `${preview.label} · ${active.weaponDice + feat.extraWeaponDice}d${active.weaponDie} + ${active.damageBonus} · ${preview.cost} AP`
                  : preview?.type === "potion"
                    ? potionHint
                    : preview?.type === "defend"
                      ? defenseHint
                      : preview
                        ? `Confirm action · ${preview.cost} AP`
                        : busy
                          ? `${active.name} is acting…`
                          : mode === "fireBolt"
                            ? `${fireBolt.name} · ${fireBolt.ap} AP · ${fireBolt.mp} MP`
                            : mode === "divine"
                              ? `${divine.name} · Cantrip · Range ${divine.range} · ${divine.ap} AP · ${divine.mp} MP`
                              : mode === "move"
                                ? path.length
                                  ? `Move ${path.length} / ${active.speed} hexes · ${game.config.moveCost} AP`
                                  : "Choose a blue hex to move"
                                : mode === "attack"
                                  ? targets.length
                                    ? active.attack !== "melee"
                                      ? `${active.attackName} · Range ${active.range} · Choose a red target`
                                      : "Choose a red target"
                                    : "No targets in range"
                                  : `Select the ${active.name} or choose an action`);
  return (
    <dialog
      {...dialogProps}
      onKeyDown={(event) => {
        // Consume keyboard Escape before the dialog's native close request.
        if (
          !(event.target instanceof HTMLSelectElement) &&
          event.key.toLowerCase() === "x" &&
          !event.repeat &&
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey
        ) {
          event.preventDefault();
          openWeapons();
          return;
        }
        if (event.key === "Escape" && allocation) {
          event.preventDefault();
          cancel();
          canvas.current?.focus({ preventScroll: true });
        } else if (event.key === "Escape" && menu) {
          event.preventDefault();
          setMenu(undefined);
          canvas.current?.focus({ preventScroll: true });
        } else if (event.key === "Escape" && dialogProps["data-fullscreen"]) {
          dialogProps.onCancel(event);
        }
      }}
      onCancel={(event) => {
        if (dialogProps["data-fullscreen"]) dialogProps.onCancel(event);
        else if (allocation || mode || busy) {
          event.preventDefault();
          cancel();
        } else dialogProps.onCancel(event);
      }}
      aria-label="Hex Tactics"
      data-testid="hex-dialog"
      className="hex-dialog m-auto w-[min(96vw,1380px)] max-w-none rounded-2xl border bg-card text-foreground backdrop:bg-black/85"
    >
      <header className="flex flex-wrap items-center gap-1 border-b px-2 py-1 sm:gap-2 sm:px-3">
        <div className="hidden flex-1 items-center gap-2 min-[1150px]:flex">
          <Hexagon className="text-primary" />
          <h2 className="mr-auto text-lg font-bold">Hex Tactics</h2>
        </div>
        <div data-testid="hex-turn" aria-live="polite" className="flex items-center gap-2">
          {portrait(active, "size-10 sm:size-14")}
          <div className="leading-tight">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {result ?? (active.player ? "Your turn" : "Enemy turn")}
            </div>
            <div className="font-bold sm:text-lg">{active.name}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 max-[700px]:order-last max-[700px]:w-full max-[700px]:justify-between sm:gap-3">
          {upcoming.length > 0 && (
            <div className="flex items-center gap-1 sm:gap-2">
              <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground max-[400px]:sr-only min-[701px]:max-[800px]:sr-only">
                Up next
              </span>
              <ol aria-label="Upcoming turns" className="flex gap-1 max-[360px]:gap-0.5 sm:gap-2">
                {upcoming.map((unit) => (
                  <li key={unit.id} title={unit.name} className="flex items-center gap-1 text-xs">
                    {portrait(unit, "size-7 max-[400px]:size-5.5 lg:size-9")}
                    <span className="max-xl:sr-only">{unit.name}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <Button
            data-testid="hex-party"
            aria-haspopup="dialog"
            aria-label="Party details"
            variant="secondary"
            size="sm"
            className="px-2"
            onClick={() => {
              inspect(inspected.instanceKey);
              setPartyOpen(true);
            }}
          >
            <UsersRound />
            Party
          </Button>
        </div>
        <div className="ml-auto flex items-center justify-end gap-1 max-[360px]:gap-0 sm:flex-1 sm:gap-2">
          <span className="text-right whitespace-nowrap text-xs text-muted-foreground sm:text-sm">
            <span className="block">Wave {game.wave}/2</span>Round {round}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="px-1.5 xl:px-3"
            aria-label={sidebarLabel}
            title={sidebarLabel}
            aria-expanded={sidebarOpen}
            aria-controls="hex-sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <PanelRightClose /> : <PanelRightOpen />}
            <span className="hidden xl:inline">{sidebarLabel}</span>
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Restart combat"
            disabled={busy || status !== "ready"}
            onClick={() => resetBattle(false)}
          >
            <RotateCcw />
          </Button>
          {fullscreenButton}
          <Button size="icon-sm" variant="ghost" aria-label="Close" onClick={close}>
            <X />
          </Button>
        </div>
      </header>
      {weaponUnit && (
        <WeaponSets
          game={game}
          unit={weaponUnit}
          party={view.party}
          select={setWeaponId}
          close={() => setWeaponId(undefined)}
          commit={(set) => {
            if (locked.current) return;
            if (view.canAdvance) {
              if (game.prepareSet(weaponUnit.id, set)) setView(snapshot(game));
            } else if (canAct && active.id === weaponUnit.id) {
              setWeaponId(undefined);
              void resolve({ type: "switch", set });
            }
          }}
        />
      )}
      {partyOpen && (
        <CharacterSheet
          party={view.party}
          selected={inspected}
          threat={view.threats[inspected.id]}
          actingId={result ? undefined : active.id}
          portrait={portrait}
          config={game.config}
          select={inspect}
          close={() => setPartyOpen(false)}
        />
      )}
      <div className="hex-layout">
        <section className="hex-play relative">
          {view.canAdvance && (
            <Intermission
              game={game}
              refresh={() => setView(snapshot(game))}
              prepare={openWeapons}
              advance={() => resetBattle(true)}
            />
          )}
          <div inert={view.canAdvance} className="hex-field bg-background">
            <div
              className="hex-map relative"
              style={{ "--aspect": layout.width / layout.height } as React.CSSProperties}
            >
              <canvas
                ref={canvas}
                aria-label="Combat grid"
                data-testid="hex-board"
                tabIndex={0}
                className="absolute inset-0 size-full touch-none select-none outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-primary [image-rendering:auto]!"
                onPointerMove={(e) => {
                  if (canAct) setHover(pick(e));
                }}
                onPointerLeave={() => setHover(undefined)}
                onClick={(e) => confirm(pick(e))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  cancel();
                }}
                onKeyDown={(e) => {
                  if (!canAct) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    confirm(hover ?? active.tile);
                    return;
                  }
                  const index = [
                    "ArrowRight",
                    "ArrowLeft",
                    "ArrowUp",
                    "ArrowDown",
                    "q",
                    "e",
                    "a",
                    "d",
                    "z",
                    "c",
                  ].indexOf(e.key);
                  if (index < 0) return;
                  e.preventDefault();
                  const [dq, dr] = directions[[0, 3, 5, 2, 4, 5, 3, 0, 2, 1][index]];
                  const tile = hover ?? active.tile;
                  setHover(game.grid.at(tile.q + dq, tile.r + dr) ?? tile);
                }}
              />
              {lineEnd && (
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
                  <line
                    x1={`${lineStart.left * 100}%`}
                    y1={`${lineStart.top * 100}%`}
                    x2={`${lineEnd.left * 100}%`}
                    y2={`${lineEnd.top * 100}%`}
                    stroke={
                      aim?.cover === "full" ? game.config.colors.enemy : game.config.colors.player
                    }
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                </svg>
              )}
              {game.grid.tiles
                .filter((t) => t.terrain && t.terrain.cover !== "none")
                .map((t) => {
                  const pos = layout.project(t);
                  const Icon =
                    t.terrain?.cover === "full"
                      ? Ban
                      : t.terrain?.cover === "heavy"
                        ? Shield
                        : ShieldHalf;
                  const available = shelters.includes(t);
                  const held = order.some((u) => protection(u) === t);
                  return (
                    <span
                      key={t.id}
                      aria-hidden="true"
                      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-0.5 ${held ? "bg-emerald-800 text-white ring-2 ring-emerald-300" : available ? "bg-primary text-primary-foreground ring-2 ring-white" : "bg-background/75 text-foreground"}`}
                      style={{ left: `${pos.left * 100}%`, top: `${pos.top * 100}%` }}
                    >
                      {held ? (
                        <ShieldCheck className="size-[clamp(8px,1.8cqw,16px)]" />
                      ) : (
                        <Icon className="size-[clamp(8px,1.8cqw,16px)]" />
                      )}
                    </span>
                  );
                })}
              {status === "ready" &&
                order.map((u) => {
                  if (moving === u.id) return null;
                  const eligible = missilePlan?.eligible.some((target) => target.id === u.id);
                  const assigned =
                    allocation?.targets.filter((t) => t.unit.id === u.id).length ?? 0;
                  const pos = layout.project(u.tile);
                  return (
                    <button
                      type="button"
                      key={u.id}
                      data-testid={`hex-unit-${u.id}`}
                      disabled={busy || !!result || (!!allocation && !eligible)}
                      aria-label={`${u.name}, ${eligible ? `${assigned} missiles assigned, ` : ""}${u.hp} HP, ${u.ap} of ${u.maxAP} AP${u.defenseBonus ? ", defending" : ""}${protection(u) ? ", taking cover" : ""}`}
                      onPointerEnter={() => setHover(u.tile)}
                      onPointerLeave={() => setHover(undefined)}
                      onClick={() => confirm(u.tile)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        cancel();
                      }}
                      className="absolute min-w-[min(6.5cqw,1.5rem)] -translate-x-1/2 rounded bg-background/95 px-[clamp(1px,3cqw_-_8px,4px)] text-[clamp(9px,1.45cqw,13px)] leading-tight font-bold shadow disabled:pointer-events-none"
                      style={{ left: `${pos.left * 100}%`, top: `${pos.top * 100 + 2}%` }}
                    >
                      {eligible && (
                        <span
                          aria-hidden="true"
                          data-testid={`hex-missile-count-${u.id}`}
                          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 rounded-full border bg-primary px-1 text-xs font-bold text-primary-foreground shadow"
                        >
                          ×{assigned}
                        </span>
                      )}
                      {protection(u) && (
                        <ShieldCheck className="pointer-events-none absolute -top-2 -left-1 size-4 fill-background text-emerald-400" />
                      )}
                      {u.defenseBonus > 0 && (
                        <Shield
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2 -right-1 size-3 fill-background text-primary"
                        />
                      )}
                      <span className="hex-name">{u.name} </span>
                      {u.hp}
                      <span
                        className="block h-0.5"
                        style={{
                          background: u.player
                            ? game.config.colors.player
                            : game.config.colors.enemy,
                          width: `${(100 * u.hp) / u.maxHP}%`,
                        }}
                      />
                      {u.maxMP > 0 && (
                        <span className="mt-0.5 block h-0.5 bg-sky-950" aria-hidden="true">
                          <span
                            className="block h-full bg-sky-400"
                            style={{ width: `${(100 * u.mp) / u.maxMP}%` }}
                          />
                        </span>
                      )}
                      <span aria-hidden="true" className="flex gap-0.5 py-0.5">
                        {Array.from({ length: u.maxAP }, (_, i) => (
                          <span
                            key={String(i + 1)}
                            data-filled={i < u.ap}
                            data-cost={u.id === active.id && spending(i)}
                            className="h-[3px] flex-1 rounded-full bg-muted-foreground/35 data-[filled=true]:bg-primary data-[cost=true]:bg-amber-400!"
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              {menu && anchor && preview && (
                <fieldset
                  key={menuKey}
                  ref={menuRef}
                  aria-label="Tile actions"
                  onContextMenu={(event) => {
                    event.preventDefault();
                    cancel();
                  }}
                  className="absolute z-20 flex max-h-full min-w-0 w-56 max-w-full -translate-x-1/2 -translate-y-1/2 flex-col gap-1 overflow-auto rounded-xl border bg-card p-1 shadow-xl"
                  style={{
                    left: `var(--menu-center, clamp(7rem, ${anchor.left * 100}%, 100% - 7rem))`,
                    top:
                      choices.length > 3
                        ? "50%"
                        : choices.some((c) => c.target)
                          ? `var(--menu-center, clamp(min(50%,6.5rem), ${anchor.top * 100}% + ${anchor.top < 0.5 ? 8 : -8}rem, max(50%,100% - 6.5rem)))`
                          : `var(--menu-center, clamp(4rem, ${anchor.top * 100}% + ${anchor.top < 0.5 ? 1 : -1} * ${choices.length * 1.15 + 1.5}rem, 100% - 4rem))`,
                  }}
                >
                  <div className="flex min-h-8 flex-col gap-1 overflow-y-auto">
                    {choices.map((choice, index) => {
                      const highlight = () => setMenu({ ...menu, index });
                      return (
                        <Button
                          key={`${choice.type}-${choice.target?.id ?? choice.source?.id}`}
                          size="sm"
                          variant={index === menu.index ? "default" : "secondary"}
                          className="h-auto min-h-7 shrink-0 justify-between whitespace-normal py-1 text-left"
                          data-testid={`hex-action-${choice.type}`}
                          data-preview={index === menu.index || undefined}
                          onPointerMove={index === menu.index ? undefined : highlight}
                          onFocus={highlight}
                          onClick={() =>
                            choice.ability === "missile"
                              ? beginMissiles(choice.path.at(-1))
                              : void resolve(...choice.commands)
                          }
                        >
                          {choice.source
                            ? `Take Cover · Crate ${choice.source.id}`
                            : choice.type === "move"
                              ? "Move"
                              : choice.type === "potion"
                                ? `Drink Potion · ${potionDice} HP`
                                : choice.type === "defend"
                                  ? `Defend · +${game.config.defendBonus} AC`
                                  : `${choice.label} · ${choice.target?.name}`}
                          <span className="shrink-0">
                            {choice.cost} AP
                            {!!choice.mp && (
                              <>
                                <br />
                                {choice.mp} MP
                              </>
                            )}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                  {choices.some((c) => c.target) && !foe && (
                    <div className="grid h-[83px] shrink-0 place-items-center text-center text-xs text-muted-foreground">
                      Move {path.length} hexes · {preview.cost} AP
                      <br />
                      Select an action to preview
                    </div>
                  )}
                  {healing && foe ? (
                    <div
                      data-testid="hex-healing-preview"
                      className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs"
                    >
                      <strong>
                        {foe.name} · {foe.hp}/{foe.maxHP} HP
                      </strong>
                      <div>
                        1d{healing.spell.die} + {healing.bonus}{" "}
                        {attributeNames[active.castingAttribute ?? active.primary]} · Heal{" "}
                        {healing.min === healing.max
                          ? healing.min
                          : `${healing.min}–${healing.max}`}{" "}
                        HP
                      </div>
                      <div>{active.mp - healing.spell.mp} MP left</div>
                    </div>
                  ) : preview.ability === "missile" && foe && stats ? (
                    <div
                      data-testid="hex-odds"
                      className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs"
                    >
                      <strong>
                        {foe.name} · {foe.hp} HP{" "}
                      </strong>
                      <div>
                        {missile.projectiles} × (1d{missile.die} + {missile.bonus}) force
                      </div>
                      <div>Automatic hit · No critical</div>
                      <div>
                        {stats.min}–{stats.max} total · {active.mp - missile.mp} MP left
                      </div>
                    </div>
                  ) : (
                    foe &&
                    stats &&
                    aim && (
                      <div
                        data-testid="hex-odds"
                        className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs leading-tight"
                      >
                        <strong>
                          {foe.name} · {foe.hp} HP · AC {foe.ac}
                          {foe.defenseBonus > 0 && ` +${foe.defenseBonus} shield`}
                        </strong>
                        <div>
                          {aim.cover === "none" ? "No" : aim.cover} cover{" "}
                          {aim.ignored ? "ignored (+0)" : `+${aim.bonus}`} · AC {stats.ac}
                        </div>
                        <div>
                          Atk {stats.attackBonus} + {stats.aimBonus} − {stats.penalty}
                          {stats.adjacentPenalty
                            ? ` − ${stats.adjacentPenalty} (adjacent hostile)`
                            : ""}{" "}
                          = {stats.modifier >= 0 ? "+" : ""}
                          {stats.modifier}
                        </div>
                        <div>
                          Hit {stats.hit}% · Crit {stats.critical}%
                        </div>
                        <div>
                          Damage {stats.min}–{stats.max} · Crit {2 * stats.min}–{2 * stats.max}
                        </div>
                      </div>
                    )
                  )}
                </fieldset>
              )}
              {impacts.map((impact) => {
                const { left, top } = layout.project(impact.to);
                const { id } = impact;
                const damage = impact.type === "attack" && impact.damage;
                const critical = impact.type === "attack" && impact.critical;
                return (
                  <span
                    key={id}
                    data-testid="hex-impact"
                    data-target={impact.target}
                    className={`hex-impact pointer-events-none absolute z-10 select-none whitespace-nowrap font-black ${impact.type === "heal" ? "text-emerald-300" : critical ? "text-amber-300" : damage ? "text-rose-300" : "text-slate-100"}`}
                    style={{
                      left: `clamp(3.5em, ${left * 100}%, 100% - 3.5em)`,
                      top: `max(3.2em + 5cqw, ${top * 100}%)`,
                    }}
                    onAnimationEnd={() =>
                      setImpacts((items) => items.filter((item) => item.id !== id))
                    }
                  >
                    {impact.type === "heal" ? (
                      <strong className="text-[1.4em]">+{impact.healing} HP</strong>
                    ) : damage ? (
                      <>
                        {critical ? "CRIT!" : "HIT"}{" "}
                        <strong className="text-[1.4em]">−{damage}</strong>
                      </>
                    ) : (
                      "MISS"
                    )}
                  </span>
                );
              })}
              {status !== "ready" && (
                <div
                  role="status"
                  className="absolute inset-0 flex items-center justify-center gap-2 bg-background/90 text-sm"
                >
                  {status === "loading" ? (
                    <>
                      <LoaderCircle className="animate-spin" />
                      Preparing the battlefield…
                    </>
                  ) : (
                    "Unable to load the battlefield. Check WebGL and reopen."
                  )}
                </div>
              )}
              {result && !view.canAdvance && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center-safe gap-1 overflow-y-auto bg-background/85 p-1 text-center sm:gap-2">
                  <h3 className="text-xl font-bold sm:text-3xl">{result}</h3>
                  {view.recovery && (
                    <section
                      data-testid="hex-rest"
                      aria-label="Party recovery"
                      className="w-full max-w-sm text-xs sm:text-sm"
                    >
                      <h4 className="font-bold text-primary">
                        Wave {view.recovery.wave} complete ·{" "}
                        {view.recovery.type === "short" ? "Short" : "Long"} rest
                      </h4>
                      <ul className="mx-2 divide-y rounded-lg border bg-card px-2 text-left tabular-nums">
                        {view.recovery.members.map(({ name, hp, mp, channel }) => (
                          <li key={name} className="flex flex-wrap items-baseline gap-x-2 py-0.5">
                            <strong className="w-12">{name}</strong>
                            <span>
                              HP {hp.before} → {hp.after}/{hp.max} (+{hp.gain})
                            </span>
                            {mp.max > 0 && (
                              <span>
                                MP {mp.before} → {mp.after}/{mp.max} (+{mp.gain})
                              </span>
                            )}
                            {channel.gain > 0 && (
                              <span>
                                Channel Divinity {channel.before} → {channel.after}/{channel.max}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {view.rewards.length > 0 && (
                    <div role="status" data-testid="hex-level-up" className="text-xs sm:text-sm">
                      <p className="font-bold text-primary">
                        Party level up · Level {view.rewards[0].level}
                      </p>
                      <ul className="mt-1 flex gap-2 max-[400px]:text-[10px] sm:gap-3">
                        {view.rewards.map((hero) => (
                          <li key={hero.name}>
                            {hero.name}
                            <strong className="block">+{hero.hpPerLevel} max HP</strong>
                            {hero.gain && (
                              <span className="block whitespace-nowrap">
                                {attributeNames[hero.gain.stat]} {hero.gain.before} →{" "}
                                {hero.gain.after}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="text-center text-xs sm:text-sm">
                    {game.wave === 2 && result === "Victory"
                      ? "Both waves cleared!"
                      : `Wave ${game.wave} of 2`}
                  </p>
                  <Button onClick={() => resetBattle(false)}>Play again</Button>
                </div>
              )}
            </div>
          </div>
          <div
            inert={view.canAdvance}
            className="hex-actions flex flex-wrap items-center justify-center gap-2 border-t p-2 sm:p-3"
          >
            {allocation ? (
              <MissileControls
                cast={allocation}
                plan={missilePlan}
                spell={missile}
                assign={confirm}
                undo={() =>
                  setAllocation({ ...allocation, targets: allocation.targets.slice(0, -1) })
                }
                cancel={cancel}
                confirm={confirmMissiles}
              />
            ) : (
              <>
                <span
                  className="w-full text-center text-xs text-muted-foreground xl:mr-auto xl:grid xl:min-h-[2lh] xl:w-56 xl:place-items-center"
                  aria-live="polite"
                >
                  {status === "error"
                    ? "Scene unavailable"
                    : status === "ready"
                      ? hint
                      : "Loading…"}
                </span>
                {shelters.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    data-testid="hex-cover"
                    className="max-[500px]:hidden"
                    onClick={() => confirm(shelters.length === 1 ? shelters[0] : active.tile, null)}
                  >
                    <ShieldHalf />
                    Take Cover
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={mode === "move" ? "default" : "secondary"}
                  aria-pressed={mode === "move"}
                  disabled={!canAct || !moves.size}
                  onClick={() => {
                    setMenu(undefined);
                    select("move");
                  }}
                >
                  <Footprints />
                  Move
                </Button>
                <Button
                  size="sm"
                  variant={mode === "attack" ? "default" : "secondary"}
                  aria-pressed={mode === "attack"}
                  disabled={!canAct || !targets.length}
                  onClick={() => {
                    setMenu(undefined);
                    select("attack");
                  }}
                >
                  <Swords />
                  {active.attackName}
                </Button>
                {active.spellIds.includes("missile") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    data-testid="hex-missile"
                    disabled={!canAct || !game.targets("missile").length}
                    onClick={() => beginMissiles()}
                  >
                    {missile.name}
                  </Button>
                )}
                {active.spellIds.includes("fireBolt") && (
                  <Button
                    size="sm"
                    variant={mode === "fireBolt" ? "default" : "secondary"}
                    aria-pressed={mode === "fireBolt"}
                    disabled={!canAct || !view.fireTargets.length}
                    onClick={() => {
                      setMenu(undefined);
                      select("fireBolt");
                    }}
                  >
                    {fireBolt.name}
                  </Button>
                )}
                {active.spellIds.includes("divine") && (
                  <Button
                    size="sm"
                    variant={mode === "divine" ? "default" : "secondary"}
                    aria-pressed={mode === "divine"}
                    disabled={!canAct || !view.divineTargets.length}
                    onClick={() => {
                      setMenu(undefined);
                      select("divine");
                    }}
                  >
                    {divine.name}
                  </Button>
                )}
                {Array.from(view.healingTargets, ([id, tiles]) => {
                  const spell = game.config.spells[id];
                  return (
                    <Button
                      key={id}
                      size="sm"
                      data-testid={`hex-${spell.buttonId}`}
                      variant={mode === id ? "default" : "secondary"}
                      aria-pressed={mode === id}
                      title={`${spell.name} · ${spell.ap} AP · ${spell.mp} MP · Range ${spell.range}`}
                      disabled={!canAct || !tiles.length}
                      onClick={() => {
                        setMenu(undefined);
                        select(mode === id ? null : id);
                      }}
                    >
                      {spell.name}
                    </Button>
                  );
                })}
                {hasAlternate && !result && (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-keyshortcuts="X"
                    title={`Switch weapons (X) · ${game.config.switchCost} AP`}
                    data-testid="hex-switch"
                    disabled={!canAct}
                    onClick={openWeapons}
                  >
                    <ArrowLeftRight />
                    Switch · {game.config.switchCost} AP
                  </Button>
                )}
                {active.equipment?.shield && (
                  <Button
                    size="sm"
                    variant="secondary"
                    data-testid="hex-defend"
                    title={defenseHint}
                    disabled={!canAct || !game.canDefend}
                    onClick={() => confirm(active.tile, null)}
                  >
                    <Shield />
                    {active.defenseBonus ? "Defending" : "Defend"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  data-testid="hex-potion"
                  aria-label={`Drink Potion, ${active.potionCharges} remaining this wave`}
                  title={potionHint}
                  disabled={!canAct || !game.potionHealingLimit}
                  className="gap-0.5"
                  onClick={() => setMenu({ tile: active.tile, index: 0, potionOnly: true })}
                >
                  <FlaskRound className="block! size-3.5!" />
                  {active.potionCharges}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canAct}
                  onClick={() => void resolve({ type: "end" })}
                >
                  End Turn
                  <ChevronRight />
                </Button>
              </>
            )}
          </div>
        </section>
        <aside
          id="hex-sidebar"
          aria-label="Battle details"
          hidden={!sidebarOpen}
          className="hex-hud flex min-h-0 flex-col gap-3 p-3"
        >
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold">{active.name}</h3>
              {active.player && (
                <span className="ml-2 text-xs text-muted-foreground">
                  Level {active.level} · {attributeNames[active.primary]}{" "}
                  {active.attributes[active.primary]}
                </span>
              )}
              <span className="ml-auto mr-2 text-xs text-muted-foreground">
                {active.ap} AP{pendingCost && ` − ${pendingCost}`}
              </span>
              <div
                role="img"
                aria-label={`${active.ap} action points${pendingCost ? `, costs ${pendingCost}` : ""}`}
                className="flex gap-1"
              >
                {Array.from({ length: active.maxAP }, (_, i) => (
                  <Hexagon
                    key={String(i + 1)}
                    className={
                      spending(i)
                        ? "size-4 fill-amber-400 text-amber-400"
                        : i < active.ap
                          ? "size-4 fill-primary text-primary"
                          : "size-4 text-muted-foreground"
                    }
                  />
                ))}
              </div>
            </div>
            <div className="my-2 h-1.5 overflow-hidden rounded bg-muted">
              <div
                className="h-full bg-primary"
                style={{ width: `${(active.hp * 100) / active.maxHP}%` }}
              />
            </div>
            <div className="flex justify-between text-xs">
              <strong>
                {active.hp}/{active.maxHP} HP
              </strong>
              <span>
                AC {armorClass(active)}
                {active.defenseBonus > 0 && ` (+${active.defenseBonus})`}
              </span>
              <span>Speed {active.speed}</span>
              <span>Atk {signed(active.attackBonus - basicPenalty)}</span>
            </div>
            {threat > 0 &&
              (active.attack !== "melee" ||
                active.spellIds.some((id) => isRangedAttack(active, id, game.config))) && (
                <p className="text-xs font-medium text-destructive" data-testid="hex-threat">
                  Adjacent hostile · −{threat} to ranged attacks
                </p>
              )}
            {active.maxMP > 0 && (
              <div className="mt-1 flex items-center gap-2 text-xs">
                <meter
                  aria-label={`${active.name} mana`}
                  min={0}
                  max={active.maxMP}
                  value={active.mp}
                  className="sr-only"
                />
                <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${(100 * active.mp) / active.maxMP}%` }}
                  />
                </div>
                {active.mp}/{active.maxMP} MP
              </div>
            )}
          </div>
          <div className="hidden text-xs text-muted-foreground min-[761px]:block [@media(max-height:540px)]:hidden">
            {active.attackLabel} {active.weaponDice}d{active.weaponDie} {signed(active.damageBonus)}{" "}
            · Multiple attacks −{penalty}
          </div>
          {active.spellIds.map((id) => {
            const bolt = game.config.spells[id];
            return (
              bolt.kind === "bolt" && (
                <div key={id} className="text-xs">
                  {bolt.name} · Cantrip · {bolt.ap} AP · {bolt.mp} MP ·{" "}
                  {signed((active.spellAttackBonus ?? 0) - penalty - threat)} to hit ·{" "}
                  {active.cantripDice}d{bolt.die} {bolt.damage} · Range {bolt.range}
                </div>
              )
            );
          })}
          {active.player && (
            <details className="text-xs" data-testid="hex-stats">
              <summary className="cursor-pointer">Class stats</summary>
              <dl className="my-2 grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums">
                {attributes.map((key) => {
                  const score = active.attributes[key];
                  return (
                    <div key={key} className="flex justify-between">
                      <dt>{attributeNames[key]}</dt>
                      <dd>
                        {score} ({signed(modifier(score))})
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <p>
                Proficiency {signed(active.proficiencyBonus)} · Initiative{" "}
                {signed(active.initiativeBonus)}
              </p>
              <p>
                {active.attackLabel} · {signed(active.attackBonus)} base · Range {active.range}
              </p>
              {active.featIds
                .filter((id) => game.config.feats[id].weapon === active.attack)
                .map((id) => (
                  <p key={id}>
                    Feat · {game.config.feats[id].name} · {game.config.feats[id].ap} AP
                  </p>
                ))}
              {active.spellAttackBonus !== undefined && (
                <p>
                  Spell attack {signed(active.spellAttackBonus)} · Save DC {active.spellSaveDC}
                </p>
              )}
              {active.channelDivinityCharges > 0 && (
                <p>Channel Divinity · {active.channelDivinityCharges} charge</p>
              )}
            </details>
          )}
          {active.equipment && (
            <details className="text-xs" data-testid="hex-gear">
              <summary className="cursor-pointer">
                Equipment · Set {active.activeSet} · {active.mainHand}
              </summary>
              <Equipment unit={active} config={game.config} />
            </details>
          )}
          <div className="border-t pt-2">
            <h4 className="mb-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Initiative
            </h4>
            <ol className="hex-order flex flex-col gap-1">
              {order.map((u) => (
                <li
                  className={`flex items-center gap-2 rounded-md px-2 py-1 text-xs ${active.id === u.id ? "bg-primary/15 font-bold" : "bg-muted"}`}
                  key={u.id}
                >
                  <span className="text-muted-foreground">{u.initiative}</span>
                  {u.name}
                  <span className="ml-auto">{u.hp} HP</span>
                </li>
              ))}
            </ol>
          </div>
          <section className="flex min-h-0 flex-1 flex-col border-t">
            <h4 className="py-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Combat log
            </h4>
            <ol
              aria-label="Combat log entries"
              key={log[0]?.id}
              data-testid="hex-log"
              className="overflow-y-auto overscroll-contain text-xs leading-relaxed text-muted-foreground"
            >
              {log.map((line) => (
                <li key={line.id} className="border-b py-1.5 first:text-foreground">
                  {line.text}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </dialog>
  );
}
