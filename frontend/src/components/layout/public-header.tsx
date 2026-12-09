"use client";

import * as React from "react";
import Link from "next/link";
import { Leaf, Menu } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import { PUBLIC_NAV_ITEMS, type NavItemConfig } from "@/config/navigation";

export interface PublicHeaderProps {
  items?: NavItemConfig[];
  showPreviewAuthPlaceholder?: boolean;
}

export function PublicHeader({
  items = PUBLIC_NAV_ITEMS,
  showPreviewAuthPlaceholder = true,
}: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const mobileMenuId = React.useId();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--brand-primary-border)] bg-[var(--brand-primary)] text-white">
      <PageContainer>
        <div className="flex min-h-16 items-center justify-between gap-4 py-2.5">
          <Link href="/" className="flex items-center gap-3 rounded-lg focus-visible:ring-offset-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg leading-tight font-[var(--font-heading)] font-bold tracking-tight">
                EquiMeal
              </span>
              <span className="block text-xs text-[var(--green-light)]">
                Equal Access. Better Nutrition.
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {items.map((item) =>
              item.status === "active" && item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  className="inline-flex min-h-10 items-center rounded-lg px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  key={item.id}
                  aria-disabled="true"
                  className="inline-flex min-h-10 cursor-default items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white/75"
                >
                  <span>{item.label}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                    Soon
                  </span>
                </span>
              )
            )}
          </nav>

          <div className="flex items-center gap-2">
            {showPreviewAuthPlaceholder ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Badge variant="accent">Auth in Stage 02</Badge>
              </div>
            ) : null}

            <IconButton
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
              variant="ghost"
              className="text-white hover:bg-white/15 hover:text-white lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </PageContainer>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        items={items}
        panelId={mobileMenuId}
      />
    </header>
  );
}
