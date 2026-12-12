"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/layout/breadcrumbs";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import { ROLE_DISPLAY_NAMES, type EquiMealRole } from "@/config/navigation";
import { cn } from "@/lib/utils";

export interface DashboardShellProps {
  role: EquiMealRole;
  title: string;
  breadcrumbs: BreadcrumbItem[];
  userName?: string;
  userFallback?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DashboardShell({
  role,
  title,
  breadcrumbs,
  userName = "Preview User",
  userFallback = "EM",
  headerActions,
  children,
  className,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div
      className={cn(
        "flex min-h-[540px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-[var(--shadow-sm)]",
        className
      )}
    >
      <DashboardSidebar
        role={role}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <IconButton
              aria-label="Open dashboard menu"
              aria-expanded={sidebarOpen}
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <div className="min-w-0">
              <Breadcrumbs items={breadcrumbs} />
              <h3 className="mt-0.5 truncate text-base font-bold text-[var(--text-primary)]">
                {title}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {headerActions}
            <Badge variant="success">{ROLE_DISPLAY_NAMES[role]}</Badge>
            <Avatar alt={userName} fallback={userFallback} size="sm" />
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
