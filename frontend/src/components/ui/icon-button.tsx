import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const iconButtonSizeVariants = cva("p-0 shrink-0", {
  variants: {
    size: {
      sm: "h-9 w-9 rounded-lg",
      default: "h-10 w-10 rounded-lg",
      lg: "h-11 w-11 rounded-xl",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export interface IconButtonProps
  extends
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label">,
    VariantProps<typeof buttonVariants> {
  "aria-label": string;
  size?: "sm" | "default" | "lg";
  isLoading?: boolean;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = "outline",
      size = "default",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={Boolean(disabled || isLoading)}
      aria-busy={isLoading || undefined}
      className={cn(
        buttonVariants({ variant }),
        iconButtonSizeVariants({ size }),
        "min-h-0 px-0 py-0",
        className
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : children}
    </button>
  )
);
IconButton.displayName = "IconButton";
