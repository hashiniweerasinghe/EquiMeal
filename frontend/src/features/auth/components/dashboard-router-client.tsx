"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/feedback/spinner";
import { useAuth } from "@/hooks/use-auth";
import { getRoleDashboardPath } from "@/lib/auth-redirect";

export function DashboardRouterClient() {
  const router = useRouter();
  const { user, isAuthenticated, isInitializing, sessionExpired } = useAuth();

  React.useEffect(() => {
    if (isInitializing) {
      return;
    }
    if (!isAuthenticated || !user) {
      const reasonQuery = sessionExpired ? "&reason=session_expired" : "";
      router.replace(`/login?redirect=${encodeURIComponent("/dashboard")}${reasonQuery}`);
      return;
    }
    router.replace(getRoleDashboardPath(user.role));
  }, [isAuthenticated, isInitializing, router, sessionExpired, user]);

  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
        <Spinner size="md" label="Loading your dashboard" />
        <span>Opening your EquiMeal workspace…</span>
      </div>
    </main>
  );
}
