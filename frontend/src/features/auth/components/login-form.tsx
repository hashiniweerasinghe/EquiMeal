"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Spinner } from "@/components/feedback/spinner";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/features/auth/components/password-input";
import { useAuth } from "@/hooks/use-auth";
import { mapAuthError, type MappedAuthError } from "@/lib/auth-error";
import { getRoleDashboardPath, resolveSafeRedirectPath } from "@/lib/auth-redirect";
import { resendVerification } from "@/services/auth.service";
import { loginSchema, type LoginFormValues } from "@/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isInitializing, sessionExpired, clearSessionExpired, login } =
    useAuth();

  const [submitError, setSubmitError] = React.useState<MappedAuthError | null>(null);
  const [resendMessage, setResendMessage] = React.useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = React.useState(false);

  const reasonParam = searchParams.get("reason");
  const redirectParam = searchParams.get("redirect");
  const isLoggedOutNotice = reasonParam === "logged_out";
  const isSessionExpiredNotice = reasonParam === "session_expired" || sessionExpired;

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  React.useEffect(() => {
    if (!isInitializing && isAuthenticated && user) {
      const target = redirectParam
        ? resolveSafeRedirectPath(redirectParam, getRoleDashboardPath(user.role))
        : getRoleDashboardPath(user.role);
      router.replace(target);
    }
  }, [isAuthenticated, isInitializing, redirectParam, router, user]);

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    setResendMessage(null);
    clearSessionExpired();

    try {
      const signedInUser = await login({
        email: values.email.trim(),
        password: values.password,
      });
      const target = redirectParam
        ? resolveSafeRedirectPath(redirectParam, getRoleDashboardPath(signedInUser.role))
        : getRoleDashboardPath(signedInUser.role);
      router.replace(target);
    } catch (error) {
      setSubmitError(mapAuthError(error));
    }
  };

  const handleResendVerification = async () => {
    const emailValue = getValues("email").trim();
    if (!emailValue) {
      return;
    }

    setResendingEmail(true);
    setResendMessage(null);
    try {
      const response = await resendVerification({ email: emailValue });
      setResendMessage(response.message);
    } catch (error) {
      setSubmitError(mapAuthError(error));
    } finally {
      setResendingEmail(false);
    }
  };

  if (isInitializing || isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <Spinner size="md" label="Checking session status" />
        <p className="text-sm text-[var(--text-secondary)]">
          {isAuthenticated ? "Redirecting to your dashboard…" : "Checking active session…"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isSessionExpiredNotice ? (
        <Alert variant="warning">
          <AlertTitle>Your session has ended</AlertTitle>
          <AlertDescription>
            Please sign in again to continue accessing your EquiMeal workspace.
          </AlertDescription>
        </Alert>
      ) : null}

      {isLoggedOutNotice && !submitError ? (
        <Alert variant="info">
          <AlertTitle>Signed out</AlertTitle>
          <AlertDescription>
            You have been safely signed out of your EquiMeal session.
          </AlertDescription>
        </Alert>
      ) : null}

      {submitError ? (
        <Alert variant="error">
          <AlertTitle>{submitError.title}</AlertTitle>
          <AlertDescription className="space-y-3">
            <span className="block">{submitError.message}</span>
            {submitError.canResendVerification ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendVerification}
                isLoading={resendingEmail}
                loadingText="Sending verification link…"
              >
                <MailCheck className="h-4 w-4" aria-hidden="true" />
                Resend Verification Email
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      {resendMessage ? (
        <Alert variant="success">
          <AlertTitle>Verification email requested</AlertTitle>
          <AlertDescription>{resendMessage}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField id="login-email" label="Email Address" required error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            disabled={isSubmitting}
            {...register("email")}
          />
        </FormField>

        <FormField id="login-password" label="Password" required error={errors.password?.message}>
          <PasswordInput
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={isSubmitting}
            {...register("password")}
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link
            href="/forgot-password"
            className="rounded-sm text-xs font-medium text-[var(--brand-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="brandGradient"
          className="w-full"
          size="lg"
          isLoading={isSubmitting}
          loadingText="Signing in…"
        >
          Sign In
        </Button>
      </form>

      <p className="border-t border-[var(--border)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        New to EquiMeal?{" "}
        <Link
          href="/register"
          className="font-semibold text-[var(--brand-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
