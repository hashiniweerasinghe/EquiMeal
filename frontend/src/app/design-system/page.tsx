import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignSystemShowcase } from "@/features/design-system/components/design-system-showcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design System Showcase | EquiMeal",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <DesignSystemShowcase />;
}
