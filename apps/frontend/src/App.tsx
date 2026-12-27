import { Link } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Heart,
  Hexagon,
  History,
  LayoutGrid,
  Play,
  Search,
  Settings,
  Star,
  Swords,
} from "lucide-react";
import { useState } from "react";
import { Art } from "./components/art";
import { Battle } from "./components/battle";
import { CombatUI } from "./components/hex-combat";
import { Player } from "./components/player";
import { Solitaire } from "./components/solitaire";
import { Button } from "./components/ui/button";

const games = [
  ["Neon Drift", "Racing", "Dodge traffic and race through the neon skyline."],
  ["Star Strike", "Shooter", "Blast incoming meteors before they reach your ship."],
  ["Pixel Snake", "Arcade", "Collect apples and grow your snake."],
  ["Dune Dash", "Action", "Leap over obstacles in the desert."],
  ["Gem Match", "Puzzle", "Find the matching pairs of hidden gems."],
  ["Heart Catch", "Arcade", "Catch falling hearts before they disappear."],
  ["Cloud Hop", "Action", "Hop over clouds and stay in the sky."],
  ["Alien Attack", "Shooter", "Defend your base from waves of aliens."],
  ["Solitaire", "Cards", "Classic Klondike. Stack the suits from ace to king."],
  ["Rune Arena", "RPG", "Lead three heroes in turn-based combat."],
  ["Hex Tactics", "RPG", "Outmaneuver two enemies in a tactical skirmish."],
];
function useList(key: string) {
  const [ids, set] = useState<number[]>(() => JSON.parse(localStorage.getItem(key) ?? "[]"));
  return [
    ids,
    (next: number[]) => {
      set(next);
      localStorage.setItem(key, JSON.stringify(next));
    },
  ] as const;
}
export function App() {
  const [tab, setTab] = useState("Home");
  const [query, search] = useState("");
  const [category, filter] = useState("All");
  const [featured, show] = useState(0);
  const [favorites, save] = useList("favorites");
  const [recent, remember] = useList("recent");
  const [active, setActive] = useState<number | null>(null);
  function play(id: number) {
    remember([id, ...recent.filter((n) => n !== id)]);
    setActive(id);
  }
  const ids =
    tab === "Favorites"
      ? favorites
      : tab === "Recent"
        ? recent
        : [9, 10, 8, 1, 2, 3, 4, 5, 6, 7, 0];
  const visible = ids.filter(
    (i) =>
      (category === "All" || games[i][1] === category) &&
      games[i][0].toLowerCase().includes(query.trim().toLowerCase()),
  );
  const wrap = "mx-auto max-w-[1300px] px-4 sm:px-8 lg:px-12";
  return (
    <>
      <header className="border-b bg-card/40">
        <div className={wrap + " flex flex-wrap items-center gap-3 py-4 md:gap-7 lg:gap-12"}>
          <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
            <img src="/favicon.svg" alt="" width="36" />
            Pixelport
          </div>
          <nav className="order-last flex w-full justify-around gap-2 md:order-none md:w-auto">
            {(
              [
                ["Home", Gamepad2],
                ["Favorites", Heart],
                ["Recent", History],
              ] as const
            ).map(([name, Icon]) => (
              <Button
                key={name}
                variant="ghost"
                className={
                  "h-10 sm:px-4 " +
                  (name === tab
                    ? "bg-primary/15 text-primary dark:text-violet-400"
                    : "text-muted-foreground")
                }
                onClick={() => {
                  setTab(name);
                  filter("All");
                  search("");
                }}
              >
                <Icon className="size-[18px]" />
                {name}
              </Button>
            ))}
          </nav>
          <label className="ml-auto flex h-10 min-w-0 max-w-72 flex-1 items-center gap-2 rounded-xl border bg-muted px-3 text-sm text-muted-foreground">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search games..."
              aria-label="Search games"
              value={query}
              onChange={(e) => search(e.target.value)}
              className="w-full min-w-0 focus-visible:outline-primary"
            />
          </label>
          <Link
            to="/settings"
            aria-label="Settings"
            className="text-muted-foreground hover:text-foreground"
          >
            <Settings size={21} />
          </Link>
        </div>
      </header>
      <main className={wrap + " py-7"}>
        {tab === "Home" && !query && (
          <section className="relative isolate mb-8 flex min-h-72 items-center overflow-hidden rounded-2xl bg-black p-6 text-white w-full sm:aspect-[3.75] sm:px-11">
            <Art id={featured} wide />
            <div className="absolute inset-0 bg-linear-to-r from-[#0b0824] via-[#100829]/65 to-transparent sm:via-40% sm:to-70%" />
            <div className="relative max-w-[62%] sm:max-w-[48%]">
              <div className="flex items-center gap-2 text-xs font-bold tracking-[.17em] text-violet-300">
                <Star size={15} fill="currentColor" />
                FEATURED GAME
              </div>
              <h1 className="my-3 text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">
                {games[featured][0]}
              </h1>
              <p className="text-sm text-white/80 sm:text-base">{games[featured][2]}</p>
              <Button
                className="mt-6 h-12 gap-2 rounded-xl px-7 text-base font-bold"
                onClick={() => play(featured)}
              >
                <Play fill="currentColor" />
                Play now
              </Button>
            </div>
            <div className="absolute right-5 bottom-5 flex gap-2">
              {[ChevronLeft, ChevronRight].map((Icon, i) => (
                <Button
                  key={i ? "next" : "prev"}
                  aria-label={i ? "Next game" : "Previous game"}
                  variant="outline"
                  size="icon-lg"
                  className="rounded-full border-white/25 bg-black/45 hover:bg-black/70"
                  onClick={() => show((featured + (i ? 1 : 2)) % 3)}
                >
                  <Icon />
                </Button>
              ))}
            </div>
            <div className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 gap-2 sm:flex">
              {[0, 1, 2].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={games[n][0]}
                  onClick={() => show(n)}
                  className={
                    "h-2 rounded-full " + (n === featured ? "w-6 bg-white" : "w-2 bg-white/50")
                  }
                />
              ))}
            </div>
          </section>
        )}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            <LayoutGrid className="text-primary" />
            {query ? "Search results" : tab === "Home" ? "All games" : tab}
          </h2>
          <div className="flex flex-wrap gap-2">
            {["All", "RPG", "Cards", "Arcade", "Action", "Puzzle", "Racing", "Shooter"].map(
              (cat) => (
                <Button
                  key={cat}
                  aria-pressed={cat === category}
                  variant={cat === category ? "default" : "secondary"}
                  className={
                    "rounded-full px-4 " +
                    (cat !== category ? "bg-muted text-muted-foreground" : "")
                  }
                  onClick={() => filter(cat)}
                >
                  {cat}
                </Button>
              ),
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((i) => (
            <article
              key={i}
              className="relative overflow-hidden rounded-2xl border bg-card transition hover:-translate-y-1 hover:border-primary"
            >
              <button
                type="button"
                data-testid={i === 9 ? "rpg-launch" : i === 10 ? "hex-launch" : undefined}
                className="block w-full text-left focus-visible:outline-offset-[-4px]"
                onClick={() => play(i)}
              >
                <div className="relative aspect-video">
                  {i === 10 ? (
                    <div className="grid size-full place-items-center bg-radial from-teal-500 via-sky-900 to-slate-950 text-cyan-100">
                      <div className="relative grid size-full place-items-center">
                        <Hexagon className="absolute" size="77%" strokeWidth={0.7} />
                        <Swords className="absolute" size="38%" />
                      </div>
                    </div>
                  ) : i === 9 ? (
                    <div className="grid size-full place-items-center bg-radial from-indigo-500 via-indigo-900 to-slate-950 text-amber-200">
                      <Swords size="55%" strokeWidth={1.5} />
                    </div>
                  ) : i === 8 ? (
                    <div className="flex size-full items-center justify-center bg-radial from-emerald-500 to-emerald-950">
                      {["♣", "♥", "♠"].map((s, j) => (
                        <div
                          key={s}
                          style={{
                            transform:
                              "rotate(" +
                              (j - 1) * 17 +
                              "deg) translateY(" +
                              Math.abs(j - 1) * 10 +
                              "%)",
                          }}
                          className="relative -mx-[4%] flex h-[64%] aspect-[.7] items-center justify-center rounded-md border bg-white font-serif text-3xl text-slate-900 shadow-lg even:text-red-600 sm:text-5xl"
                        >
                          <span className="absolute top-0 left-1 text-sm">A</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Art id={i} />
                  )}
                </div>
                <div className="flex items-center justify-between p-3 sm:p-4">
                  <div>
                    <h3 className="font-bold sm:text-lg">{games[i][0]}</h3>
                    <span className="text-sm text-muted-foreground">{games[i][1]}</span>
                  </div>
                  <Play className="size-4 text-muted-foreground" fill="currentColor" />
                </div>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={"Favorite " + games[i][0]}
                aria-pressed={favorites.includes(i)}
                className="absolute top-2 right-2 rounded-full bg-black/45 text-white hover:bg-black/70 hover:text-white aria-pressed:text-pink-400"
                onClick={() =>
                  save(favorites.includes(i) ? favorites.filter((n) => n !== i) : [i, ...favorites])
                }
              >
                <Heart fill={favorites.includes(i) ? "currentColor" : "none"} />
              </Button>
            </article>
          ))}
        </div>
        {!visible.length && (
          <p className="py-16 text-center text-muted-foreground">
            {query || category !== "All"
              ? "No games match your filters."
              : tab === "Recent"
                ? "Games you play will appear here."
                : "Tap a heart to save a game here."}
          </p>
        )}
        {active === 10 ? (
          <CombatUI close={() => setActive(null)} />
        ) : active === 9 ? (
          <Battle close={() => setActive(null)} />
        ) : active === 8 ? (
          <Solitaire close={() => setActive(null)} />
        ) : (
          active !== null && (
            <Player id={active} name={games[active][0]} close={() => setActive(null)} />
          )
        )}
      </main>
    </>
  );
}
