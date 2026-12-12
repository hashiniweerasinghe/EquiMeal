import type { Metadata } from "next";
import { RoleDashboardView } from "@/features/auth/components/role-dashboard-view";

export const metadata: Metadata = {
  title: "Volunteer Dashboard | EquiMeal",
  description: "EquiMeal workspace for administrator-approved community volunteers.",
  robots: { index: false, follow: false },
};

export default function VolunteerDashboardPage() {
  return (
    <RoleDashboardView
      role="VOLUNTEER"
      heading="Volunteer Delivery Workspace"
      summary="Your volunteer clearance is verified and ready for upcoming pickup and last-mile food delivery coordination modules."
    />
  );
}
