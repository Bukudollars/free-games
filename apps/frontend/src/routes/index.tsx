import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { App } from "@/App";

export const Route = createFileRoute("/")({
  component: () => (
    <App
      settings={
        <Link
          to="/settings"
          className="flex items-center gap-2 rounded-md p-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <Settings size={18} /> Settings
        </Link>
      }
    />
  ),
});
