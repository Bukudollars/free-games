import { Link } from "@tanstack/react-router";
import { Hexagon, Play, Settings, Swords } from "lucide-react";
import { useState } from "react";
import { CombatUI } from "./components/hex-combat";
import { Button } from "./components/ui/button";

export function App() {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <header className="flex items-center justify-between border-b py-5">
        <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <img src="/favicon.svg" alt="" width="36" />
          Pixelport
        </div>
        <Link
          to="/settings"
          className="flex items-center gap-2 rounded-md p-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <Settings size={18} /> Settings
        </Link>
      </header>
      <main className="my-8 flex flex-col-reverse items-center gap-6 rounded-3xl border bg-linear-to-tr from-card via-card to-primary/15 p-8 text-center sm:my-16 sm:flex-row sm:justify-between sm:p-14 sm:text-left">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Hex Tactics</h1>
          <p className="mt-4 max-w-sm text-muted-foreground">
            Prepare your party, take cover, and fight through waves of enemies in turn-based combat.
          </p>
          <Button
            data-testid="hex-launch"
            className="mt-7 h-12 rounded-xl px-7 text-base font-bold"
            onClick={() => setPlaying(true)}
          >
            <Play fill="currentColor" /> Play now
          </Button>
        </div>
        <div
          aria-hidden="true"
          className="relative grid size-40 shrink-0 place-items-center rounded-full bg-radial from-primary/25 to-transparent sm:size-52 lg:size-72"
        >
          <Hexagon className="absolute text-primary" size="100%" strokeWidth={0.6} />
          <Swords size="47%" strokeWidth={1.5} />
        </div>
      </main>
      {playing && <CombatUI close={() => setPlaying(false)} />}
    </div>
  );
}
