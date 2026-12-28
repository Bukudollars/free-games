import {
  ArrowLeftRight,
  Ban,
  MoveUpRight as Blink,
  BowArrow,
  Check,
  ChevronsRight,
  ChevronsUp,
  Cross,
  Crosshair,
  Flame,
  FlameKindling,
  FlaskRound,
  Footprints,
  Hammer,
  Hand,
  HandHeart,
  HeartPulse,
  type LucideIcon,
  Orbit,
  Shield,
  ShieldCheck,
  ShieldHalf,
  ShieldPlus,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sword,
  Swords,
  Target,
  Wand,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Character } from "@/lib/hex/character";
import type { ActionSlot, SlotId } from "@/lib/hex/hotbar";
import { Button } from "./ui/button";

const icons: Record<SlotId, LucideIcon> = {
  move: Footprints,
  attack: Sword,
  power: Swords,
  aimed: Crosshair,
  huntedShot: ChevronsUp,
  huntPrey: Target,
  fireBolt: Flame,
  frostBolt: Snowflake,
  shockingGrasp: Zap,
  chromaticOrb: Orbit,
  blinkStep: Blink,
  sacredFlame: Sunrise,
  resistance: ShieldPlus,
  guidingBolt: Star,
  bless: HandHeart,
  shieldOfFaith: ShieldCheck,
  inflictWounds: Hand,
  burningHands: FlameKindling,
  missile: Sparkles,
  divine: Sun,
  heal: HeartPulse,
  cure: Cross,
  switch: ArrowLeftRight,
  raiseShield: Shield,
  cover: ShieldHalf,
  potion: FlaskRound,
  secondWind: Wind,
};
function weaponIcon(actor: Character) {
  if (actor.attack === "shot") return BowArrow;
  switch (actor.equipment?.weaponId) {
    case "mace":
      return Hammer;
    case "quarterstaff":
      return Wand;
    default:
      return Sword;
  }
}

export function slotDetail(slot: ActionSlot) {
  const cost = `${slot.ap} AP${slot.mp !== undefined ? ` · ${slot.mp} MP` : ""}`;
  return [slot.name, cost, slot.range ? `Range ${slot.range}` : "", slot.detail, slot.reason]
    .filter(Boolean)
    .join(" · ");
}

export function HexHotbar({
  actor,
  slots,
  selected,
  hint,
  enabled,
  activate,
  cancel,
  end,
}: {
  actor: Character;
  slots: ActionSlot[];
  selected?: SlotId | null;
  hint: string;
  enabled: boolean;
  activate: (slot: ActionSlot, keyboard: boolean) => void;
  cancel: () => void;
  end: () => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [inspect, setInspect] = useState<{ id: SlotId; x: number }>();
  const held = useRef(false);
  const pressedAt = useRef(0);
  const detail = slots.find((s) => s.id === inspect?.id);
  function show(button: HTMLButtonElement, id: SlotId) {
    setInspect({ id, x: button.offsetLeft + button.offsetWidth / 2 });
  }
  return (
    <section aria-label={`${actor.name} actions`} data-testid="hex-hotbar" className="hex-hotbar">
      <div className="hex-guidance">
        <span role="status" data-testid="hex-guidance">
          {hint}
        </span>
        {selected && enabled && (
          <button
            type="button"
            aria-label="Cancel selection"
            title="Cancel selection (Backspace or right-click)"
            aria-keyshortcuts="Backspace"
            onClick={cancel}
          >
            <X aria-hidden="true" />
            Cancel
          </button>
        )}
      </div>
      <div className="hex-tray">
        <div ref={rail} className="hex-icon-grid">
          {slots.map((slot, i) => {
            const Icon = slot.id === "attack" ? weaponIcon(actor) : icons[slot.id];
            const pressed = slot.id === selected;
            const disabled = !enabled || !!slot.reason;
            const key = i < 9 ? String(i + 1) : undefined;
            const testId = slot.buttonId ?? slot.id;
            return (
              <button
                type="button"
                key={slot.id}
                className="hex-slot"
                data-slot-id={slot.id}
                data-testid={`hex-${testId}`}
                data-group={slot.group}
                aria-label={
                  slot.count !== undefined
                    ? `${slot.name}, ${slot.count} remaining`
                    : slot.id === "attack" && actor.attack === "melee"
                      ? `${slot.name} · ${actor.mainHand}`
                      : slot.name
                }
                aria-description={slotDetail(slot)}
                aria-disabled={disabled}
                aria-pressed={pressed}
                aria-keyshortcuts={slot.id === "switch" ? (key ? `${key} X` : "X") : key}
                onPointerEnter={(e) => show(e.currentTarget, slot.id)}
                onPointerDown={(e) => {
                  held.current = false;
                  pressedAt.current = e.timeStamp;
                  show(e.currentTarget, slot.id);
                }}
                onPointerUp={(e) => {
                  held.current =
                    e.pointerType === "touch" && e.timeStamp - pressedAt.current >= 400;
                }}
                onContextMenu={(e) => e.preventDefault()}
                onPointerLeave={(e) => {
                  if (e.pointerType !== "touch") setInspect(undefined);
                }}
                onFocus={(e) => show(e.currentTarget, slot.id)}
                onBlur={() => setInspect(undefined)}
                onKeyDown={(e) => {
                  const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const index = (i + step + slots.length) % slots.length;
                  rail.current?.querySelectorAll("button")[index]?.focus();
                }}
                onClick={(e) => {
                  if (disabled || (held.current && e.detail !== 0)) {
                    show(e.currentTarget, slot.id);
                    return;
                  }
                  setInspect(undefined);
                  activate(slot, e.detail === 0);
                }}
              >
                <span className="hex-glyph">
                  <Icon aria-hidden="true" />
                </span>
                {slot.count !== undefined && <b className="hex-count">×{slot.count}</b>}
                {disabled ? (
                  <Ban className="hex-mark" aria-hidden="true" />
                ) : pressed ? (
                  <Check className="hex-mark" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
          {Array.from({ length: slots.length > 10 ? 15 : 10 }, (_, i) => i + 1)
            .slice(slots.length)
            .map((position) => (
              <span className="hex-empty" aria-hidden="true" key={position} />
            ))}
        </div>
        {enabled && detail && inspect && (
          <div
            role="tooltip"
            className="hex-tip"
            style={{ left: `clamp(130px, ${inspect.x}px, 100% - 130px)` }}
          >
            <div className="flex items-center justify-between gap-2 font-bold">
              {detail.name}
              {slots.indexOf(detail) < 9 && (
                <kbd className="rounded border px-1.5 text-xs">{slots.indexOf(detail) + 1}</kbd>
              )}
            </div>
            <div className="my-1 font-semibold">
              {detail.ap} AP{detail.mp !== undefined && ` · ${detail.mp} MP`}
              {detail.range && ` · Range ${detail.range}`}
              {detail.count !== undefined && ` · ${detail.count} left`}
            </div>
            <div>{detail.detail}</div>
            {detail.reason && (
              <div className="mt-1 border-t pt-1 font-semibold">{detail.reason}</div>
            )}
          </div>
        )}
        <Button data-testid="hex-end-turn" className="hex-end" onClick={end} disabled={!enabled}>
          <ChevronsRight aria-hidden="true" />
          End Turn
        </Button>
      </div>
    </section>
  );
}
