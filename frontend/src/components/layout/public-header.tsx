"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown, Globe, Leaf, Menu } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { LANGUAGE_OPTIONS, PUBLIC_NAV_ITEMS, type NavItemConfig } from "@/config/navigation";
import {
  StagePreviewModal,
  type StagePreviewAction,
} from "@/features/landing/components/stage-preview-dialog";

export interface PublicHeaderProps {
  items?: NavItemConfig[];
  showPreviewAuthPlaceholder?: boolean;
}

export function PublicHeader({
  items = PUBLIC_NAV_ITEMS,
  showPreviewAuthPlaceholder = true,
}: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [previewState, setPreviewState] = React.useState<{
    action: StagePreviewAction;
    open: boolean;
  }>({ action: "login", open: false });
  const mobileMenuId = React.useId();
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  const returnFocusTargetRef = React.useRef<HTMLElement | null>(null);

  const handleCloseMobile = React.useCallback((restoreFocus = false) => {
    setMobileOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  }, []);

  const handleMobileAuthAction = React.useCallback(
    (action: Extract<StagePreviewAction, "login" | "get-started">) => {
      setMobileOpen(false);
      returnFocusTargetRef.current = menuButtonRef.current;
      setPreviewState({ action, open: true });
    },
    []
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--brand-primary-border)] bg-[var(--brand-primary)] text-white">
      <PageContainer>
        <div className="flex min-h-16 items-center justify-between gap-3 py-2.5">
          <Link
            href="/#home"
            aria-label="EquiMeal — Equal Access. Better Nutrition."
            className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)] sm:gap-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base leading-tight font-[var(--font-heading)] font-bold tracking-tight sm:text-lg">
                EquiMeal
              </span>
              <span className="block truncate text-[11px] text-[var(--green-light)] sm:text-xs">
                Equal Access. Better Nutrition.
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
            {items.map((item) =>
              item.status === "active" && item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  className="inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  key={item.id}
                  aria-disabled="true"
                  title="Upcoming section"
                  className="inline-flex min-h-10 cursor-default items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap text-white/80"
                >
                  <span>{item.label}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                    Soon
                  </span>
                </span>
              )
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Language options (English active)"
                  className="hidden min-h-10 gap-1.5 border border-white/25 px-2.5 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] sm:inline-flex"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>EN</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Platform Language</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {LANGUAGE_OPTIONS.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    disabled={lang.status !== "active"}
                    className="justify-between"
                  >
                    <span className="flex items-center gap-2">
                      {lang.status === "active" ? (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--brand-green)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="inline-block w-3.5" aria-hidden="true" />
                      )}
                      {lang.label}
                    </span>
                    {lang.status === "active" ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="neutral">{lang.stageLabel ?? "Soon"}</Badge>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {showPreviewAuthPlaceholder ? (
              <div className="hidden items-center gap-2 md:flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    returnFocusTargetRef.current = event.currentTarget;
                    setPreviewState({ action: "login", open: true });
                  }}
                  className="min-h-10 border border-white/35 px-3.5 text-sm font-medium text-white hover:bg-white/15 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  Login
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={(event) => {
                    returnFocusTargetRef.current = event.currentTarget;
                    setPreviewState({ action: "get-started", open: true });
                  }}
                  className="min-h-10 bg-[var(--brand-accent)] px-4 text-sm font-semibold text-[var(--brand-primary)] hover:bg-[var(--green-light)] focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)]"
                >
                  Get Started
                </Button>
              </div>
            ) : null}

            <IconButton
              ref={menuButtonRef}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
              variant="ghost"
              className="min-h-11 min-w-11 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white focus-visible:ring-offset-[var(--brand-primary)] xl:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </PageContainer>

      <MobileNav
        open={mobileOpen}
        onClose={handleCloseMobile}
        items={items}
        panelId={mobileMenuId}
        onSelectAuthAction={showPreviewAuthPlaceholder ? handleMobileAuthAction : undefined}
      />

      <StagePreviewModal
        action={previewState.action}
        open={previewState.open}
        onOpenChange={(nextOpen) => {
          setPreviewState((prev) => ({ ...prev, open: nextOpen }));
        }}
        onCloseAutoFocus={(event) => {
          if (returnFocusTargetRef.current) {
            event.preventDefault();
            const target = returnFocusTargetRef.current;
            returnFocusTargetRef.current = null;
            target.focus();
          }
        }}
      />
    </header>
  );
}
