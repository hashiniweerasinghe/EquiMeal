"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, KeyRound } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { PasswordRequirements } from "@/features/auth/components/password-requirements";
import { mapAuthError, type MappedAuthError } from "@/lib/auth-error";
import { resetPassword } from "@/services/auth.service";
import { resetPasswordSchema, type ResetPasswordFormValues } from "@/validations/auth";

function extractResetTokenFromHash(hash: string): string | null {
  if (!hash) {
    return null;
  }
  const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleanHash);
  const rawToken = params.get("token");
  if (!rawToken || !rawToken.trim()) {
    return null;
  }
  return rawToken.trim();
}

export function ResetPasswordForm() {
  const [token, setToken] = React.useState<string | null>(null);
  const [hashChecked, setHashChecked] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<MappedAuthError | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  React.useEffect(() => {
    let active = true;
    const parsedToken = extractResetTokenFromHash(window.location.hash);
    if (parsedToken) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      if (parsedToken) {
        setToken(parsedToken);
      }
      setHashChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const watchedPassword = useWatch({ control, name: "newPassword" });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!token) {
      return;
    }

    setSubmitError(null);
    try {
      const response = await resetPassword({
        token,
        newPassword: values.newPassword,
      });
      setSuccessMessage(response.message);
      setToken(null);
      reset();
    } catch (error) {
      const mapped = mapAuthError(error);
      setSubmitError(mapped);
      if (
        mapped.code === "RESET_TOKEN_INVALID" ||
        mapped.code === "RESET_TOKEN_USED" ||
        mapped.code === "RESET_TOKEN_EXPIRED" ||
        mapped.code === "ACCOUNT_RESTRICTED"
      ) {
        setToken(null);
      }
    }
  };

  if (successMessage) {
    return (
      <div className="space-y-5">
        <Alert variant="success">
          <AlertTitle>Password updated successfully</AlertTitle>
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>

        <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--text-secondary)]">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]"
            aria-hidden="true"
          />
          <p>
            All previously active sessions have been signed out for your protection. Sign in with
            your new passphrase to continue.
          </p>
        </div>

        <Button asChild className="w-full" size="lg">
          <Link href="/login">Sign In With New Password</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {submitError ? (
        <Alert variant="error">
          <AlertTitle>{submitError.title}</AlertTitle>
          <AlertDescription>{submitError.message}</AlertDescription>
        </Alert>
      ) : null}

      {token ? (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="reset-new-password"
            label="New Password"
            required
            error={errors.newPassword?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Minimum 15-character passphrase"
              disabled={isSubmitting}
              aria-describedby="reset-password-requirements"
              {...register("newPassword")}
            />
          </FormField>

          <PasswordRequirements id="reset-password-requirements" password={watchedPassword ?? ""} />

          <FormField
            id="reset-confirm-password"
            label="Confirm New Password"
            required
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Re-enter your new passphrase"
              disabled={isSubmitting}
              {...register("confirmPassword")}
            />
          </FormField>

          <Button
            type="submit"
            variant="brandGradient"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            loadingText="Updating password…"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Update Password
          </Button>
        </form>
      ) : hashChecked ? (
        <div className="space-y-4">
          {!submitError ? (
            <Alert variant="warning">
              <AlertTitle>Reset link required</AlertTitle>
              <AlertDescription>
                Open the password reset link directly from your email, or request a new link if
                yours expired.
              </AlertDescription>
            </Alert>
          ) : null}

          <Button asChild variant="brandGradient" className="w-full" size="lg">
            <Link href="/forgot-password">Request New Reset Link</Link>
          </Button>
        </div>
      ) : null}

      <p className="border-t border-[var(--border)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        <Link
          href="/login"
          className="font-semibold text-[var(--brand-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none"
        >
          Return to Sign In
        </Link>
      </p>
    </div>
  );
}
