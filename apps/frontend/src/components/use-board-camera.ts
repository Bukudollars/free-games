import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { changeView, fullBoard, type Point } from "@/lib/hex/board";

type Position = { clientX: number; clientY: number };

function point(rect: DOMRect, p: Position): Point {
  return { x: (p.clientX - rect.left) / rect.width, y: (p.clientY - rect.top) / rect.height };
}

function gesture(rect: DOMRect, pointers: Map<number, Position>) {
  const [a, b = a] = pointers.values();
  return {
    center: point(rect, {
      clientX: (a.clientX + b.clientX) / 2,
      clientY: (a.clientY + b.clientY) / 2,
    }),
    distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
  };
}

export function useBoardCamera(enabled: boolean, clearHover: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(fullBoard);
  const pointers = useRef(new Map<number, Position>());
  const moved = useRef(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const map = ref.current;
    if (!map || !enabled) return;
    function wheel(e: WheelEvent) {
      if (e.target instanceof Element && e.target.closest("fieldset")) return;
      e.preventDefault();
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const at = point(rect, e);
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1);
      const factor = Math.exp(Math.max(-0.5, Math.min(0.5, -delta * 0.002)));
      setView((v) => changeView(v, factor, at));
    }
    map.addEventListener("wheel", wheel, { passive: false });
    return () => map.removeEventListener("wheel", wheel);
  }, [enabled]);

  function down(e: PointerEvent<HTMLDivElement>) {
    const held = pointers.current;
    if (!held.size) moved.current = false;
    if (
      !enabled ||
      e.button !== 0 ||
      !(e.target instanceof Element) ||
      e.target.closest("fieldset")
    )
      return;
    if (held.size >= 2) return;
    held.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    (e.target.closest("button") ?? e.target).setPointerCapture(e.pointerId);
    if (held.size === 2) moved.current = true;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const held = pointers.current;
    const previous = held.get(e.pointerId);
    if (!previous) return;
    if (
      !moved.current &&
      Math.hypot(e.clientX - previous.clientX, e.clientY - previous.clientY) < 5
    )
      return;
    moved.current = true;
    setDragging(true);
    clearHover();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const before = gesture(rect, held);
    held.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    const after = gesture(rect, held);
    setView((v) => changeView(v, after.distance / before.distance, before.center, after.center));
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (pointers.current.delete(e.pointerId) && !pointers.current.size) setDragging(false);
  }
  function zoom(scale: number) {
    clearHover();
    setView((v) => changeView(v, scale));
  }
  function reset() {
    clearHover();
    setView(fullBoard);
  }
  function key(e: KeyboardEvent) {
    if (!enabled || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === "+" || e.key === "=") zoom(1.25);
    else if (e.key === "-") zoom(0.8);
    else if (e.key === "0") reset();
    else if (e.shiftKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      clearHover();
      const x = e.key === "ArrowRight" ? 0.15 : e.key === "ArrowLeft" ? -0.15 : 0;
      const y = e.key === "ArrowDown" ? 0.15 : e.key === "ArrowUp" ? -0.15 : 0;
      setView((v) => changeView(v, 1, { x, y }, { x: 0, y: 0 }));
    } else return false;
    e.preventDefault();
    return true;
  }
  return {
    view,
    zoom,
    reset,
    key,
    dragging,
    reveal({ left, top }: { left: number; top: number }) {
      if (view.zoom > 1 && (left < 0.06 || left > 0.94 || top < 0.08 || top > 0.92))
        setView(changeView(view, 1, { x: left, y: top }, { x: 0.5, y: 0.5 }));
    },
    handlers: {
      ref,
      onPointerDownCapture: down,
      onPointerMoveCapture: move,
      onPointerUpCapture: release,
      onPointerCancelCapture: release,
      onLostPointerCapture: release,
      onClickCapture(e: React.MouseEvent) {
        if (moved.current && e.detail > 0) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
    },
  };
}
