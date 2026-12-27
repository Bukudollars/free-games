import { FlaskConical, RotateCcw, Swords, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { planAction } from "@/lib/action";
import type { createArena } from "@/lib/arena";
import { enemies, fighters, heroes, startBattle, takeTurn } from "@/lib/combat";
import { Button } from "./ui/button";
export function Battle({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<ReturnType<typeof createArena> | null>(null);
  const [state, set] = useState(startBattle);
  const [target, aim] = useState<number | null>(null);
  const [impact, showImpact] = useState(false);

  const [status, load] = useState("Loading arena…");
  useEffect(() => {
    dialog.current?.showModal();
    let disposed = false;
    import("@/lib/arena")
      .then(async ({ createArena }) => {
        if (disposed || !canvas.current) return;
        arena.current = createArena(canvas.current, startBattle());
        await arena.current?.ready;
        if (disposed) return;
        load(arena.current ? "" : "fallback");
      })
      .catch(() => {
        if (!disposed) load("Arena unavailable. Check WebGL support and reopen the game.");
      });
    return () => {
      disposed = true;
      arena.current?.dispose();
      arena.current = null;
    };
  }, []);
  useEffect(() => {
    if (target === null) {
      if (state.actor < 3 || state.result) return;
      const timer = setTimeout(
        () => aim(heroes.find((i) => state.hp[i]) ?? null),
        arena.current ? 240 : 480,
      );
      return () => clearTimeout(timer);
    }
    const next = takeTurn(state, target);
    const action = planAction(state, next);
    const view = arena.current;
    const started = performance.now();
    let frame = 0,
      hit = false;
    function tick(now: number) {
      const ms = (now - started) * (view ? 1 : 3);
      view?.animate(action, ms);
      if (!hit && ms >= action.impact) {
        hit = true;
        showImpact(true);
      }
      if (ms < action.finish) {
        frame = requestAnimationFrame(tick);
      } else {
        view?.settle(next);
        set(next);
        showImpact(false);
        aim(null);
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state, target]);
  const { actor, result } = state;
  const display = impact && target !== null ? takeTurn(state, target) : state;
  const hp = display.hp;
  const unit = fighters[actor];
  const locked =
    target !== null || (status !== "" && status !== "fallback") || !!result || actor >= 3;
  function reset() {
    const fresh = startBattle();
    arena.current?.reset(fresh);
    aim(null);
    showImpact(false);
    set(fresh);
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Rune Arena"
      onCancel={close}
      className="m-auto max-h-[98dvh] w-[min(98vw,118dvh,1000px)] max-w-none overflow-y-auto rounded-2xl border bg-card text-foreground backdrop:bg-black/85"
    >
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <Swords className="text-primary" />
        <h2 className="mr-auto text-lg font-bold">Rune Arena</h2>
        <span className="text-sm text-muted-foreground">Round {state.round}</span>
        <Button size="icon" variant="ghost" aria-label="Restart battle" onClick={reset}>
          <RotateCcw />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close" onClick={close}>
          <X />
        </Button>
      </header>
      <div className="relative aspect-[5/3] bg-slate-950 text-white">
        <canvas
          ref={canvas}
          className="size-full [image-rendering:auto]!"
          aria-label="Three heroes facing two enemies"
        />
        {status === "fallback" && (
          <div className="absolute inset-[6%] rounded-[50%] border-4 border-indigo-400 bg-radial from-indigo-700 to-indigo-950 text-center text-xs">
            2D mode · WebGL unavailable
          </div>
        )}
        {status && status !== "fallback" ? (
          <p className="absolute inset-0 grid place-items-center p-5 text-center">{status}</p>
        ) : (
          fighters.map(
            (f, i) =>
              hp[i] > 0 && (
                <div
                  key={f.name}
                  style={{
                    left: `${50 + (f.x * 100) / 14}%`,
                    top: `${50 + ((0.93 - f.z * 0.6) * 100) / 8.4}%`,
                  }}
                  className={
                    "absolute w-[23%] max-w-32 -translate-x-1/2 rounded-md bg-slate-950/90 px-1.5 py-0.5 text-[10px] sm:text-sm " +
                    (actor === i && !result ? "ring-2 ring-amber-300" : "")
                  }
                >
                  {status === "fallback" && (
                    <div
                      style={{ backgroundColor: f.color }}
                      className={`${target !== null && (impact ? i === target : i === actor) ? "animate-bounce" : ""} absolute bottom-full left-1/2 mb-1 grid aspect-square w-1/3 -translate-x-1/2 place-items-center rounded-full font-bold text-slate-950`}
                    >
                      {f.name[0]}
                    </div>
                  )}
                  <div className="flex justify-between">
                    <b>{f.name}</b>
                    {hp[i]} HP
                  </div>
                  <div className="mb-0.5 h-1 rounded bg-white/20">
                    <div
                      className="h-full rounded"
                      style={{ background: f.color, width: `${(hp[i] * 100) / f.hp}%` }}
                    />
                  </div>
                </div>
              ),
          )
        )}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div aria-live="polite">
          <h3 className="font-bold">{result || `${unit.name}’s turn · ${unit.power} damage`}</h3>
          <p className="text-sm text-muted-foreground">
            {target !== null && !impact
              ? target === actor
                ? `${unit.name} uses a potion.`
                : `${unit.name} attacks ${fighters[target].name}.`
              : display.message}
          </p>
        </div>
        {result ? (
          <Button onClick={reset}>Play again</Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {enemies.map((i) => (
              <Button key={i} disabled={locked || !hp[i]} onClick={() => aim(i)}>
                Attack {fighters[i].name}
              </Button>
            ))}
            <Button
              variant="secondary"
              disabled={locked || hp[actor] === unit.hp || !state.potions}
              onClick={() => aim(actor)}
            >
              <FlaskConical />
              Heal 24 ({state.potions})
            </Button>
          </div>
        )}
      </footer>
    </dialog>
  );
}
