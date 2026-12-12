import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { VerifyEmailView } from "@/features/auth/components/verify-email-view";

export const metadata: Metadata = {
  title: "Verify Email | EquiMeal",
  description: "Confirm your EquiMeal email address verification link.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      eyebrow="Account Verification"
      title="Verify Your Email"
      subtitle="Confirm your email address to activate your EquiMeal account or request a fresh verification link."
      maxWidthClass="max-w-md"
      visualVariant="recovery"
    >
      <VerifyEmailView />
    </AuthLayout>
  );
}
