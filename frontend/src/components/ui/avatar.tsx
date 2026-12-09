"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const avatarVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--green-light)] font-semibold text-[var(--brand-primary)] select-none",
  {
    variants: {
      size: {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-12 w-12 text-base",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
);

export interface AvatarProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof avatarVariants> {
  src?: string;
  alt: string;
  fallback: string;
}

export function Avatar({ src, alt, fallback, size, className, ...props }: AvatarProps) {
  const [imageError, setImageError] = React.useState(false);
  const showImage = Boolean(src && !imageError);

  return (
    <span className={cn(avatarVariants({ size }), className)} {...props}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setImageError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-label={alt}>{fallback.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}
