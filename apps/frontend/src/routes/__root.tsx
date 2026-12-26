import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useState } from "react";
export const Route = createRootRoute({ component: RootLayout });
function RootLayout() {
  const [light] = useState(localStorage.theme === "light");
  return (
    <div className={light ? "" : "dark"}>
      <div className="min-h-screen bg-background text-foreground">
        <Outlet />
        {import.meta.env.DEV && location.search.includes("devtools") && <TanStackRouterDevtools />}
      </div>
    </div>
  );
}
