"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { mapAuthError, type MappedAuthError } from "@/lib/auth-error";
import { forgotPassword } from "@/services/auth.service";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/validations/auth";

export function ForgotPasswordForm() {
  const [submittedMessage, setSubmittedMessage] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<MappedAuthError | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitError(null);
    try {
      const response = await forgotPassword({ email: values.email.trim() });
      setSubmittedMessage(response.message);
    } catch (error) {
      setSubmitError(mapAuthError(error));
    }
  };

  return (
    <div className="space-y-5">
      {submitError ? (
        <Alert variant="error">
          <AlertTitle>{submitError.title}</AlertTitle>
          <AlertDescription>{submitError.message}</AlertDescription>
        </Alert>
      ) : null}

      {submittedMessage ? (
        <div className="space-y-4">
          <Alert variant="success">
            <AlertTitle>Check your email for reset instructions</AlertTitle>
            <AlertDescription>{submittedMessage}</AlertDescription>
          </Alert>

          <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            <Mail
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <p>
              For your security, reset links expire after 30 minutes and can only be used once. If
              you do not see an email, check your spam folder before requesting another link.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild className="flex-1" size="lg">
              <Link href="/login">Return to Sign In</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setSubmittedMessage(null)}
            >
              Try Another Email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="forgot-password-email"
            label="Registered Email Address"
            required
            error={errors.email?.message}
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={isSubmitting}
              {...register("email")}
            />
          </FormField>

          <Button
            type="submit"
            variant="brandGradient"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            loadingText="Sending reset instructions…"
          >
            Send Password Reset Link
          </Button>
        </form>
      )}

      <p className="border-t border-[var(--border)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-semibold text-[var(--brand-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none"
        >
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
