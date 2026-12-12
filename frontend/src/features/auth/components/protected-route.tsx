"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Skeleton } from "@/components/feedback/skeleton";
import { Spinner } from "@/components/feedback/spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_DISPLAY_NAMES, type EquiMealRole } from "@/config/navigation";
import { PendingApprovalView } from "@/features/auth/components/pending-approval-view";
import { useAuth } from "@/hooks/use-auth";
import { getRoleDashboardPath } from "@/lib/auth-redirect";

export interface ProtectedRouteProps {
  allowedRoles?: readonly EquiMealRole[];
  requireOperationalApproval?: boolean;
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  requireOperationalApproval = true,
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    isAuthenticated,
    isInitializing,
    sessionExpired,
    explicitLogout,
    logout,
    logoutAll,
    refreshUser,
  } = useAuth();

  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  React.useEffect(() => {
    if (!isInitializing && !isAuthenticated) {
      if (explicitLogout) {
        router.replace("/login?reason=logged_out");
        return;
      }
      const reasonQuery = sessionExpired ? "&reason=session_expired" : "";
      router.replace(
        `/login?redirect=${encodeURIComponent(pathname || "/dashboard")}${reasonQuery}`
      );
    }
  }, [explicitLogout, isAuthenticated, isInitializing, pathname, router, sessionExpired]);

  const handleRefreshStatus = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await refreshUser();
      if (fresh?.operationallyApproved) {
        toast.success("Account verification status updated.");
      } else {
        toast.info("Your verification status is still pending review.");
      }
    } catch {
      toast.error("Unable to refresh account status right now.");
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
        toast.success(allDevices ? "Signed out across all active sessions." : "Signed out.");
      }
      router.replace("/login?reason=logged_out");
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isInitializing) {
    return (
      <main id="main-content" className="min-h-screen bg-[var(--background)] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex items-center gap-3">
            <Spinner size="md" label="Verifying your EquiMeal session" />
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Verifying your EquiMeal session…
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <main id="main-content" className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
          <Spinner size="sm" label="Redirecting to sign in" />
          <span>Redirecting to sign in…</span>
        </div>
      </main>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <main id="main-content" className="min-h-screen bg-[var(--background)] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-xl">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--error-light)] text-[var(--error)]">
                  <ShieldOff className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-xl">Access Denied</CardTitle>
                  <CardDescription>Signed in as {ROLE_DISPLAY_NAMES[user.role]}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="error">
                <AlertTitle>Role permission required</AlertTitle>
                <AlertDescription>
                  You do not have permission to open this role workspace with your current EquiMeal
                  account.
                </AlertDescription>
              </Alert>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href={getRoleDashboardPath(user.role)}>Go to My Dashboard</Link>
                </Button>
                <Button type="button" variant="outline" asChild>
                  <Link href="/">Return to Home</Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isSigningOut}
                  onClick={() => void handleSignOut(false)}
                >
                  Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  if (user.status !== "ACTIVE") {
    return (
      <main id="main-content" className="min-h-screen bg-[var(--background)] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-xl">
          <Card>
            <CardHeader>
              <CardTitle>Account Access Restricted</CardTitle>
              <CardDescription>Current account status: {user.status}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="warning">
                <AlertTitle>Account is not currently active</AlertTitle>
                <AlertDescription>
                  Operational features cannot be accessed while this account status is {user.status}
                  .
                </AlertDescription>
              </Alert>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSigningOut}
                  onClick={() => void handleSignOut(false)}
                >
                  Sign Out
                </Button>
                <Button type="button" variant="ghost" asChild>
                  <Link href="/">Return to Home</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  if (
    requireOperationalApproval &&
    (user.role === "NGO" || user.role === "VOLUNTEER") &&
    !user.operationallyApproved
  ) {
    return (
      <PendingApprovalView
        user={user}
        onRefreshStatus={handleRefreshStatus}
        onLogout={() => handleSignOut(false)}
        onLogoutAll={() => handleSignOut(true)}
        isRefreshing={isRefreshing}
        isSigningOut={isSigningOut}
      />
    );
  }

  return <>{children}</>;
}
