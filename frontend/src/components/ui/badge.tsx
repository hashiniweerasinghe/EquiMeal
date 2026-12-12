import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        success: "bg-[var(--green-light)] text-[var(--brand-primary)]",
        warning: "bg-[var(--warning-light)] text-[var(--warning-foreground)]",
        error: "bg-[var(--error-light)] text-[var(--error-foreground)]",
        info: "bg-[var(--info-light)] text-[var(--info-foreground)]",
        neutral: "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
        accent: "bg-[var(--brand-accent)] text-[var(--brand-primary)]",
        amber: "bg-[var(--brand-secondary)] text-[var(--text-primary)]",
        amberSoft:
          "border border-[var(--amber-border)] bg-[var(--amber-light)] text-[var(--amber-foreground)]",
        outline: "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
