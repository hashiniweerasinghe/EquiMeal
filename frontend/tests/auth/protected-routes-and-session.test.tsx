import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PublicHeader } from "@/components/layout/public-header";
import { AuthProvider } from "@/components/providers/auth-provider";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";
import { closeAuthSyncChannelForTests } from "@/lib/auth-sync";
import { authKeys } from "@/services/auth-query-keys";
import * as authService from "@/services/auth.service";
import type { CurrentUser } from "@/types/auth";

const replaceMock = vi.fn();
const pushMock = vi.fn();
let mockPathname = "/dashboard/donor";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
  }),
  usePathname: () => mockPathname,
}));

const DONOR_USER: CurrentUser = {
  userId: "user-1",
  email: "donor@example.com",
  fullName: "Kamal Perera",
  firstName: "Kamal",
  lastName: "Perera",
  role: "DONOR",
  status: "ACTIVE",
  emailVerified: true,
  approvalStatus: "VERIFIED",
  operationallyApproved: true,
  preferredLocale: "EN",
};

const PENDING_NGO_USER: CurrentUser = {
  userId: "user-2",
  email: "ngo@example.com",
  fullName: "Nimali Silva",
  firstName: "Nimali",
  lastName: "Silva",
  role: "NGO",
  status: "ACTIVE",
  emailVerified: true,
  approvalStatus: "PENDING",
  operationallyApproved: false,
  preferredLocale: "EN",
};

describe("Protected Routes, Role Enforcement, Pending Approval & Cross-Tab Logout Sync", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replaceMock.mockReset();
    pushMock.mockReset();
    mockPathname = "/dashboard/donor";
    closeAuthSyncChannelForTests();
  });

  it("redirects unauthenticated visitors to login with safe internal redirect parameter", async () => {
    vi.spyOn(authService, "performCoordinatedRefresh").mockResolvedValueOnce(null);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RoleDashboardView role="DONOR" heading="Donor Workspace" summary="Donor summary" />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/login?redirect=%2Fdashboard%2Fdonor");
    });
    expect(screen.queryByText("Donor Workspace")).not.toBeInTheDocument();
  });

  it("denies access cleanly when DONOR attempts to visit ADMIN dashboard", async () => {
    mockPathname = "/dashboard/admin";
    vi.spyOn(authService, "performCoordinatedRefresh").mockResolvedValueOnce({
      tokenType: "Bearer",
      accessToken: "jwt-donor",
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
      expiresIn: 900,
      user: DONOR_USER,
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RoleDashboardView role="ADMIN" heading="Admin Workspace" summary="Admin summary" />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Access Denied" })).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: "Go to My Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard/donor"
    );
    expect(screen.queryByText("Admin Workspace")).not.toBeInTheDocument();
  });

  it("blocks pending NGO user with PendingApprovalView until refreshed approval completes", async () => {
    const user = userEvent.setup();
    mockPathname = "/dashboard/ngo";
    vi.spyOn(authService, "performCoordinatedRefresh").mockResolvedValueOnce({
      tokenType: "Bearer",
      accessToken: "jwt-ngo",
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
      expiresIn: 900,
      user: PENDING_NGO_USER,
    });
    const getMeSpy = vi.spyOn(authService, "getCurrentUser").mockResolvedValueOnce({
      ...PENDING_NGO_USER,
      approvalStatus: "VERIFIED",
      operationallyApproved: true,
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RoleDashboardView role="NGO" heading="NGO Partner Workspace" summary="NGO ready" />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/NGO \/ Organization Verification Pending/i)).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: "NGO Partner Workspace" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Refresh Approval Status" }));

    await waitFor(() => {
      expect(getMeSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("heading", { name: "NGO Partner Workspace" })).toBeInTheDocument();
    });
  });

  it("clears React auth state and query cache on BroadcastChannel LOGOUT and switches PublicHeader cleanly", async () => {
    const listeners: Array<(ev: MessageEvent) => void> = [];
    class MockBroadcastChannel {
      name: string;
      constructor(name: string) {
        this.name = name;
      }
      addEventListener(_type: string, fn: (ev: MessageEvent) => void) {
        listeners.push(fn);
      }
      removeEventListener() {}
      postMessage() {}
      close() {}
    }
    vi.stubGlobal("BroadcastChannel", MockBroadcastChannel);

    vi.spyOn(authService, "performCoordinatedRefresh").mockResolvedValueOnce({
      tokenType: "Bearer",
      accessToken: "jwt-donor",
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
      expiresIn: 900,
      user: DONOR_USER,
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <PublicHeader />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
        "href",
        "/dashboard/donor"
      );
    });
    expect(queryClient.getQueryData(authKeys.me())).toEqual(DONOR_USER);

    act(() => {
      for (const listener of listeners) {
        listener(
          new MessageEvent("message", {
            data: { type: "LOGOUT", sourceId: "other-tab", timestamp: Date.now() },
          })
        );
      }
    });

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
      expect(queryClient.getQueryData(authKeys.me())).toBeUndefined();
    });
  });

  it("does not trigger uncoordinated cross-tab /refresh on SESSION_UPDATED when Web Locks API is unavailable", async () => {
    Object.defineProperty(navigator, "locks", {
      value: undefined,
      configurable: true,
    });

    const listeners: Array<(ev: MessageEvent) => void> = [];
    class MockBroadcastChannel {
      addEventListener(_type: string, fn: (ev: MessageEvent) => void) {
        listeners.push(fn);
      }
      removeEventListener() {}
      postMessage() {}
      close() {}
    }
    vi.stubGlobal("BroadcastChannel", MockBroadcastChannel);

    const refreshSpy = vi
      .spyOn(authService, "performCoordinatedRefresh")
      .mockResolvedValueOnce(null);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <PublicHeader />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    });

    act(() => {
      for (const listener of listeners) {
        listener(
          new MessageEvent("message", {
            data: { type: "SESSION_UPDATED", sourceId: "other-tab", timestamp: Date.now() },
          })
        );
      }
    });

    await new Promise((r) => setTimeout(r, 50));
    expect(refreshSpy).toHaveBeenCalledTimes(1);
  });
});
