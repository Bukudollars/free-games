import { createFileRoute, Link } from "@tanstack/react-router";
import { SystemStatus } from "@/components/system-status";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/settings")({ component: Settings });
function Settings() {
  const light = localStorage.theme === "light";
  return (
    <main className="mx-auto max-w-5xl space-y-7 p-6">
      <Link to="/">← Dashboard</Link>
      <h1 className="text-3xl font-bold">Settings</h1>
      <Button
        onClick={() => {
          localStorage.theme = light ? "dark" : "light";
          location.reload();
        }}
      >
        Switch to {light ? "dark" : "light"} theme
      </Button>
      <SystemStatus />
    </main>
  );
}
