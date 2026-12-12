import type { Metadata } from "next";
import * as React from "react";
import { Spinner } from "@/components/feedback/spinner";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign In | EquiMeal",
  description: "Sign in to your verified EquiMeal account.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthLayout
      eyebrow="Sign In"
      title="Welcome Back"
      subtitle="Sign in to access your EquiMeal account and role workspace."
      maxWidthClass="max-w-md"
      visualVariant="login"
    >
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-10">
            <Spinner size="md" label="Loading sign-in form" />
          </div>
        }
      >
        <LoginForm />
      </React.Suspense>
    </AuthLayout>
  );
}
