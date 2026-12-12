import type { Metadata } from "next";
import * as React from "react";
import { Spinner } from "@/components/feedback/spinner";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Create Account | EquiMeal",
  description:
    "Create an EquiMeal account as a Food Donor, Beneficiary, NGO Partner, or Volunteer across Sri Lanka.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <AuthLayout
      eyebrow="Create Account"
      title="Join EquiMeal"
      subtitle="Register as a Donor, Beneficiary, NGO Partner, or Volunteer to participate in responsible food redistribution."
      maxWidthClass="max-w-xl"
      visualVariant="register"
    >
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-10">
            <Spinner size="md" label="Loading registration form" />
          </div>
        }
      >
        <RegisterForm />
      </React.Suspense>
    </AuthLayout>
  );
}
