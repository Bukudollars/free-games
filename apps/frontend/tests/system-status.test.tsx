import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SystemStatus } from "@/components/system-status";
import { getHealth, getReadiness } from "@/lib/health";

vi.mock("@/lib/health", () => ({
  getHealth: vi.fn(),
  getReadiness: vi.fn(),
}));

function renderStatus() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <SystemStatus />
    </QueryClientProvider>,
  );
}

describe("SystemStatus", () => {
  beforeEach(() => {
    vi.mocked(getHealth).mockResolvedValue({
      status: "ok",
      service: "backend",
      timestamp: "2026-12-25T00:00:00.000Z",
    });

    vi.mocked(getReadiness).mockResolvedValue({
      status: "ok",
      service: "backend",
      database: "connected",
      timestamp: "2026-12-25T00:00:00.000Z",
    });
  });

  it("renders the system status heading", () => {
    renderStatus();

    expect(screen.getByRole("heading", { name: "System Status" })).toBeInTheDocument();
  });

  it("renders all three service cards", () => {
    renderStatus();

    expect(screen.getByText("Frontend")).toBeInTheDocument();
    expect(screen.getByText("Backend")).toBeInTheDocument();
    expect(screen.getByText("Database")).toBeInTheDocument();
  });

  it("reports all services online when healthy", async () => {
    renderStatus();

    await waitFor(() => {
      expect(screen.getAllByText("online")).toHaveLength(3);
    });
  });

  it("reports database offline when readiness fails", async () => {
    vi.mocked(getReadiness).mockRejectedValue(new Error("Database unavailable"));

    renderStatus();

    await waitFor(() => {
      expect(screen.getByText("offline")).toBeInTheDocument();
      expect(screen.getAllByText("online")).toHaveLength(2);
    });

    const databaseCard = screen.getByText("Database").closest('[data-slot="card"]');

    expect(databaseCard).not.toBeNull();

    if (!databaseCard) {
      throw new Error("Database card not found");
    }

    expect(within(databaseCard as HTMLElement).getByText("offline")).toBeInTheDocument();
  });

  it("refreshes both API queries", async () => {
    const user = userEvent.setup();

    renderStatus();

    await waitFor(() => {
      expect(screen.getAllByText("online")).toHaveLength(3);
    });

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    await waitFor(() => {
      expect(getHealth).toHaveBeenCalledTimes(2);
      expect(getReadiness).toHaveBeenCalledTimes(2);
    });
  });
});
