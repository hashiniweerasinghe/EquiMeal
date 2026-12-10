import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevStatusView } from "@/features/health/components/dev-status-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Development Connectivity Status | EquiMeal",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevStatusPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <DevStatusView />;
}
