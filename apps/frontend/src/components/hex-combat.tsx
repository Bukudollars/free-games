import {
  Ban,
  ChevronRight,
  Hexagon,
  LoaderCircle,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Scan,
  Shield,
  ShieldCheck,
  ShieldHalf,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { boardLayout, type Mode, maxZoom } from "@/lib/hex/board";
import { armorClass, attributeNames, modifier } from "@/lib/hex/character";
import { attackPenalty, isRangedAttack, totalAttackPenalty } from "@/lib/hex/combat-calculator";
import {
  CombatManager,
  type Command,
  type MissileCast,
  type Resolution,
  type TileAction,
} from "@/lib/hex/combat-manager";
import { runCombat } from "@/lib/hex/combat-runner";
import { protection } from "@/lib/hex/cover";
import { isFeat, reactionFeats } from "@/lib/hex/feats";
import { directions, distance, type HexTile } from "@/lib/hex/hex-grid";
import { type ActionSlot, buildHotbar } from "@/lib/hex/hotbar";
import type { ReactionPrompt } from "@/lib/hex/reactions";
import type { HexScene } from "@/lib/hex/scene";
import { type Element, elements, isHealing, isSupport, spellDetail } from "@/lib/hex/spells";
import { statusDetails } from "@/lib/hex/status-effects";
import { seededRandom, testOptions } from "@/lib/hex/test-mode";
import { useGameDialog } from "./game-dialog";
import { CharacterSheet, Equipment } from "./hex-character-sheet";
import { HexHotbar } from "./hex-hotbar";
import { Intermission } from "./hex-intermission";
import { MissileControls } from "./hex-missile-controls";
import { WeaponSets } from "./hex-weapon-sets";
import { Button } from "./ui/button";
import { useBoardCamera } from "./use-board-camera";

const signed = (value: number) => (value >= 0 ? `+${value}` : String(value));
const attributes = Object.keys(attributeNames) as (keyof typeof attributeNames)[];

type Impact = Extract<Resolution, { type: "attack" | "heal" }> & { id: number };

type Decision = { prompt: ReactionPrompt; answer: (use: boolean) => void };

function ReactionDialog({ prompt, answer }: Decision) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const { reactor, opponent, id } = prompt;
  return (
    <dialog
      ref={ref}
      aria-labelledby="reaction-title"
      aria-describedby="reaction-detail"
      className="m-auto w-[min(92vw,24rem)] rounded-xl border bg-card p-5 text-card-foreground shadow-lg backdrop:bg-black/50"
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        answer(false);
      }}
    >
      <p className="text-sm text-muted-foreground">
        {reactor.name} · {reactor.hp}/{reactor.maxHP} HP · 1 reaction
      </p>
      <h2 id="reaction-title" className="my-2 text-lg font-bold">
        {reactionFeats[id]}
      </h2>
      <p id="reaction-detail" className="text-sm">
        {prompt.id === "shieldBlock" ? (
          <>
            Reduce {opponent.name}’s {prompt.damage} incoming physical damage by 1d
            {prompt.reductionDie} + {reactor.proficiencyBonus}.
          </>
        ) : (
          <>
            Attack {opponent.name} with {reactor.attackLabel} before they leave your reach.
            <span className="mt-2 block font-semibold">
              {Math.round(prompt.hit)}% hit · {Math.round(prompt.critical)}% critical · {prompt.min}
              –{prompt.max} damage
            </span>
          </>
        )}
      </p>
      <p className="my-3 text-xs text-muted-foreground">
        Pass to keep your reaction. It refreshes at the start of your turn.
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => answer(false)}>
          Pass
        </Button>
        <Button onClick={() => answer(true)}>Use {reactionFeats[id]}</Button>
      </div>
    </dialog>
  );
}

function start() {
  const seed = new URLSearchParams(window.location.search).get("seed");
  const mode = testOptions(window.location.search);
  return new CombatManager(
    seed !== null || mode ? seededRandom(Number(seed ?? mode?.seed)) : Math.random,
    undefined,
    1,
    [],
    true,
  );
}

// Keep the previous HUD visible while Babylon plays a resolved command.
function snapshot(game: CombatManager) {
  const moves = game.reachable(1);
  return {
    active: { ...game.active },
    threats: game.units.map((u) => game.threatPenalty(u)),
    party: game.units.filter((u) => u.player).map((u) => ({ ...u })),
    order: game.turns.order.map((unit) => ({ ...unit })),
    round: game.turns.round,
    result: game.result,
    canAdvance: game.canAdvance,
    preparing: game.preparing,
    recovery: game.recovery,
    rewards: game.didLevelUp
      ? game.units
          .filter((u) => u.player)
          .map(({ name, level, hpPerLevel, gain, proficiencyGain }) => ({
            name,
            level,
            hpPerLevel,
            gain,
            proficiencyGain,
          }))
      : [],
    log: game.messages
      .slice()
      .reverse()
      .map((text, index) => ({ text, id: game.messages.length - index })),
    moves,
    slots: buildHotbar(game),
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
  const [targeting, setTargeting] = useState(false);
  const [selection, select] = useState<Mode | "pan">(null);
  const panOnly = selection === "pan";
  const mode = panOnly ? null : selection;
  const [keyboardCursor, setKeyboardCursor] = useState(false);
  const [center, setCenter] = useState<HexTile>();
  const [hover, setHover] = useState<HexTile>();
  const [element, setElement] = useState<Element>();
  const [extras, setExtras] = useState<HexTile[]>([]);
  const [menu, setMenu] = useState<{
    tile: HexTile;
    index: number;
    utility?: "secondWind" | "potion" | "cover" | "raiseShield";
  }>();
  const menuRef = useRef<HTMLFieldSetElement>(null);
  const menuKey = menu?.utility ?? menu?.tile.id;
  useEffect(() => {
    if (menuKey !== undefined)
      menuRef.current
        ?.querySelector<HTMLElement>("select, button[data-preview]")
        ?.focus({ preventScroll: true });
  }, [menuKey]);
  const [decision, setDecision] = useState<Decision>();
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
  const { active, order, round, log, result, moves, slots } = view;
  const selected = slots.find((s) => s.id === mode);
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
  const cameraEnabled = status === "ready" && !view.preparing && !result;
  const camera = useBoardCamera(cameraEnabled, () => setHover(undefined));
  const [viewport, setViewport] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const board = canvas.current;
    if (!board) return;
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (width && height) setViewport({ width, height });
      },
    );
    observer.observe(board);
    return () => observer.disconnect();
  }, []);
  const layout = boardLayout(game.grid, camera.view, viewport);
  useLayoutEffect(() => {
    if (status === "ready") scene.current?.setView(layout);
  }, [layout, status]);
  function explore(tile?: HexTile) {
    if (tile) camera.reveal(layout.project(tile));
    setHover(tile);
  }
  const canAct = !view.preparing && status === "ready" && !busy && !result && active.player;
  const missilePlan = allocation ? game.missilePlan(allocation) : null;
  const weaponUnit = view.party.find((u) => u.id === weaponId);
  const hasAlternate =
    active.player && active.classId && game.config.classes[active.classId].equipment.secondary;
  function openWeapons() {
    if (allocation) return;
    if (((!canAct || !hasAlternate) && !view.preparing) || busy || partyOpen || locked.current)
      return;
    setWeaponId(view.preparing ? view.party[0].id : active.id);
  }
  const aiming = targeting && !!selected?.targets;
  const coneMode = aiming && mode === "burningHands";
  // Keep default board interactions basic. Explicit targeting never falls back
  // to movement or a different ability, even on a chosen landing hex.
  function boardActions(tile: HexTile): TileAction[] {
    if (coneMode) {
      const action = center && game.conePlan(center, tile);
      return action ? [action] : [];
    }
    if (aiming && mode === "huntPrey") {
      const plan = game.huntPlan(tile);
      return plan ? [plan] : [];
    }
    if (aiming && mode === "blinkStep") {
      const spell = game.config.spells.blinkStep;
      return selected?.targets?.has(tile)
        ? [
            {
              type: "blinkStep",
              ability: "blinkStep",
              label: spell.name,
              cost: spell.ap,
              mp: spell.mp,
              path: [],
              commands: [{ type: "blinkStep", tile }],
            },
          ]
        : [];
    }
    return game
      .tileActions(tile)
      .filter((action) =>
        aiming ? action.ability === mode : !action.ability || action.ability === "attack",
      );
  }
  const choices = !menu
    ? []
    : menu.utility
      ? game.tileActions(menu.tile).filter((action) => action.type === menu.utility)
      : boardActions(menu.tile);
  const preview = menu && choices[menu.index];
  const { missile } = game.config.spells;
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
    (canAct && !coneMode && !menu && !healingMode
      ? order.find((u) => !u.player && u.tile === hover)
      : undefined);
  // Use the same legal approach as the tile menu, including its firing position.
  const cursor = canAct && !menu ? hover : undefined;
  const approach =
    cursor && !allocation && (aiming || foe)
      ? boardActions(cursor).find((action) => action.ability || action.type === "huntPrey")
      : undefined;
  const route =
    cursor && !allocation && !aiming && !cursor.blocked && cursor.occupant === null
      ? game.travelPath(cursor)
      : undefined;
  const routeCost = route?.length && active.speed > 0 ? game.movementAP(route) : undefined;
  const canMove = routeCost !== undefined && routeCost <= active.ap;
  const castingHex =
    center ?? (coneMode && cursor && selected?.targets?.has(cursor) ? cursor : undefined);
  const direction = center && (menu?.tile ?? cursor);
  const origin =
    castingHex ?? allocation?.from ?? (preview ?? approach)?.path.at(-1) ?? active.tile;
  const flames =
    direction && direction !== origin ? game.burningHands(direction, origin) : undefined;
  const fire = game.config.spells.burningHands;
  const allies = flames?.victims.filter((u) => u.player) ?? [];
  const candidates =
    preview?.ability === "bless"
      ? game.targets("bless", origin).filter((u) => u !== preview.target)
      : [];
  const aim =
    foe && mode !== "huntPrey"
      ? game.preview(
          foe,
          allocation
            ? "missile"
            : (preview?.ability ?? (mode && mode !== "move" ? mode : "attack")),
          origin,
          element,
        )
      : undefined;
  const stats = aim?.stats;
  const focus = direction ?? preview?.source ?? approach?.target?.tile ?? foe?.tile;
  const lineStart = layout.project(origin);
  const lineEnd = focus && layout.project(focus);
  const anchor = menu && layout.project(menu.tile);
  const pendingCost =
    weaponUnit && canAct
      ? game.config.switchCost
      : (missilePlan?.cost ??
        preview?.cost ??
        (castingHex && selected?.targets?.get(castingHex)) ??
        (canMove ? routeCost : undefined));
  const spending = (i: number) => i < active.ap && i >= active.ap - (pendingCost ?? 0);
  const path =
    missilePlan?.path ??
    preview?.path ??
    approach?.path ??
    (castingHex ? game.travelPath(castingHex) : null) ??
    (canMove ? route : null) ??
    [];
  function missileTarget(tile?: HexTile) {
    return missilePlan?.eligible.find((target) => target.tile === tile);
  }
  function cursorHint(tile: HexTile) {
    const unit = order.find((u) => u.tile === tile);
    if (allocation) {
      if (allocation.targets.length >= missile.projectiles) return "Confirm or undo a missile";
      if (missileTarget(tile)) return "Assign one missile";
      if (!unit || unit.player) return "Choose a marked enemy";
      return aim?.cover === "full" ? "Full cover" : "Outside missile range";
    }
    if (coneMode) {
      if (!center) {
        const cost = selected?.targets?.get(tile);
        if (!cost)
          return tile.blocked
            ? "Blocked"
            : unit && tile !== active.tile
              ? "Occupied · Choose a casting hex"
              : "No enemy in cone range or too far to move";
        return `${path.length ? `Move ${path.length}` : "Cast here"} · ${cost} AP · ${fire.mp} MP · Then aim`;
      }
      if (tile === center) return "Choose a direction from this hex";
      if (!approach) return "Aim the cone to include an enemy";
      return `${flames?.victims.length} affected${allies.length ? " · Friendly fire!" : ""} · ${approach.cost} AP · ${fire.mp} MP`;
    }
    if (approach)
      return [
        approach.path.length && `Move ${approach.path.length}`,
        !aiming && active.attackName,
        approach.target?.name,
        `${approach.cost} AP`,
        approach.mp && `${approach.mp} MP`,
      ]
        .filter(Boolean)
        .join(" · ");
    if (aiming && mode === "blinkStep")
      return tile.occupant !== null ? "Occupied" : "Choose a visible open hex within range";
    if (aiming && mode === "huntPrey") return "Choose a visible enemy within range";
    if (aiming && isSupport(mode))
      return unit?.player && unit !== active
        ? "Effect unavailable or out of reach"
        : "Choose an eligible ally";
    if (aiming && selected) {
      if (!unit || unit.player !== !!healingMode)
        return healingMode ? "Choose an injured ally" : "Choose a marked enemy";
      if (healingMode && unit.hp === unit.maxHP) return "Already at full HP";
      if (aim?.cover === "full") return "Full cover · Line blocked";
      return `Out of reach · ${distance(active.tile, tile)} hexes · Range ${selected.range}`;
    }
    if (unit && !unit.player)
      return aim?.cover === "full" ? "Full cover · No attack route" : "Basic attack out of reach";
    if (tile.blocked)
      return shelters.includes(tile)
        ? "Take Cover available"
        : tile.terrain
          ? `Blocked · ${tile.terrain.cover} cover`
          : "Blocked";
    if (unit) return unit.player && unit !== active && !selected?.targets ? "Occupied" : undefined;
    if (!route) return "No open route";
    if (routeCost === undefined) return "Cannot move";
    if (!canMove) return `${route.length} hexes · Needs ${routeCost} AP · ${active.ap} left`;
    return `${route.length} ${route.length === 1 ? "hex" : "hexes"} · ${routeCost} AP`;
  }
  const localHint = cursor && cursorHint(cursor);
  const statuses = new Map(order.map((u) => [u.id, statusDetails(u, game.config, game.units)]));
  const hoveredUnit = cursor && order.find((u) => u.tile === cursor);
  const details = hoveredUnit && statuses.get(hoveredUnit.id);
  const point = cursor && layout.project(cursor);
  const cancel = useCallback(() => {
    setMenu(undefined);
    setElement(undefined);
    setExtras([]);
    setAllocation(undefined);
    setCenter(undefined);
    setTargeting(false);
    select(null);
    setHover(undefined);
  }, []);
  function deselect() {
    cancel();
    if (mode === "move" || panOnly) {
      select("pan");
      canvas.current?.focus({ preventScroll: true });
    }
  }
  useEffect(() => {
    if (
      allocation &&
      (!missilePlan ||
        (allocation.targets.length === missile.projectiles && !missilePlan.commands.length))
    )
      cancel();
  }, [allocation, missilePlan, missile.projectiles, cancel]);
  const resolve = useCallback(
    async (...commands: Command[]) => {
      const renderer = scene.current;
      if (!renderer || locked.current) return;
      const match = current.current;
      locked.current = true;
      setBusy(true);
      cancel();
      const sequence = runCombat(match, commands);
      try {
        let step = sequence.next();
        while (!step.done) {
          const action = step.value;
          let use = false;
          if (action.type === "committed") {
            setView(snapshot(match));
          } else if (action.type === "reaction") {
            setView(snapshot(match));
            use = await new Promise<boolean>((answer) => setDecision({ prompt: action, answer }));
            setDecision(undefined);
          } else {
            if (action.type === "move") setMoving(action.actor);
            await renderer.play(action, (attack) => {
              const impact = { ...attack, id: ++impactId.current };
              setImpacts((previous) => [
                ...previous.filter((item) => item.target !== attack.target),
                impact,
              ]);
            });
            setMoving(undefined);
          }
          if (scene.current !== renderer) return;
          step = sequence.next(use);
        }
      } finally {
        sequence.return();
        if (scene.current === renderer) {
          locked.current = false;
          setBusy(false);
          // The focused tile action disappears on commit. Keep board shortcuts available.
          if (document.activeElement === document.body)
            canvas.current?.focus({ preventScroll: true });
          if (!match.result) select(match.targets().length ? "attack" : "move");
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
      if (!initial.preparing) await resolve();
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
      selected: result || busy ? undefined : (center ?? active.tile),
      moves: canAct && !panOnly ? moves : new Map(),
      dimMoves: !!(aiming || allocation || preview?.target),
      healing:
        (coneMode && !center) ||
        isSupport(mode) ||
        mode === "blinkStep" ||
        (preview ? isHealing(preview.ability) : isHealing(mode)),
      targets:
        preview?.ability === "blinkStep" && menu
          ? [menu.tile]
          : preview?.ability === "bless" && preview.target
            ? [preview.target.tile, ...extras]
            : flames
              ? flames.tiles
              : center
                ? game.targets("burningHands", center).map((u) => u.tile)
                : allocation
                  ? (missilePlan?.eligible.map((u) => u.tile) ?? [])
                  : preview?.target
                    ? [preview.target.tile]
                    : canAct && selected?.targets
                      ? [...selected.targets.keys()]
                      : [],
      hover: menu?.tile ?? (canAct ? hover : undefined),
      path,
    });
  });
  function resetBattle(advance: boolean) {
    if (locked.current || !scene.current) return;
    const match = current.current;
    const fresh = advance
      ? match.canAdvance
        ? match.nextWave()
        : match.beginBattle()
          ? match
          : null
      : start();
    if (!fresh) return;
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
    camera.reset();
    setImpacts([]);
    current.current = fresh;
    scene.current.reset(fresh);
    setView(snapshot(fresh));
    cancel();
    if (!fresh.preparing) void resolve();
  }
  function beginMissiles(from = game.active.tile, first?: typeof active) {
    cancel();
    setAllocation(game.missileCast(first ? [first] : [], from));
  }
  function confirmCone(center: HexTile, direction: HexTile) {
    const plan = game.conePlan(center, direction);
    if (canAct && plan) void resolve(...plan.commands);
    else cancel();
  }
  function confirmMissiles() {
    if (!allocation || !canAct) return;
    const plan = game.missilePlan(allocation);
    if (plan?.commands.length) void resolve(...plan.commands);
    else cancel();
  }
  function confirm(tile?: HexTile, quickMove = false) {
    if (!canAct || panOnly || locked.current) return;
    setHover(tile);
    if (allocation) {
      const unit = missileTarget(tile);
      if (unit && tile && allocation.targets.length < missile.projectiles)
        setAllocation({ ...allocation, targets: [...allocation.targets, { unit, tile }] });
      return;
    }
    if (coneMode && !center) {
      if (tile && selected?.targets?.has(tile)) {
        setCenter(tile);
        setHover(tile);
        canvas.current?.focus({ preventScroll: true });
      }
      return;
    }
    setElement(undefined);
    setExtras([]);
    const actions = tile ? boardActions(tile) : [];
    const move = actions.find((action) => action.type === "move");
    if (quickMove && !menu && !aiming && move?.cost === 1) {
      void resolve(...move.commands);
      return;
    }
    setMenu(tile && actions.length ? { tile, index: 0 } : undefined);
  }
  function activate(slot: ActionSlot, keyboard: boolean) {
    if (!canAct || slot.reason || allocation || locked.current) return;
    const { id } = slot;
    if (id === "move" && mode === "move") {
      deselect();
      return;
    }
    if (id === "switch") {
      setMenu(undefined);
      openWeapons();
      return;
    }
    if (id === "secondWind" || id === "potion" || id === "raiseShield" || id === "cover") {
      cancel();
      const tile = id === "cover" && shelters.length === 1 ? shelters[0] : active.tile;
      const index = game.tileActions(tile).findIndex((action) => action.type === id);
      if (index >= 0) setMenu({ tile, index: 0, utility: id });
      return;
    }
    if (id === "missile" && game.targets("missile").length) {
      beginMissiles();
      return;
    }
    cancel();
    if (targeting && mode === id) return;
    setTargeting(true);
    select(id);
    setKeyboardCursor(keyboard);
    if (keyboard) {
      explore(
        id === "burningHands" && slot.targets?.has(active.tile)
          ? active.tile
          : id === "move"
            ? (moves.keys().next().value ?? game.reachable().keys().next().value)
            : slot.targets?.keys().next().value,
      );
      canvas.current?.focus({ preventScroll: true });
    }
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
  const preyPenalty = attackPenalty(active, game.config, active.preyId);
  const { sides, bonus } = game.config.equipment.healingPotion;
  const potionDice = `2d${sides}+${bonus}`;
  const potionHint = !active.potionCharges
    ? "Empty · Refills on long rest"
    : active.hp === active.maxHP
      ? "Drink Potion · Already at full HP"
      : `Drink Potion · ${potionDice} HP (up to ${game.potionHealingLimit}) · ${game.config.potionCost} AP`;
  const raiseShieldHint = `Raise Shield · +${game.config.raiseShieldBonus} AC until next turn · ${game.config.raiseShieldCost} AP`;
  const feat = preview && isFeat(preview.ability) ? game.config.feats[preview.ability] : undefined;
  function guidance() {
    if (result) return result;
    if (busy) return `${active.name} is acting…`;
    if (panOnly)
      return camera.view.zoom > 1
        ? "Drag to pan · Select an action to resume"
        : "Zoom in to pan · Select an action to resume";
    if (preview) {
      if (flames)
        return `${preview.label} · ${preview.cost} AP · ${preview.mp} MP · ${flames.victims.length} affected${allies.length ? " · Friendly fire!" : ""}`;
      if (preview.ability === "missile")
        return `${missile.name} · ${preview.cost} AP · ${missile.mp} MP · ${active.mp - missile.mp} MP left`;
      if (preview.source)
        return `Take Cover · +${game.config.coverBonus.heavy} AC across this crate`;
      if (feat?.accuracyBonus)
        return `${preview.label} · +${feat.accuracyBonus} to hit · ${preview.cost} AP`;
      if (feat?.extraWeaponDice)
        return `${preview.label} · ${active.weaponDice + feat.extraWeaponDice}d${active.weaponDie} + ${active.damageBonus} · ${preview.cost} AP`;
      if (preview.type === "secondWind")
        return `${preview.label} (up to ${game.secondWindLimit}) · ${preview.cost} AP`;
      if (preview.type === "potion") return potionHint;
      if (preview.type === "raiseShield") return raiseShieldHint;
      return `Confirm ${preview.label ?? preview.type} · ${preview.cost} AP${preview.mp ? ` · ${preview.mp} MP` : ""}`;
    }
    if (coneMode)
      return center
        ? "Burning Hands · Choose direction · Click any hex to preview"
        : "Burning Hands · Choose a highlighted casting hex, then aim";
    if (cursor && localHint && !aiming && route?.length && canMove) {
      const shortcut = keyboardCursor ? "Enter" : "click";
      if (routeCost > 1)
        return `Move ${route.length} hexes · ${routeCost} AP · ${keyboardCursor ? "Enter" : "Click"} to preview`;
      return `Move ${route.length} / ${active.speed} hexes · ${routeCost} AP · Shift+${shortcut} to move`;
    }
    if (localHint && aiming && selected) return `${selected.name} · ${localHint}`;
    if (localHint) return localHint;
    if (selected?.targets) {
      const unit = order.find((u) => u.tile === hover);
      const cost = unit && selected.targets.get(unit.tile);
      const prefix = `${selected.name} · Range ${selected.range}`;
      if (unit && cost)
        return `${prefix} · ${cost > selected.ap ? "Move to " : ""}${unit.name} · ${cost} AP`;
      if (targeting && unit)
        return `${prefix} · ${aim?.cover === "full" ? "Full cover" : "Invalid target or out of reach"}`;
      if (mode === "blinkStep") return `${prefix} · Choose a visible open hex`;
      if (isSupport(mode)) return `${prefix} · Choose an ally`;
      if (healingMode) return `${prefix} · Choose an injured ally or yourself`;
      if (targeting && [...selected.targets.values()].every((cost) => cost > selected.ap))
        return `${prefix} · Choose a target to move into range`;
      if (targeting || !aim) return `${prefix} · Choose a red target`;
    }
    if (aim)
      return aim.cover === "full"
        ? "Full cover · Firing line blocked"
        : `${foe?.name} · ${aim.cover} cover · AC ${stats?.ac}`;
    if (hover?.terrain)
      return `${hover.terrain.cover === "none" ? "No" : hover.terrain.cover} cover${shelters.includes(hover) ? " · Click to Take Cover" : ""}`;
    if (mode === "move")
      return path.length
        ? `Move ${path.length} / ${active.speed} hexes · ${game.movementAP(path)} AP`
        : `Blue hexes cost 1 AP · ${active.speed} hexes per AP · ${active.ap} AP left`;
    return "Choose an action or select a tile";
  }
  const partyPanel = {
    effects: statuses.get(inspected.id) ?? [],
    party: view.party,
    selected: inspected,
    threat: view.threats[inspected.id],
    actingId: result || view.preparing ? undefined : active.id,
    portrait,
    config: game.config,
    select: inspect,
    prepare: view.preparing
      ? (id: Parameters<typeof game.prepareSpell>[1], checked: boolean) => {
          if (game.prepareSpell(inspected.id, id, checked)) setView(snapshot(game));
        }
      : undefined,
    weapons:
      !busy &&
      !allocation &&
      (view.preparing ||
        (canAct && inspected.id === active.id && active.ap >= game.config.switchCost))
        ? () => setWeaponId(inspected.id)
        : undefined,
  };
  return (
    <dialog
      {...dialogProps}
      onKeyDown={(event) => {
        if (decision) return;
        if (
          !event.repeat &&
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.nativeEvent.isComposing &&
          !event.defaultPrevented &&
          !partyOpen &&
          !weaponUnit &&
          event.target instanceof HTMLElement &&
          !event.target.closest("input, textarea, select, [contenteditable], [role=textbox]")
        ) {
          if (event.key === "Backspace" && (menu || allocation || mode)) {
            event.preventDefault();
            if (menu) cancel();
            else deselect();
            canvas.current?.focus({ preventScroll: true });
            return;
          }
          if (allocation) return;
          if (event.key.toLowerCase() === "x") {
            event.preventDefault();
            openWeapons();
            return;
          }
          const slot = slots[Number(event.key) - 1];
          if (canAct && slot && /^[1-9]$/.test(event.key)) {
            event.preventDefault();
            if (slot.reason)
              event.currentTarget
                .querySelector<HTMLButtonElement>(`[data-slot-id="${slot.id}"]`)
                ?.focus();
            else activate(slot, true);
            return;
          }
        }
        if (event.key === "Escape" && allocation) {
          event.preventDefault();
          cancel();
          canvas.current?.focus({ preventScroll: true });
        } else if (event.key === "Escape" && menu) {
          event.preventDefault();
          setMenu(undefined);
          canvas.current?.focus({ preventScroll: true });
        } else if (event.key === "Escape" && center) {
          event.preventDefault();
          setCenter(undefined);
          setHover(undefined);
        } else if (event.key === "Escape" && dialogProps["data-fullscreen"]) {
          dialogProps.onCancel(event);
        }
      }}
      onCancel={(event) => {
        if (dialogProps["data-fullscreen"]) dialogProps.onCancel(event);
        else if (allocation || mode || busy) {
          event.preventDefault();
          deselect();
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
              {result ??
                (view.preparing ? "First turn" : active.player ? "Your turn" : "Enemy turn")}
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
      {decision && <ReactionDialog {...decision} />}
      {weaponUnit && (
        <WeaponSets
          game={game}
          unit={weaponUnit}
          party={view.party}
          select={setWeaponId}
          close={() => setWeaponId(undefined)}
          commit={(set) => {
            if (locked.current) return;
            if (view.preparing) {
              if (game.prepareSet(weaponUnit.id, set)) setView(snapshot(game));
            } else if (canAct && active.id === weaponUnit.id) {
              setWeaponId(undefined);
              setPartyOpen(false);
              void resolve({ type: "switch", set });
            }
          }}
        />
      )}
      {partyOpen && <CharacterSheet {...partyPanel} close={() => setPartyOpen(false)} />}
      <div className="hex-layout" data-preparing={view.preparing || undefined}>
        <section className="hex-play relative">
          {view.preparing && (
            <Intermission
              game={game}
              ready={status === "ready" && !busy}
              refresh={() => setView(snapshot(game))}
              panel={partyPanel}
              advance={() => resetBattle(true)}
            />
          )}
          <div inert={view.preparing} className="hex-field relative bg-background">
            <div
              {...camera.handlers}
              className="hex-map relative touch-none select-none"
              data-zoom={camera.view.zoom}
              data-dragging={camera.dragging || undefined}
            >
              <canvas
                ref={canvas}
                aria-label="Combat grid"
                aria-description="Toggle Move off for camera-only controls. Scroll or pinch to zoom, drag to pan. Use + and - to zoom, Shift and arrows to pan, 0 to fit. Use arrows to explore. Enter previews actions. Confirm Move once for the whole path. Shift+Enter moves directly to a blue one-AP tile outside ability targeting. Backspace cancels."
                data-testid="hex-board"
                tabIndex={0}
                data-pan-only={panOnly || undefined}
                className="absolute inset-0 size-full touch-none select-none outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-primary [image-rendering:auto]!"
                onPointerMove={(e) => {
                  setKeyboardCursor(false);
                  if (canAct && !panOnly) setHover(pick(e));
                }}
                onPointerLeave={() => setHover(undefined)}
                onClick={(e) => confirm(pick(e), e.shiftKey && e.detail === 1)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  deselect();
                }}
                onKeyDown={(e) => {
                  if (camera.key(e) || !canAct || panOnly) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!e.repeat) confirm(hover ?? active.tile, e.shiftKey);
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
                  setKeyboardCursor(true);
                  const tile = hover ?? active.tile;
                  explore(game.grid.at(tile.q + dq, tile.r + dr) ?? tile);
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
                  const hunter = game.units.find((unit) => unit.preyId === u.id);
                  const effects = statuses.get(u.id) ?? [];
                  const eligible = !!missileTarget(u.tile);
                  const assigned =
                    allocation?.targets.filter((t) => t.unit.id === u.id).length ?? 0;
                  const targetCost = targeting && !center && selected?.targets?.get(u.tile);
                  const pos = layout.project(u.tile);
                  return (
                    <button
                      type="button"
                      key={u.id}
                      data-testid={`hex-unit-${u.id}`}
                      disabled={panOnly || busy || !!result || (!!allocation && !eligible)}
                      aria-label={`${u.name}, ${hunter ? `hunted by ${hunter.name}, ` : ""}${eligible ? `${assigned} missiles assigned, ` : ""}${u.hp} HP, ${u.ap} of ${u.maxAP} AP${u.raisedShieldBonus ? ", shield raised" : ""}${protection(u) ? ", taking cover" : ""}`}
                      aria-description={
                        [
                          targetCost ? `Valid ${selected?.name} target · ${targetCost} AP` : "",
                          ...effects.map((e) => e.text),
                        ]
                          .filter(Boolean)
                          .join(". ") || undefined
                      }
                      onFocus={(e) =>
                        e.currentTarget.matches(":focus-visible")
                          ? explore(u.tile)
                          : setHover(u.tile)
                      }
                      onBlur={() => setHover(undefined)}
                      onPointerEnter={() => setHover(u.tile)}
                      onPointerLeave={() => setHover(undefined)}
                      onClick={() => confirm(u.tile)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        deselect();
                      }}
                      className="absolute min-w-[min(6.5cqw,1.5rem)] -translate-x-1/2 rounded bg-background/95 px-[clamp(1px,3cqw_-_8px,4px)] text-[clamp(9px,1.45cqw,13px)] leading-tight font-bold shadow disabled:pointer-events-none"
                      style={{ left: `${pos.left * 100}%`, top: `${pos.top * 100 + 2}%` }}
                    >
                      {hunter && (
                        <span className="text-amber-600 dark:text-amber-300">◎ Prey </span>
                      )}
                      {targetCost && (
                        <span
                          aria-hidden="true"
                          data-testid={`hex-target-${u.id}`}
                          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap rounded border bg-primary px-1 text-[10px] text-primary-foreground"
                        >
                          ◎ {targetCost} AP
                        </span>
                      )}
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
                      {u.raisedShieldBonus > 0 && (
                        <Shield
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2 -right-1 size-3 fill-background text-primary"
                        />
                      )}
                      {effects.length > 0 && (
                        <span
                          aria-hidden="true"
                          data-testid={`hex-status-${u.id}`}
                          className="pointer-events-none absolute left-1/2 top-full flex -translate-x-1/2 rounded bg-background/95 text-[10px] font-bold shadow"
                        >
                          {effects.map((e) => (
                            <span
                              key={e.id}
                              className={e.helpful ? "text-emerald-500" : "text-destructive"}
                            >
                              {e.helpful ? "▲" : "▼"}
                            </span>
                          ))}
                        </span>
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
              {center && (
                <span
                  aria-hidden="true"
                  data-testid="hex-cone-center"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-background/90 px-1 font-bold text-primary ring-2 ring-primary"
                  style={{ left: `${lineStart.left * 100}%`, top: `${lineStart.top * 100}%` }}
                >
                  ◎
                </span>
              )}
              {point && details && details.length > 0 && (
                <div
                  data-testid="hex-status-details"
                  className={`pointer-events-none absolute left-1/2 z-10 w-max max-w-[95%] -translate-x-1/2 rounded-md border bg-background/95 px-2 py-1 text-xs shadow ${point.top < 0.5 ? "bottom-1" : "top-1"}`}
                >
                  <strong>{hoveredUnit?.name}</strong>
                  {details.map((e) => (
                    <div key={e.id}>{e.text}</div>
                  ))}
                </div>
              )}
              {point && localHint && (
                <div
                  data-testid="hex-cursor"
                  role={allocation ? "status" : undefined}
                  className="pointer-events-none absolute z-10 w-max max-w-[min(14rem,95%)] -translate-x-1/2 -translate-y-1/2 rounded-md border border-foreground/30 bg-background/95 px-2 py-1 text-center text-xs font-semibold shadow-lg"
                  style={{
                    left: `clamp(min(50%,7rem), ${point.left * 100}%, max(50%,100% - 7rem))`,
                    top: `clamp(1.5rem, ${point.top * 100}% + ${point.top < 0.32 ? 3.5 : -2.5}rem, 100% - 1.5rem)`,
                  }}
                >
                  {cursor &&
                    (cursor.stairs || cursor.elevation > 0 || active.tile.elevation > 0) && (
                      <div>
                        {cursor.stairs
                          ? `Stairs · Levels ${cursor.elevation}–${cursor.elevation + 1}`
                          : `Elevation ${cursor.elevation}`}
                      </div>
                    )}
                  {localHint}
                </div>
              )}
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
                  {preview.ability === "chromaticOrb" && (
                    <select
                      className="shrink-0 rounded border bg-background p-1 text-sm"
                      aria-label="Orb element"
                      value={element ?? ""}
                      onChange={(e) => setElement(elements.find((x) => x === e.target.value))}
                    >
                      <option disabled value="">
                        Choose element
                      </option>
                      {elements.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  )}
                  {preview.ability === "bless" && (
                    <div className="shrink-0 px-1 text-xs">
                      Also bless
                      {candidates.map((u) => (
                        <label className="flex items-center gap-1 py-1" key={u.id}>
                          <input
                            type="checkbox"
                            checked={extras.includes(u.tile)}
                            disabled={
                              !extras.includes(u.tile) &&
                              extras.length >= game.config.spells.bless.limit - 1
                            }
                            onChange={(e) =>
                              setExtras(
                                e.target.checked
                                  ? [...extras, u.tile]
                                  : extras.filter((tile) => tile !== u.tile),
                              )
                            }
                          />
                          {u.name}
                        </label>
                      ))}
                    </div>
                  )}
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
                          disabled={choice.ability === "chromaticOrb" && !element}
                          onClick={() =>
                            choice.ability === "burningHands" && center
                              ? confirmCone(center, menu.tile)
                              : choice.ability === "missile"
                                ? beginMissiles(choice.path.at(-1), choice.target)
                                : void resolve(
                                    ...choice.commands.map((c) =>
                                      c.type === "chromaticOrb"
                                        ? { ...c, element }
                                        : c.type === "bless"
                                          ? { ...c, extra: extras }
                                          : c,
                                    ),
                                  )
                          }
                        >
                          {choice.source
                            ? `Take Cover · Crate ${choice.source.id}`
                            : choice.type === "move"
                              ? "Move"
                              : choice.type === "potion"
                                ? `Drink Potion · ${potionDice} HP`
                                : choice.type === "raiseShield"
                                  ? `Raise Shield · +${game.config.raiseShieldBonus} AC`
                                  : `${choice.label}${choice.target ? ` · ${choice.target.name}` : ""}`}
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
                  ) : isSupport(preview.ability) ||
                    preview.ability === "sacredFlame" ||
                    preview.ability === "blinkStep" ? (
                    <div className="text-xs">
                      {spellDetail(preview.ability, game.config.spells, active)}
                    </div>
                  ) : flames ? (
                    <div
                      data-testid="hex-cone-preview"
                      role="status"
                      className="max-h-24 shrink-0 overflow-auto rounded-md bg-muted px-2 py-1 text-xs"
                    >
                      <strong>
                        {fire.dice}d{fire.die} {fire.damage} · {attributeNames[fire.saveAttribute]}{" "}
                        save DC {active.spellSaveDC}
                      </strong>
                      {allies.length > 0 && (
                        <div className="font-bold text-destructive">
                          Friendly fire · {allies.map((u) => u.name).join(", ")}
                        </div>
                      )}
                      <div>
                        Targets ·{" "}
                        {flames.victims
                          .filter((u) => !u.player)
                          .map((u) => u.name)
                          .join(", ")}
                      </div>
                      <div>
                        Critical save avoids damage · Save halves · Critical failure doubles
                      </div>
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
                          {foe.name} · {foe.hp} HP · AC {armorClass(foe)}
                          {foe.raisedShieldBonus > 0 && ` +${foe.raisedShieldBonus} shield`}
                        </strong>
                        <div>
                          {aim.cover === "none" ? "No" : aim.cover} cover{" "}
                          {aim.ignored ? "ignored (+0)" : `+${aim.bonus}`} · AC {stats.ac}
                        </div>
                        <div>
                          {aim.secondShot && "Shot 1 · "}Atk {stats.attackBonus} + {stats.aimBonus}{" "}
                          − {stats.penalty}
                          {stats.adjacentPenalty
                            ? ` − ${stats.adjacentPenalty} (adjacent hostile)`
                            : ""}{" "}
                          = {stats.modifier >= 0 ? "+" : ""}
                          {stats.modifier}
                        </div>
                        <div>
                          {active.effects.bless && "+1d4 Bless · "}Hit {stats.hit}% · Crit{" "}
                          {stats.critical}%
                        </div>
                        {aim.secondShot && (
                          <div>
                            Shot 2 · Atk {signed(aim.secondShot.modifier)} · MAP −
                            {aim.secondShot.penalty} · Hit {aim.secondShot.hit}% · Crit{" "}
                            {aim.secondShot.critical}%
                          </div>
                        )}
                        <div>
                          {aim.secondShot && "Per shot · "}
                          {preview.ability === "chromaticOrb" && element && `${element} · `}Damage{" "}
                          {stats.min}–{stats.max} · Crit {2 * stats.min}–{2 * stats.max}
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
                        {impact.type === "attack" && impact.cone
                          ? "FIRE"
                          : critical
                            ? "CRIT!"
                            : "HIT"}{" "}
                        <strong className="text-[1.4em]">−{damage}</strong>
                      </>
                    ) : impact.type === "attack" && impact.spellId === "sacredFlame" ? (
                      "SAVED"
                    ) : impact.type === "attack" && impact.absorbed ? (
                      "0 DMG"
                    ) : impact.type === "attack" && impact.cone ? (
                      "0 FIRE"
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
                        {view.recovery.members.map(
                          ({ name, hp, mp, channel, potion, secondWind }) => (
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
                              {secondWind.gain > 0 && <div>Second Wind +{secondWind.gain}</div>}
                              {potion.gain > 0 && <div>Healing Potion +{potion.gain}</div>}
                              {channel.gain > 0 && (
                                <span>
                                  Channel Divinity {channel.before} → {channel.after}/{channel.max}
                                </span>
                              )}
                            </li>
                          ),
                        )}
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
                            {hero.proficiencyGain && (
                              <span className="block">
                                Proficiency +{hero.proficiencyGain.before} → +
                                {hero.proficiencyGain.after}
                              </span>
                            )}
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
            {cameraEnabled && (
              <fieldset
                aria-label="Battlefield view"
                className="hex-camera flex min-w-0 flex-col items-center rounded-lg border bg-card py-0.5 shadow-sm"
              >
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                  disabled={camera.view.zoom >= maxZoom}
                  onClick={() => camera.zoom(1.25)}
                >
                  <Plus />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Fit battlefield"
                  title="Fit battlefield (0)"
                  className="h-11 w-9 flex-col gap-0 px-0 text-[10px] tabular-nums"
                  onClick={camera.reset}
                >
                  <Scan />
                  <span>{Math.round(camera.view.zoom * 100)}%</span>
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Zoom out"
                  title="Zoom out (−)"
                  disabled={camera.view.zoom <= 1}
                  onClick={() => camera.zoom(0.8)}
                >
                  <Minus />
                </Button>
              </fieldset>
            )}
          </div>
          <div hidden={!!result || view.preparing} className="hex-actions">
            {allocation ? (
              <MissileControls
                cast={allocation}
                plan={missilePlan}
                spell={missile}
                chooseTarget={() => {
                  cancel();
                  setTargeting(true);
                  select("missile");
                  canvas.current?.focus({ preventScroll: true });
                }}
                assign={confirm}
                undo={() =>
                  setAllocation({ ...allocation, targets: allocation.targets.slice(0, -1) })
                }
                cancel={cancel}
                confirm={confirmMissiles}
              />
            ) : (
              <HexHotbar
                key={active.instanceKey}
                actor={active}
                slots={slots}
                selected={
                  preview?.ability ??
                  (preview?.type === "secondWind" ||
                  preview?.type === "raiseShield" ||
                  preview?.type === "cover" ||
                  preview?.type === "potion"
                    ? preview.type
                    : mode)
                }
                hint={
                  status === "error"
                    ? "Scene unavailable"
                    : status === "ready"
                      ? guidance()
                      : "Loading…"
                }
                enabled={canAct}
                activate={activate}
                cancel={deselect}
                end={() => void resolve({ type: "end" })}
              />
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
                {active.raisedShieldBonus > 0 && ` (+${active.raisedShieldBonus})`}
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
            {preyPenalty !== penalty && ` · Flurry −${preyPenalty} vs prey`}
          </div>
          {order.map((u) =>
            statuses.get(u.id)?.map((e) => (
              <div key={u.id + e.id} className="text-xs">
                {u.name} · {e.text}
              </div>
            )),
          )}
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
