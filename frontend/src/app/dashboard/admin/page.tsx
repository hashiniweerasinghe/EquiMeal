import type { Metadata } from "next";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";

export const metadata: Metadata = {
  title: "Administrator Dashboard | EquiMeal",
  description: "EquiMeal governance workspace for platform administrators.",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return (
    <RoleDashboardView
      role="ADMIN"
      heading="Platform Administration Workspace"
      summary="Authenticated administrator workspace prepared for account governance, verification queues, and platform safety oversight."
    />
  );
}
