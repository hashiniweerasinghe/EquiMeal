import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password | EquiMeal",
  description: "Set a new passphrase for your EquiMeal account.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      eyebrow="Password Recovery"
      title="Create a New Password"
      subtitle="Choose a strong passphrase of at least 15 characters to secure your EquiMeal account."
      maxWidthClass="max-w-md"
      visualVariant="recovery"
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}
