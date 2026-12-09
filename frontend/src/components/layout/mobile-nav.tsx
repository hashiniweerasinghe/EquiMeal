"use client";

import * as React from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import { type NavItemConfig } from "@/config/navigation";

export interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  items: NavItemConfig[];
  panelId: string;
}

export function MobileNav({ open, onClose, items, panelId }: MobileNavProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-[#172b23]/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        id={panelId}
        className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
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
            onClick={onClose}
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
                onClick={onClose}
                className="flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--green-light)] hover:text-[var(--brand-primary)]"
              >
                <span>{item.label}</span>
              </Link>
            ) : (
              <div
                key={item.id}
                aria-disabled="true"
                className="flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] opacity-80"
              >
                <span>{item.label}</span>
                <Badge variant="neutral">Coming soon</Badge>
              </div>
            )
          )}
        </nav>

        <div className="border-t border-[var(--border)] pt-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Authentication and role dashboards will be enabled in Stage 02.
          </p>
        </div>
      </div>
    </div>
  );
}
