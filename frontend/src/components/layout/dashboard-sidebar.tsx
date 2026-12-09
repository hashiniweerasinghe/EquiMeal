"use client";

import {
  Apple,
  BarChart3,
  Bell,
  ClipboardList,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Leaf,
  MapPin,
  PackagePlus,
  Settings,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import {
  ROLE_DISPLAY_NAMES,
  ROLE_NAVIGATION_CONFIG,
  type EquiMealRole,
  type NavIconKey,
  type NavItemConfig,
} from "@/config/navigation";
import { cn } from "@/lib/utils";

const iconMap: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  home: Home,
  heartHandshake: HeartHandshake,
  mapPin: MapPin,
  apple: Apple,
  shieldCheck: ShieldCheck,
  layoutDashboard: LayoutDashboard,
  packagePlus: PackagePlus,
  clipboardList: ClipboardList,
  sparkles: Sparkles,
  truck: Truck,
  users: Users,
  barChart: BarChart3,
  bell: Bell,
  settings: Settings,
};

export interface DashboardSidebarProps {
  role: EquiMealRole;
  activeItemId?: string;
  items?: NavItemConfig[];
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  className?: string;
}

function SidebarContent({
  role,
  activeItemId,
  items,
  onMobileClose,
}: {
  role: EquiMealRole;
  activeItemId?: string;
  items: NavItemConfig[];
  onMobileClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-[var(--brand-primary)] text-white">
      <div className="flex items-center justify-between border-b border-[var(--brand-primary-border)] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-base leading-tight font-[var(--font-heading)] font-bold">EquiMeal</p>
            <p className="truncate text-xs text-[var(--green-light)]">{ROLE_DISPLAY_NAMES[role]}</p>
          </div>
        </div>
        {onMobileClose ? (
          <IconButton
            aria-label="Close sidebar navigation"
            variant="ghost"
            size="sm"
            onClick={onMobileClose}
            className="text-white hover:bg-white/15 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>

      <nav aria-label={`${ROLE_DISPLAY_NAMES[role]} navigation`} className="flex-1 space-y-1 p-3">
        {items.map((item, index) => {
          const Icon = iconMap[item.icon];
          const isActive = activeItemId ? item.id === activeItemId : index === 0;
          return (
            <div
              key={item.id}
              aria-disabled="true"
              className={cn(
                "flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-white/15 text-white" : "text-[var(--green-light)]/90"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                Preview
              </span>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[var(--brand-primary-border)] p-4">
        <Badge variant="accent">Role Shell Preview</Badge>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  role,
  activeItemId,
  items = ROLE_NAVIGATION_CONFIG[role],
  mobileOpen = false,
  onMobileClose,
  className,
}: DashboardSidebarProps) {
  return (
    <>
      <aside className={cn("hidden w-64 shrink-0 lg:block", className)}>
        <SidebarContent role={role} activeItemId={activeItemId} items={items} />
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard sidebar"
        >
          <div
            className="fixed inset-0 bg-[#172b23]/50"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-64 shadow-[var(--shadow-md)]">
            <SidebarContent
              role={role}
              activeItemId={activeItemId}
              items={items}
              onMobileClose={onMobileClose}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}
