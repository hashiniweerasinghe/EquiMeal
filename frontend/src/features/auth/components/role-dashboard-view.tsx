"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Home, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_DISPLAY_NAMES, type EquiMealRole } from "@/config/navigation";
import { ProtectedRoute } from "@/features/auth/components/protected-route";
import { useAuth } from "@/hooks/use-auth";

export interface RoleDashboardViewProps {
  role: EquiMealRole;
  heading: string;
  summary: string;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "EM";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function RoleDashboardView({ role, heading, summary }: RoleDashboardViewProps) {
  const router = useRouter();
  const { user, logout, logoutAll, refreshUser } = useAuth();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshUser();
      toast.success("Account details refreshed.");
    } catch {
      toast.error("Unable to refresh account details right now.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = async (allDevices: boolean) => {
    setIsSigningOut(true);
    try {
      const result = allDevices ? await logoutAll() : await logout();
      if (!result.serverRevoked) {
        toast.warning(
          "Signed out in this browser, but server revocation could not be confirmed due to a network error."
        );
      } else {
        toast.success(allDevices ? "Signed out across all active sessions." : "Signed out safely.");
      }
      router.replace("/login?reason=logged_out");
    } finally {
      setIsSigningOut(false);
    }
  };

  const roleLabel = ROLE_DISPLAY_NAMES[role];

  return (
    <ProtectedRoute allowedRoles={[role]} requireOperationalApproval={true}>
      <main
        id="main-content"
        className="min-h-screen bg-[var(--background)] px-3 py-4 sm:px-6 sm:py-6"
      >
        <div className="mx-auto max-w-7xl">
          <DashboardShell
            role={role}
            title={roleLabel}
            breadcrumbs={[{ label: "Home", href: "/" }, { label: roleLabel }]}
            userName={user?.fullName ?? "EquiMeal User"}
            userFallback={user ? getInitials(user.fullName) : "EM"}
            headerActions={
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/">
                    <Home className="h-3.5 w-3.5" aria-hidden="true" />
                    Home
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" size="sm" disabled={isSigningOut}>
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Session
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Account Session</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled={isRefreshing} onSelect={() => void handleRefresh()}>
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Refresh Status
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={isSigningOut}
                      onSelect={() => void handleSignOut(false)}
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={isSigningOut}
                      onSelect={() => void handleSignOut(true)}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out All Devices
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            }
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success">Authenticated Workspace</Badge>
                  <Badge variant="neutral">{role}</Badge>
                </div>
                <h1 className="text-2xl font-[var(--font-heading)] font-bold text-[var(--text-primary)] sm:text-3xl">
                  {heading}
                </h1>
                <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  {summary}
                </p>
              </div>

              <Alert variant="info">
                <AlertTitle>Role workspace initialized (Authentication stage complete)</AlertTitle>
                <AlertDescription>
                  Your account session and role permissions are active. Operational workflows for
                  food donations, requests, matching, deliveries, and governance consoles will
                  appear here as Stage 03+ domain modules are implemented.
                </AlertDescription>
              </Alert>

              {user ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Authenticated Account Summary</CardTitle>
                    <CardDescription>
                      Live profile status synchronized from your EquiMeal session.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">
                          Full Name
                        </dt>
                        <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                          {user.fullName}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">Email</dt>
                        <dd className="mt-1 font-medium break-all text-[var(--text-primary)]">
                          {user.email}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">Role</dt>
                        <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                          {roleLabel} ({user.role})
                        </dd>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">
                          Account Status
                        </dt>
                        <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {user.status}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">
                          Approval Status
                        </dt>
                        <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                          {user.approvalStatus}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <dt className="text-xs font-medium text-[var(--text-secondary)]">
                          Preferred Locale
                        </dt>
                        <dd className="mt-1 font-medium text-[var(--text-primary)]">
                          {user.preferredLocale}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap gap-3 border-t border-[var(--border)] pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isRefreshing}
                        loadingText="Refreshing…"
                        onClick={() => void handleRefresh()}
                      >
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        Refresh Account Status
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSigningOut}
                        onClick={() => void handleSignOut(false)}
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign Out
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isSigningOut}
                        onClick={() => void handleSignOut(true)}
                      >
                        Sign Out All Devices
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </DashboardShell>
        </div>
      </main>
    </ProtectedRoute>
  );
}
