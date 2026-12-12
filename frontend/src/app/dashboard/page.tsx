import type { Metadata } from "next";
import { DashboardRouterClient } from "@/features/auth/components/dashboard-router-client";

export const metadata: Metadata = {
  title: "Dashboard | EquiMeal",
  description: "Routing to your authenticated EquiMeal role workspace.",
  robots: { index: false, follow: false },
};

export default function DashboardIndexPage() {
  return <DashboardRouterClient />;
}
