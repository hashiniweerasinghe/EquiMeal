import type { Metadata } from "next";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";

export const metadata: Metadata = {
  title: "Beneficiary Dashboard | EquiMeal",
  description: "EquiMeal workspace for food support beneficiaries.",
  robots: { index: false, follow: false },
};

export default function BeneficiaryDashboardPage() {
  return (
    <RoleDashboardView
      role="BENEFICIARY"
      heading="Beneficiary Workspace"
      summary="Access your verified community account status ahead of food discovery and request coordination modules."
    />
  );
}
