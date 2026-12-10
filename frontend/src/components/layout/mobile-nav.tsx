"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Globe, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { LANGUAGE_OPTIONS, type NavItemConfig } from "@/config/navigation";
import { type StagePreviewAction } from "@/features/landing/components/stage-preview-dialog";

export interface MobileNavProps {
  open: boolean;
  onClose: (restoreFocus?: boolean) => void;
  items: NavItemConfig[];
  panelId: string;
  onSelectAuthAction?: (action: Extract<StagePreviewAction, "login" | "get-started">) => void;
}

export function MobileNav({ open, onClose, items, panelId, onSelectAuthAction }: MobileNavProps) {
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
        className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--text-primary)] shadow-[var(--shadow-md)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div className="min-w-0">
            <p className="text-base font-[var(--font-heading)] font-bold text-[var(--brand-primary)]">
              EquiMeal
            </p>
            <p className="text-xs text-[var(--text-secondary)]">Equal Access. Better Nutrition.</p>
          </div>
          <IconButton
            ref={closeButtonRef}
            aria-label="Close navigation menu"
            variant="ghost"
            size="sm"
            onClick={() => onClose(true)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>

        <nav aria-label="Mobile primary navigation" className="mt-4 flex-1 space-y-1.5">
          {items.map((item) =>
            item.status === "active" && item.href ? (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => onClose(false)}
                className="flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--green-light)] hover:text-[var(--brand-primary)]"
              >
                <span>{item.label}</span>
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

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              Language Preview
            </p>
            <ul className="space-y-1">
              {LANGUAGE_OPTIONS.map((lang) => (
                <li
                  key={lang.code}
                  className="flex min-h-10 items-center justify-between rounded-lg px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                >
                  <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                    {lang.status === "active" ? (
                      <Check className="h-3.5 w-3.5 text-[var(--brand-green)]" aria-hidden="true" />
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

        <div className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4">
          {onSelectAuthAction ? (
            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => onSelectAuthAction("login")}
              >
                Login
              </Button>
              <Button
                type="button"
                variant="default"
                className="min-h-11 w-full"
                onClick={() => onSelectAuthAction("get-started")}
              >
                Get Started
              </Button>
            </div>
          ) : null}
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Authentication and role dashboards are scheduled for Stage 02.
          </p>
        </div>
      </div>
    </div>
  );
}
