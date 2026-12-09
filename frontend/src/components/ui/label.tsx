import * as React from "react";
import { cn } from "@/lib/utils";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required = false, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1 text-sm leading-snug font-medium text-[var(--text-primary)] peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      {required ? (
        <span className="text-[var(--error)]" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )
);
Label.displayName = "Label";
