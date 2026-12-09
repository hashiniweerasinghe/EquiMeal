import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { PublicHeader } from "@/components/layout/public-header";
import { ROLE_DISPLAY_NAMES, ROLE_NAVIGATION_CONFIG, type EquiMealRole } from "@/config/navigation";
import { DevStatusView } from "@/features/health/components/dev-status-view";
import * as healthService from "@/services/health.service";

describe("Layout navigation and health verification view", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  it("opens and closes MobileNav via PublicHeader menu button and Escape", async () => {
    const user = userEvent.setup();
    render(<PublicHeader />);

    const openBtn = screen.getByRole("button", { name: "Open navigation menu" });
    await user.click(openBtn);

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(dialog).toBeInTheDocument();
    expect(openBtn).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
  });

  it("renders DashboardSidebar navigation items for all 5 roles", () => {
    const roles: EquiMealRole[] = ["DONOR", "BENEFICIARY", "NGO", "VOLUNTEER", "ADMIN"];

    for (const role of roles) {
      const { unmount } = render(<DashboardSidebar role={role} className="!block" />);
      expect(screen.getByText(ROLE_DISPLAY_NAMES[role])).toBeInTheDocument();
      for (const item of ROLE_NAVIGATION_CONFIG[role]) {
        expect(screen.getByText(item.label)).toBeInTheDocument();
      }
      unmount();
    }
  });

  it("displays live backend and database UP status on DevStatusView", async () => {
    vi.spyOn(healthService, "fetchHealthStatus").mockResolvedValueOnce({
      application: "EquiMeal",
      tagline: "Equal Access. Better Nutrition.",
      phase: "Phase 02 - Project Initialization and Environment Setup",
      status: "UP",
      database: "UP",
      timestamp: "2026-12-09T10:00:00Z",
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <DevStatusView />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText("Connected (UP)")).toHaveLength(2);
    });
    expect(screen.getByText("JDBC connection validated by Spring Boot.")).toBeInTheDocument();
  });

  it("displays ErrorState and retries when DevStatusView fails to connect", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(healthService, "fetchHealthStatus")
      .mockRejectedValueOnce(new Error("Backend unreachable"))
      .mockResolvedValueOnce({
        application: "EquiMeal",
        tagline: "Equal Access. Better Nutrition.",
        phase: "Phase 02 - Project Initialization and Environment Setup",
        status: "UP",
        database: "UP",
        timestamp: "2026-12-09T10:00:00Z",
      });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <DevStatusView />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Backend Connectivity Error")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(screen.getAllByText("Connected (UP)")).toHaveLength(2);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
