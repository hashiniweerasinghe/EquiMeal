import type { Metadata } from "next";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";

export const metadata: Metadata = {
  title: "NGO Partner Dashboard | EquiMeal",
  description: "EquiMeal workspace for administrator-approved NGO partners.",
  robots: { index: false, follow: false },
};

export default function NgoDashboardPage() {
  return (
    <RoleDashboardView
      role="NGO"
      heading="NGO Partner Workspace"
      summary="Your organization is verified for distribution coordination once Stage 03+ community relief and intake workflows open."
    />
  );
}
