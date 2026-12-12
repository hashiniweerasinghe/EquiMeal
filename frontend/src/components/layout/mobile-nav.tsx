"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Globe, LayoutDashboard, Leaf, LogOut, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { LANGUAGE_OPTIONS, ROLE_DISPLAY_NAMES, type NavItemConfig } from "@/config/navigation";
import { getRoleDashboardPath } from "@/lib/auth-redirect";
import type { CurrentUser } from "@/types/auth";

export interface MobileNavProps {
  open: boolean;
  onClose: (restoreFocus?: boolean) => void;
  items: NavItemConfig[];
  panelId: string;
  showAuthActions?: boolean;
  user?: CurrentUser | null;
  onSignOut?: (allDevices: boolean) => void;
  isSigningOut?: boolean;
}

export function MobileNav({
  open,
  onClose,
  items,
  panelId,
  showAuthActions = true,
  user = null,
  onSignOut,
  isSigningOut = false,
}: MobileNavProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose(true);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusables.length === 0) {
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 xl:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-[#172b23]/50 backdrop-blur-[2px]"
        onClick={() => onClose(true)}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        id={panelId}
        className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)]"
      >
        <div className="relative overflow-hidden bg-[image:var(--gradient-forest)] px-5 py-4 text-white">
          <div
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[var(--brand-secondary)]/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-xs">
                <Leaf className="h-4.5 w-4.5 text-[var(--brand-accent)]" aria-hidden="true" />
                <span
                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--brand-secondary)] ring-2 ring-[var(--brand-primary)]"
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="text-base font-[var(--font-heading)] font-bold text-white">
                  EquiMeal
                </p>
                <p className="text-[11px] text-[var(--green-light)]">
                  Equal Access. Better Nutrition.
                </p>
              </div>
            </div>
            <IconButton
              ref={closeButtonRef}
              aria-label="Close navigation menu"
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/15 hover:text-white focus-visible:ring-[var(--brand-accent)]"
              onClick={() => onClose(true)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <nav aria-label="Mobile primary navigation" className="flex-1 space-y-1.5">
            {items.map((item) =>
              item.status === "active" && item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => onClose(false)}
                  className="flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--green-light)]/70 hover:text-[var(--brand-primary)]"
                >
                  <span>{item.label}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--brand-secondary)]/80"
                    aria-hidden="true"
                  />
                </Link>
              ) : (
                <div
                  key={item.id}
                  aria-disabled="true"
                  className="flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)]"
                >
                  <span>{item.label}</span>
                  <Badge variant="neutral">Upcoming</Badge>
                </div>
              )
            )}

            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3">
              <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                <Globe className="h-3.5 w-3.5 text-[var(--brand-green)]" aria-hidden="true" />
                Language Preview
              </p>
              <ul className="space-y-1">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <li
                    key={lang.code}
                    className="flex min-h-9 items-center justify-between rounded-lg px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                  >
                    <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                      {lang.status === "active" ? (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--brand-green)]"
                          aria-hidden="true"
                        />
                      ) : null}
                      {lang.label}
                    </span>
                    {lang.status === "active" ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="neutral">{lang.stageLabel ?? "Soon"}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {showAuthActions ? (
            <div className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4">
              {user ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {user.fullName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {ROLE_DISPLAY_NAMES[user.role]}
                    </p>
                  </div>
                  <Button
                    asChild
                    className="min-h-11 w-full bg-[image:var(--gradient-forest)] shadow-[var(--shadow-sm)]"
                  >
                    <Link href={getRoleDashboardPath(user.role)} onClick={() => onClose(false)}>
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      Dashboard
                    </Link>
                  </Button>
                  {onSignOut ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full"
                      disabled={isSigningOut}
                      onClick={() => {
                        onClose(false);
                        onSignOut(false);
                      }}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign Out
                    </Button>
                  ) : null}
                </div>
              ) : (
                <div className="grid gap-2">
                  <Button asChild variant="outline" className="min-h-11 w-full">
                    <Link href="/login" onClick={() => onClose(false)}>
                      Login
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="default"
                    className="min-h-11 w-full border border-[var(--amber-border)] bg-[image:var(--gradient-golden-amber)] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-sm)] hover:brightness-95"
                  >
                    <Link href="/register" onClick={() => onClose(false)}>
                      Get Started
                    </Link>
                  </Button>
                </div>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Public accounts support Donors, Beneficiaries, NGOs, and Volunteers.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
