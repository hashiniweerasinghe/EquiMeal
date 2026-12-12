import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password | EquiMeal",
  description: "Request a secure password reset link for your verified EquiMeal account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      eyebrow="Password Recovery"
      title="Forgot Your Password?"
      subtitle="Enter your registered email address and we will send password reset instructions if your account is active."
      maxWidthClass="max-w-md"
      visualVariant="recovery"
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
