import * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-24 w-full rounded-lg border border-[var(--control-border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors placeholder:text-[var(--text-muted)] focus-visible:border-[var(--brand-green)] focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60 aria-[invalid=true]:border-[var(--error)] aria-[invalid=true]:focus-visible:ring-[var(--error)]",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
