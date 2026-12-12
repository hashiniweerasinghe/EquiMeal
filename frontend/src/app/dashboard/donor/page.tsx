import type { Metadata } from "next";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";

export const metadata: Metadata = {
  title: "Donor Dashboard | EquiMeal",
  description: "EquiMeal workspace for verified food donors.",
  robots: { index: false, follow: false },
};

export default function DonorDashboardPage() {
  return (
    <RoleDashboardView
      role="DONOR"
      heading="Food Donor Workspace"
      summary="Manage your donor account readiness and prepare surplus food listings when the Food Donations module rolls out."
    />
  );
}
