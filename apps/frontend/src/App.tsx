import { SystemStatus } from "@/components/system-status";

export function App() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl space-y-8 p-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">TypeScript Full Stack</h1>
          <p className="text-muted-foreground">Agentic development environment</p>
        </header>

        <SystemStatus />
      </div>
    </main>
  );
}
