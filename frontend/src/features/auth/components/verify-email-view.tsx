"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MailCheck, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { mapAuthError, type MappedAuthError } from "@/lib/auth-error";
import { resendVerification, verifyEmail } from "@/services/auth.service";
import type { VerifyEmailResponse } from "@/types/auth";
import { resendVerificationSchema, type ResendVerificationFormValues } from "@/validations/auth";

function extractTokenFromHash(hash: string): string | null {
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

export function VerifyEmailView() {
  const [token, setToken] = React.useState<string | null>(null);
  const [hashChecked, setHashChecked] = React.useState(false);
  const [isVerifying, setIsVerifying] = React.useState(false);
  const [verifiedResult, setVerifiedResult] = React.useState<VerifyEmailResponse | null>(null);
  const [verifyError, setVerifyError] = React.useState<MappedAuthError | null>(null);
  const [resendMessage, setResendMessage] = React.useState<string | null>(null);
  const [resendError, setResendError] = React.useState<MappedAuthError | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: isResending },
  } = useForm<ResendVerificationFormValues>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: "" },
  });

  React.useEffect(() => {
    let active = true;
    const parsedToken = extractTokenFromHash(window.location.hash);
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

  const handleConfirmVerification = async () => {
    if (!token) {
      return;
    }
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const response = await verifyEmail({ token });
      setVerifiedResult(response);
      // Clear consumed verification token from memory immediately.
      setToken(null);
    } catch (error) {
      setVerifyError(mapAuthError(error));
      setToken(null);
    } finally {
      setIsVerifying(false);
    }
  };

  const onResendSubmit = async (values: ResendVerificationFormValues) => {
    setResendMessage(null);
    setResendError(null);
    try {
      const response = await resendVerification({ email: values.email.trim() });
      setResendMessage(response.message);
    } catch (error) {
      setResendError(mapAuthError(error));
    }
  };

  if (verifiedResult) {
    return (
      <div className="space-y-5">
        <Alert variant="success">
          <AlertTitle>Email verified successfully</AlertTitle>
          <AlertDescription>{verifiedResult.message}</AlertDescription>
        </Alert>

        <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">Next step for your account</p>
              {verifiedResult.adminApprovalRequired ? (
                <p>
                  Your email is confirmed. Because your role involves community distribution or
                  deliveries, an EquiMeal administrator must approve your organization or volunteer
                  profile before operational features become available.
                </p>
              ) : (
                <p>Your account is active and ready. Sign in with your email and password.</p>
              )}
            </div>
          </div>
        </div>

        <Button asChild className="w-full" size="lg">
          <Link href="/login">Continue to Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {verifyError ? (
        <Alert variant="error">
          <AlertTitle>{verifyError.title}</AlertTitle>
          <AlertDescription>{verifyError.message}</AlertDescription>
        </Alert>
      ) : null}

      {token ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-light)]/35 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--amber-light)] text-[var(--amber-foreground)] ring-1 ring-[var(--amber-border)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 text-sm text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">
                Confirm your email verification
              </p>
              <p>
                Click the button below to verify your email address. Requiring an explicit click
                prevents automated email link scanners from consuming your verification token.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="brandGradient"
            className="w-full"
            size="lg"
            isLoading={isVerifying}
            loadingText="Verifying email…"
            onClick={handleConfirmVerification}
          >
            <MailCheck className="h-4 w-4" aria-hidden="true" />
            Verify My Email
          </Button>
        </div>
      ) : hashChecked && !verifyError ? (
        <Alert variant="warning">
          <AlertTitle>No verification token found</AlertTitle>
          <AlertDescription>
            Open the verification link directly from your email, or request a fresh verification
            link using the form below.
          </AlertDescription>
        </Alert>
      ) : null}

      {!token && (
        <div className="space-y-4 border-t border-[var(--border)] pt-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Request a new verification email
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Enter your registered email address and we will send a new verification link if the
              account is still awaiting verification.
            </p>
          </div>

          {resendError ? (
            <Alert variant="error">
              <AlertTitle>{resendError.title}</AlertTitle>
              <AlertDescription>{resendError.message}</AlertDescription>
            </Alert>
          ) : null}

          {resendMessage ? (
            <Alert variant="success">
              <AlertTitle>Verification link sent</AlertTitle>
              <AlertDescription>{resendMessage}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit(onResendSubmit)} noValidate className="space-y-3">
            <FormField
              id="resend-verification-email"
              label="Email Address"
              required
              error={errors.email?.message}
            >
              <Input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                disabled={isResending}
                {...register("email")}
              />
            </FormField>

            <Button
              type="submit"
              variant="outline"
              className="w-full"
              isLoading={isResending}
              loadingText="Sending verification email…"
            >
              Resend Verification Email
            </Button>
          </form>
        </div>
      )}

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
