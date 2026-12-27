import { FlaskConical, LoaderCircle, RotateCcw, Swords, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { planAction } from "@/lib/action";
import { type ArenaView, loadRenderer, testOptions } from "@/lib/arena-mode";
import { enemies, fighters, heroes, startBattle, takeTurn } from "@/lib/combat";

import { useGameDialog } from "./game-dialog";
import { Button } from "./ui/button";

declare global {
  interface Window {
    __rpgTest?: {
      getState: () => ReturnType<typeof startBattle> & {
        seed: number;
        engine: string;
        ready: boolean;
        target: number | null;
        fighters: typeof fighters;
      };
    };
  }
}

export function Battle({ close }: { close: () => void }) {
  const { dialogProps, fullscreenButton } = useGameDialog(close);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode] = useState(() => testOptions(window.location.search));
  const arena = useRef<ArenaView | null>(null);
  const [state, set] = useState(startBattle);
  const [target, aim] = useState<number | null>(null);
  const [impact, showImpact] = useState(false);

  const [status, load] = useState("loading");
  const ready = status === "" || status === "fallback";
  useEffect(() => {
    let disposed = false;
    loadRenderer(mode)
      .then(async (create) => {
        if (disposed || !canvas.current) return;
        arena.current = create(canvas.current, startBattle());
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
  }, [mode]);
  useEffect(() => {
    if (!mode) return;
    window.__rpgTest = {
      getState: () =>
        structuredClone({
          ...state,
          fighters,
          ready,
          target,
          seed: mode.seed,
          engine: mode.simulation ? "null" : "webgl",
        }),
    };
    return () => {
      delete window.__rpgTest;
    };
  }, [mode, state, ready, target]);
  useEffect(() => {
    if (target === null) {
      if (state.actor < 3 || state.result) return;
      const select = () => aim(heroes.find((i) => state.hp[i]) ?? null);
      if (mode) {
        select();
        return;
      }
      const timer = setTimeout(select, arena.current ? 240 : 480);
      return () => clearTimeout(timer);
    }
    const next = takeTurn(state, target);
    const view = arena.current;
    function complete() {
      view?.settle(next);
      set(next);
      showImpact(false);
      aim(null);
    }
    if (mode) {
      complete();
      return;
    }
    const action = planAction(
      state,
      next,
      !!view && !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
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
        complete();
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state, target, mode]);
  const { actor, result } = state;
  const display = impact && target !== null ? takeTurn(state, target) : state;
  const hp = display.hp;
  const unit = fighters[actor];
  const locked = target !== null || !ready || !!result || actor >= 3;
  function reset() {
    const fresh = startBattle();
    arena.current?.reset(fresh);
    aim(null);
    showImpact(false);
    set(fresh);
  }
  return (
    <dialog
      {...dialogProps}
      aria-label="Rune Arena"
      data-testid="rpg-dialog"
      data-testing={!!mode}
      className="battle-dialog data-[testing=true]:**:transition-none data-[testing=true]:**:animate-none m-auto max-h-[98dvh] w-[min(98vw,max(600px,118dvh),1000px)] max-w-none overflow-y-auto rounded-2xl border bg-card text-foreground backdrop:bg-black/85"
    >
      <header className="flex items-center gap-1 sm:gap-3 border-b px-2 sm:px-4 py-3">
        <Swords className="hidden sm:block text-primary" />
        <h2 className="mr-auto text-lg font-bold">Rune Arena</h2>
        {ready && (
          <>
            <span className="text-sm text-muted-foreground">Round {state.round}</span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Restart battle"
              data-testid="rpg-restart"
              onClick={reset}
            >
              <RotateCcw />
            </Button>
          </>
        )}
        {fullscreenButton}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close"
          data-testid="rpg-close"
          onClick={close}
        >
          <X />
        </Button>
      </header>
      <div className={ready ? "game-stage arena-stage" : "game-stage loading-stage"}>
        <div
          className={`relative bg-slate-950 text-white ${ready ? "aspect-[5/3]" : "aspect-video"}`}
        >
          <canvas
            data-testid="rpg-canvas"
            ref={canvas}
            aria-hidden={!ready}
            className="size-full [image-rendering:auto]!"
            aria-label="Three heroes facing two enemies"
          />
          {mode && (
            <span
              data-testid="rpg-test-mode"
              className="absolute top-1 left-1 z-10 rounded bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground"
            >
              TEST MODE
            </span>
          )}
          {status === "fallback" && (
            <div className="absolute inset-[6%] rounded-[50%] border-4 border-indigo-400 bg-radial from-indigo-700 to-indigo-950 text-center text-xs">
              2D mode · WebGL unavailable
            </div>
          )}
          {!ready ? (
            <div className="absolute inset-0 bg-slate-950">
              {!mode && (
                <img
                  src={new URL("../../assets/rpg-load-screen.png", import.meta.url).href}
                  alt=""
                  fetchPriority="high"
                  className="size-full object-contain"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-linear-to-t from-black/90 to-transparent px-4 pt-10 pb-4 text-center text-sm font-medium sm:pt-20 sm:pb-7 sm:text-base">
                {status === "loading" ? (
                  <span role="status" className="flex items-center gap-2">
                    {!mode && (
                      <LoaderCircle
                        aria-hidden
                        className="size-5 text-amber-200 motion-safe:animate-spin"
                      />
                    )}
                    Loading arena…
                  </span>
                ) : (
                  <span role="alert">{status}</span>
                )}
              </div>
            </div>
          ) : (
            fighters.map(
              (f, i) =>
                hp[i] > 0 && (
                  <div
                    key={f.name}
                    data-testid={`rpg-hp-${f.name.toLowerCase()}`}
                    style={{
                      opacity: "var(--hud-opacity, 1)",
                      left: `calc(50% + ${f.x * 100}% / var(--arena-width, 14))`,
                      top: `calc(50% + ${(0.93 - f.z * 0.6) * 100}% / var(--arena-height, 8.4))`,
                    }}
                    className={
                      "absolute w-[23%] max-w-32 min-w-20 -translate-x-1/2 rounded-md bg-slate-950/90 px-1.5 py-0.5 text-[10px] sm:text-sm [@media(max-height:550px)]:text-[10px] " +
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
      </div>
      {ready && (
        <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div data-testid="rpg-status" aria-live="polite">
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
            <Button data-testid="rpg-replay" onClick={reset}>
              Play again
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              {enemies.map((i) => (
                <Button
                  key={i}
                  data-testid={`rpg-attack-${fighters[i].name.toLowerCase()}`}
                  disabled={locked || !hp[i]}
                  onClick={() => aim(i)}
                >
                  Attack {fighters[i].name}
                </Button>
              ))}
              <Button
                data-testid="rpg-heal"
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
      )}
    </dialog>
  );
}
