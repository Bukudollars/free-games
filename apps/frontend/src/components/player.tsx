import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useGameDialog } from "./game-dialog";
import { Button } from "./ui/button";
export function Player({ id, name, close }: { id: number; name: string; close: () => void }) {
  const { dialogProps, fullscreenButton } = useGameDialog(close);
  const [round, restart] = useState(0);
  return (
    <dialog
      aria-label={name}
      {...dialogProps}
      className="arcade m-auto w-[min(94vw,420px)] rounded-2xl bg-card p-5 text-foreground backdrop:bg-black/80"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="mr-auto text-xl font-bold">{name}</h2>
        {fullscreenButton}
        <Button size="icon" aria-label="Close" variant="ghost" onClick={close}>
          <X />
        </Button>
      </div>
      {id === 4 ? <Pairs key={round} /> : <Arcade key={round} id={id} />}
      <Button variant="secondary" className="mt-4 w-full" onClick={() => restart(round + 1)}>
        Restart
      </Button>
    </dialog>
  );
}
function Pairs() {
  const [deck] = useState(() => {
    const cards = Array.from("💎🔴⭐🍀🟪🔶🌙🔺".repeat(2));
    for (let i = 15; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  });
  const [open, set] = useState<number[]>([]);
  const mismatch =
    open.length % 2 === 0 && deck[open[open.length - 1]] !== deck[open[open.length - 2]];
  return (
    <>
      <p>{open.length === 16 && !mismatch ? "You won!" : "Find all eight pairs."}</p>
      <div className="game-stage">
        <div className="mt-4 grid grid-cols-4 gap-2">
          {deck.map((v, i) => (
            <Button
              className="h-auto aspect-square text-2xl"
              key={i.toString() + v}
              disabled={open.includes(i)}
              onClick={() => set([...(mismatch ? open.slice(0, -2) : open), i])}
            >
              {open.includes(i) ? v : "?"}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
function Arcade({ id }: { id: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<(key: string) => void>(() => {});
  const [status, set] = useState("Ready");
  const snake = id === 2,
    runner = id === 3 || id === 6,
    shoot = id === 1 || id === 7;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let score = 0,
      tick = 0,
      x = 7,
      y = 13,
      dx = 1,
      dy = 0,
      target = 4,
      row = 0,
      shot = -1,
      bullet = 0,
      jump = 0;
    let body = [202, 201, 200],
      food = 109,
      running = false,
      ended = false,
      turned = false;
    function move(key: string) {
      if (ended) return;
      running = true;
      if (snake) {
        const a = Number(key === "→") - Number(key === "←"),
          b = Number(key === "↓") - Number(key === "↑");
        if (!turned && ((a && !dx) || (b && !dy))) {
          dx = a;
          dy = b;
          turned = true;
        }
      } else if (runner) {
        if (!jump) jump = 10;
      } else if (key === "●" && shoot && shot < 0) {
        shot = 12;
        bullet = x;
      } else x = Math.max(1, Math.min(13, x + (key === "←" ? -2 : key === "→" ? 2 : 0)));
    }
    input.current = move;
    function keydown(e: KeyboardEvent) {
      const key: Record<string, string> = {
        ArrowLeft: "←",
        ArrowRight: "→",
        ArrowUp: "↑",
        ArrowDown: "↓",
        " ": "●",
      };
      if (key[e.key]) {
        e.preventDefault();
        move(key[e.key]);
      }
    }
    window.addEventListener("keydown", keydown);
    function frame() {
      if (!ctx || ended) return;
      if (running) {
        tick++;
        if (snake && tick % 3 === 0) {
          x += dx;
          y += dy;
          turned = false;
          const pos = y * 15 + x;
          if (pos !== food) body.pop();
          if (x < 0 || x > 14 || y < 0 || y > 14 || body.includes(pos)) ended = true;
          body.unshift(pos);
          if (pos === food) {
            score++;
            if (body.length === 225) ended = true;
            else
              do {
                food = Math.floor(Math.random() * 225);
              } while (body.includes(food));
          }
        } else if (runner) {
          if (jump) jump--;
          if (tick % 2 === 0) row++;
          if (row === 12 && !jump) ended = true;
          if (row >= 15) {
            score++;
            row = -Math.floor(Math.random() * 7);
          }
        } else if (!snake) {
          if (shot >= 0) shot--;
          if (tick % Math.max(2, 5 - Math.floor(score / 5)) === 0) row++;
          const hit = shoot && shot >= 0 && bullet === target && Math.abs(shot - row) <= 1;
          if (hit || row === 13) {
            if (!hit && (shoot || (id === 5 ? target !== x : target === x))) ended = true;
            else score++;
            target = 1 + 2 * Math.floor(Math.random() * 7);
            row = 0;
            shot = -1;
          }
        }
        set(
          ended ? (body.length === 225 ? "You won! " : "Game over · ") + score : "Score " + score,
        );
      }
      ctx.fillStyle = "#100d2a";
      ctx.fillRect(0, 0, 330, 330);
      function draw(a: number, b: number, s: string) {
        if (!ctx) return;
        ctx.font = "21px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s, a * 22 + 11, b * 22 + 19);
      }
      if (snake) {
        ctx.fillStyle = "#96ed60";
        for (const p of body) ctx.fillRect((p % 15) * 22, Math.floor(p / 15) * 22, 21, 21);
        draw(food % 15, Math.floor(food / 15), "🍎");
      } else if (runner) {
        draw(2, 13 - Math.sin((jump * Math.PI) / 10) * 4, id === 3 ? "🏃" : "🐤");
        draw(14 - row, 13, id === 3 ? "🌵" : "☁️");
        ctx.fillStyle = "#9264ff";
        ctx.fillRect(0, 308, 330, 22);
      } else {
        ctx.fillStyle = "#292346";
        for (let i = 0; i < 7; i++) ctx.fillRect(11 + i * 44, 0, 22, 330);
        draw(x, 13, shoot ? "🚀" : id === 5 ? "🧺" : "🏎️");
        draw(target, row, id === 7 ? "👾" : shoot ? "☄️" : id === 5 ? "❤️" : "🚙");
        if (shot >= 0) draw(bullet, shot, "⚡");
      }
    }
    frame();
    const timer = setInterval(frame, 60);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keydown);
    };
  }, [id, runner, shoot, snake]);
  return (
    <>
      <p className="text-sm">
        {snake
          ? "Use arrows to steer and eat apples."
          : runner
            ? "Press space or tap Jump to clear obstacles."
            : shoot
              ? "Move with arrows. Fire with space or ●."
              : id === 5
                ? "Use arrows to catch hearts."
                : "Use arrows to dodge cars."}
      </p>
      <p className="my-2 font-bold">{status}</p>
      <div className="game-stage">
        <canvas
          width={330}
          height={330}
          ref={canvas}
          className="mx-auto w-full max-w-[50vh] rounded-lg"
        />
      </div>
      <div className="mt-3 flex gap-2">
        {(snake
          ? ["←", "↑", "↓", "→"]
          : runner
            ? ["Jump"]
            : shoot
              ? ["←", "●", "→"]
              : ["←", "→"]
        ).map((k) => (
          <Button
            className="h-11 flex-1 touch-manipulation text-xl"
            key={k}
            onClick={() => input.current(k)}
          >
            {k}
          </Button>
        ))}
      </div>
    </>
  );
}
