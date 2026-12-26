import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 p-4">
          <span className="font-semibold">TS Full Stack</span>

          <Link
            to="/"
            activeProps={{
              className: "font-semibold text-primary",
            }}
            activeOptions={{ exact: true }}
          >
            Dashboard
          </Link>

          <Link
            to="/settings"
            activeProps={{
              className: "font-semibold text-primary",
            }}
          >
            Settings
          </Link>
        </nav>
      </header>

      <Outlet />

      {import.meta.env.DEV && <TanStackRouterDevtools position="bottom-right" />}
    </div>
  );
}
