import * as React from "react";
import { cn } from "@/lib/utils";

export interface SectionContainerProps extends React.HTMLAttributes<HTMLElement> {
  spacing?: "sm" | "md" | "lg";
}

const spacingClasses = {
  sm: "py-6 sm:py-8",
  md: "py-10 sm:py-14",
  lg: "py-12 sm:py-16 lg:py-20",
};

export function SectionContainer({
  spacing = "md",
  className,
  children,
  ...props
}: SectionContainerProps) {
  return (
    <section className={cn(spacingClasses[spacing], className)} {...props}>
      {children}
    </section>
  );
}
