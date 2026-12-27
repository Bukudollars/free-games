import { RotateCcw, Spade, Undo2, X } from "lucide-react";
import type Phaser from "phaser";
import { useEffect, useRef, useState } from "react";
import {
  type Board,
  type DrawCount,
  deal,
  draw,
  foundation,
  label,
  move,
  stock,
  suit,
  symbols,
  waste,
  won,
} from "@/lib/klondike";
import { useGameDialog } from "./game-dialog";
import { Button } from "./ui/button";

const width = 1050,
  height = 810,
  w = 132,
  h = 180;
type Spot = { pile: number; index: number; x: number; y: number };
function table(
  scene: Phaser.Scene,
  getCount: () => DrawCount,
  report: (moves: number, message: string) => void,
) {
  const texture = scene.textures.createCanvas("felt", width, height);
  if (!texture) throw Error("Canvas unavailable");
  scene.add.image(0, 0, "felt").setOrigin(0);
  const c = texture.context;
  let board = deal(),
    history: Board[] = [],
    spots: Spot[] = [];
  let selected: Spot | undefined,
    start: Spot | undefined,
    drag = false;
  let dx = 0,
    dy = 0,
    focus = -1;
  const help = "Drag cards or select a card and its destination. Tap twice to send home.";
  function paint() {
    c.clearRect(0, 0, width, height);
    spots = [];
    for (const [pile, cards] of board.piles.entries()) {
      const column = pile < 7 ? pile : pile < 9 ? pile - 7 : pile - 6;
      let y = pile < 7 ? 229 : 10;
      let x = 9 + column * 150;
      if (pile === waste) {
        for (let index = cards.length - board.visibleWaste; index < cards.length - 1; index++) {
          render({ pile, index, x, y });
          x += 74;
        }
      }
      const hidden = board.hidden[pile] ?? 0;
      const step = Math.min(
        43,
        (height - y - h - 10 - hidden * 19) / Math.max(1, cards.length - hidden - 1),
      );
      for (
        let index = pile < 7 ? 0 : Math.max(0, cards.length - 1);
        index < Math.max(1, cards.length);
        index++
      ) {
        spots.push({ pile, index, x, y });
        y += index < hidden ? 19 : step;
      }
    }
    function render(spot: Spot) {
      const { pile, index } = spot;
      const chosen = selected?.pile === pile && index >= selected.index;
      const x = spot.x + (chosen && drag ? dx : 0),
        y = spot.y + (chosen && drag ? dy : 0);
      const card = board.piles[pile][index];
      const back = pile === stock || index < board.hidden[pile];
      c.beginPath();
      c.roundRect(x, y, w, h, 11);
      c.fillStyle = card === undefined ? "#062f293d" : "#fffdf6";
      c.shadowColor = "#001d1e88";
      c.shadowBlur = 5;
      c.shadowOffsetY = 3;
      c.fill();
      c.shadowColor = "transparent";
      c.lineWidth = chosen || spots[focus] === spot ? 6 : 2;
      c.strokeStyle = chosen ? "#ffca49" : spots[focus] === spot ? "#80eeff" : "#ffffff55";
      c.stroke();
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (card === undefined) {
        c.fillStyle = "#d4f4dd70";
        c.font = "62px serif";
        c.fillText(
          pile >= foundation
            ? symbols[pile - foundation]
            : pile === stock
              ? "↻"
              : pile < stock
                ? "K"
                : "",
          x + 66,
          y + 90,
        );
      } else if (back) {
        c.save();
        c.beginPath();
        c.roundRect(x + 5, y + 5, w - 10, h - 10, 7);
        c.clip();
        c.fillStyle = "#233a79";
        c.fillRect(x, y, w, h);
        c.strokeStyle = "#839bd1";
        c.lineWidth = 1;
        for (let i = -h; i < w + h; i += 14) {
          c.beginPath();
          c.moveTo(x + i, y);
          c.lineTo(x + i + h, y + h);
          c.moveTo(x + i, y);
          c.lineTo(x + i - h, y + h);
          c.stroke();
        }
        c.strokeStyle = "#ffdf96";
        c.lineWidth = 2;
        c.strokeRect(x + 10, y + 10, w - 20, h - 20);
        c.fillStyle = "#233a79";
        c.beginPath();
        c.arc(x + 66, y + 90, 32, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = "#ffdf96";
        c.font = "48px serif";
        c.fillText("♠", x + 66, y + 90);
        c.restore();
      } else {
        c.fillStyle = suit(card) % 2 ? "#cd2341" : "#142438";
        c.font = "bold 35px Arial";
        c.fillText(label(card), x + 37, y + 24, 68);
        c.font = "79px serif";
        c.fillText(symbols[suit(card)], x + 66, y + 92);
        c.save();
        c.translate(x + w - 32, y + h - 20);
        c.rotate(Math.PI);
        c.font = "bold 26px Arial";
        c.fillText(label(card), 0, 0);
        c.restore();
      }
    }
    for (const spot of spots)
      if (!drag || spot.pile !== selected?.pile || spot.index < selected.index) render(spot);
    if (drag)
      for (const spot of spots)
        if (spot.pile === selected?.pile && spot.index >= selected.index) render(spot);
    texture?.refresh();
  }
  function refresh(message = help) {
    selected = start = undefined;
    drag = false;
    focus = -1;
    paint();
    report(history.length, won(board) ? "You won! All four suits complete." : message);
  }
  function commit(next: Board) {
    history.push(board);
    board = next;
    refresh();
  }
  function playable(s: Spot) {
    return (
      s.pile !== stock &&
      s.index >= (board.hidden[s.pile] ?? 0) &&
      board.piles[s.pile].length > s.index
    );
  }
  function choose(s: Spot) {
    if (s.pile === stock) {
      if (board.piles[stock].length || board.piles[waste].length) commit(draw(board, getCount()));
      else refresh("No cards left to draw.");
      return;
    }
    if (selected) {
      const { pile, index } = selected;
      const same = pile === s.pile && index === s.index;
      const next = move(
        board,
        pile,
        index,
        same ? foundation + suit(board.piles[pile][index]) : s.pile,
      );
      if (next) {
        commit(next);
        return;
      }
      if (same) {
        refresh();
        return;
      }
    }
    selected = playable(s) ? s : undefined;
    paint();
    report(
      history.length,
      selected ? label(board.piles[s.pile][s.index]) + " selected · Choose a destination." : help,
    );
  }
  function hit(p: Phaser.Input.Pointer) {
    return spots
      .slice()
      .reverse()
      .find((s) => p.x >= s.x && p.x < s.x + w && p.y >= s.y && p.y < s.y + h);
  }
  scene.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
    focus = -1;
    start = hit(p);
    dx = p.x;
    dy = p.y;
  });
  let originX = 0,
    originY = 0;
  scene.input.on("pointermove", (p: Phaser.Input.Pointer) => {
    if (!start || !playable(start) || !p.isDown) return;
    if (!drag) {
      if (Math.hypot(dx - p.x, dy - p.y) < 8) return;
      originX = dx;
      originY = dy;
      drag = true;
      selected = start;
    }
    dx = p.x - originX;
    dy = p.y - originY;
    paint();
  });
  scene.input.on("pointerup", (p: Phaser.Input.Pointer) => {
    const target = hit(p);
    if (start && drag) {
      const dest =
        target ?? spots.find((s) => Math.abs(s.x + 66 - p.x) < 75 && p.y > 220 && s.pile < 7);
      const next = dest && move(board, start.pile, start.index, dest.pile);
      if (next) commit(next);
      else refresh("Build down in alternating colors. Only kings start empty columns.");
    } else if (target && start) choose(target);
    else refresh();
    start = undefined;
  });
  scene.input.on("pointerupoutside", () => refresh());
  refresh();
  return {
    undo() {
      const previous = history.pop();
      if (previous) {
        board = previous;
        refresh();
      }
    },
    reset() {
      board = deal();
      history = [];
      refresh();
    },
    key(key: string) {
      if (key === "Enter" && spots[focus]) choose(spots[focus]);
      else if (key.startsWith("Arrow")) {
        const step = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
        focus =
          focus < 0
            ? spots.findIndex((s) => s.pile === stock)
            : (focus + step + spots.length) % spots.length;
        const s = spots[focus];
        report(
          history.length,
          s.pile === stock
            ? "Stock"
            : playable(s)
              ? label(board.piles[s.pile][s.index])
              : "Empty or face down",
        );
        paint();
      }
    },
  };
}
export function Solitaire({ close }: { close: () => void }) {
  const { dialogProps, fullscreenButton } = useGameDialog(close);
  const host = useRef<HTMLCanvasElement>(null);
  const [count, setCount] = useState<DrawCount>(() => {
    const n = Number(localStorage.getItem("solitaire.draw"));
    return n === 2 || n === 3 ? n : 1;
  });
  const countRef = useRef(count);
  const controls = useRef<ReturnType<typeof table> | null>(null);
  const [state, set] = useState({ moves: 0, message: "Loading table…" });
  useEffect(() => {
    let disposed = false,
      game: Phaser.Game | undefined;
    const observer = new ResizeObserver(() => game?.scale.updateBounds());
    if (host.current) observer.observe(host.current);
    import("phaser")
      .then(({ default: P }) => {
        if (disposed || !host.current) return;
        game = new P.Game({
          type: P.CANVAS,
          canvas: host.current,
          parent: host.current.parentElement ?? undefined,
          width,
          height,
          transparent: true,
          banner: false,
          audio: { noAudio: true },
          scene: {
            create(this: Phaser.Scene) {
              controls.current = table(
                this,
                () => countRef.current,
                (moves, message) => set({ moves, message }),
              );
            },
          },
        });
      })
      .catch(() =>
        set({ moves: 0, message: "Could not load Solitaire. Close and reopen to retry." }),
      );
    return () => {
      disposed = true;
      observer.disconnect();
      game?.destroy(false);
    };
  }, []);
  return (
    <dialog
      {...dialogProps}
      aria-label="Solitaire"
      className="m-auto max-h-[98dvh] w-[min(98vw,105dvh,980px)] max-w-none rounded-2xl border border-white/20 bg-radial from-emerald-700 to-emerald-950 text-white shadow-2xl backdrop:bg-black/80"
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-white/15 bg-black/20 p-3 sm:p-5">
        <Spade className="hidden fill-amber-200 text-amber-200 sm:block" />
        <h2 className="mr-auto font-serif text-xl font-bold sm:text-3xl">Solitaire</h2>
        <span className="text-xs tabular-nums sm:mr-4 sm:text-sm">
          {state.moves} {state.moves === 1 ? "move" : "moves"}
        </span>
        <div className="order-last flex w-full flex-wrap items-center justify-between sm:contents">
          <fieldset className="flex items-center gap-1">
            <legend className="sr-only">Cards per draw</legend>
            <span className="mr-1 text-sm">Draw</span>
            {([1, 2, 3] as const).map((n) => (
              <Button
                key={n}
                size="icon-sm"
                variant="ghost"
                aria-label={n === 1 ? "Draw 1 card" : `Draw ${n} cards`}
                aria-pressed={count === n}
                className="bg-white/10 aria-pressed:bg-amber-200 aria-pressed:text-emerald-950"
                onClick={() => {
                  countRef.current = n;
                  setCount(n);
                  localStorage.setItem("solitaire.draw", String(n));
                }}
              >
                {n}
              </Button>
            ))}
          </fieldset>
          <Button
            size="sm"
            variant="ghost"
            disabled={!state.moves}
            onClick={() => controls.current?.undo()}
          >
            <Undo2 />
            Undo
          </Button>
          <Button size="sm" variant="ghost" onClick={() => controls.current?.reset()}>
            <RotateCcw />
            New deal
          </Button>
        </div>
        {fullscreenButton}
        <Button size="icon-sm" variant="ghost" aria-label="Close" onClick={close}>
          <X />
        </Button>
      </header>
      <div className="game-stage table-stage">
        <div className="mx-auto my-2 w-[96%] aspect-[1050/810]">
          <canvas
            ref={host}
            aria-label="Klondike table. Arrow keys cycle cards. Enter selects or places."
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key.startsWith("Arrow") || e.key === "Enter") {
                e.preventDefault();
                controls.current?.key(e.key);
              }
            }}
            className="block h-auto! w-full! touch-none [image-rendering:auto]!"
          />
        </div>
      </div>
      <p aria-live="polite" className="min-h-16 bg-black/20 p-3 text-center text-sm sm:min-h-11">
        {state.message}
      </p>
    </dialog>
  );
}
