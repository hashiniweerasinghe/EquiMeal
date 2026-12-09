import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const alertVariants = cva("flex items-start gap-3 rounded-2xl border p-4 text-sm", {
  variants: {
    variant: {
      info: "border-[var(--info-border)] bg-[var(--info-light)] text-[var(--info-foreground)]",
      success:
        "border-[var(--success-border)] bg-[var(--success-light)] text-[var(--success-foreground)]",
      warning:
        "border-[var(--warning-border)] bg-[var(--warning-light)] text-[var(--warning-foreground)]",
      error: "border-[var(--error-border)] bg-[var(--error-light)] text-[var(--error-foreground)]",
    },
  },
  defaultVariants: {
    variant: "info",
  },
});

const variantIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {
  hideIcon?: boolean;
}

export function Alert({
  className,
  variant = "info",
  hideIcon = false,
  children,
  ...props
}: AlertProps) {
  const Icon = variantIcons[variant ?? "info"];
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div role={role} className={cn(alertVariants({ variant }), className)} {...props}>
      {!hideIcon ? <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> : null}
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h4 className={cn("leading-snug font-semibold", className)} {...props} />;
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed", className)} {...props} />;
}
