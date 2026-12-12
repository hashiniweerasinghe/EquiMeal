"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, LogOut, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_DISPLAY_NAMES } from "@/config/navigation";
import type { CurrentUser } from "@/types/auth";

export interface PendingApprovalViewProps {
  user: CurrentUser;
  onRefreshStatus: () => Promise<void>;
  onLogout: () => Promise<void>;
  onLogoutAll: () => Promise<void>;
  isRefreshing: boolean;
  isSigningOut: boolean;
}

export function PendingApprovalView({
  user,
  onRefreshStatus,
  onLogout,
  onLogoutAll,
  isRefreshing,
  isSigningOut,
}: PendingApprovalViewProps) {
  const isRejected = user.approvalStatus === "REJECTED";
  const roleLabel = ROLE_DISPLAY_NAMES[user.role];

  return (
    <main id="main-content" className="min-h-screen bg-[var(--background)] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-wider text-[var(--brand-primary)] uppercase">
              Account Governance
            </p>
            <h1 className="text-2xl font-[var(--font-heading)] font-bold text-[var(--text-primary)] sm:text-3xl">
              {isRejected
                ? `${roleLabel} Approval Not Granted`
                : `${roleLabel} Verification Pending`}
            </h1>
          </div>
          <Badge variant={isRejected ? "error" : "warning"}>
            {isRejected ? "Approval Rejected" : "Pending Admin Review"}
          </Badge>
        </div>

        <Alert variant={isRejected ? "error" : "info"}>
          {isRejected ? (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          )}
          <AlertTitle>
            {isRejected
              ? "Administrator approval is required before operational access"
              : "Your email is verified and your account is awaiting administrator review"}
          </AlertTitle>
          <AlertDescription>
            {isRejected
              ? "Your organization or volunteer verification request was declined. Operational distribution and recipient access remain disabled for this account."
              : "Welcome to EquiMeal, " +
                user.firstName +
                ". Your email address is confirmed, and an EquiMeal administrator must approve your profile before operational workflows become active."}
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>What happens next</CardTitle>
            <CardDescription>
              EquiMeal applies stricter verification before enabling {roleLabel.toLowerCase()}{" "}
              operations to protect community food safety and recipient privacy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-[var(--text-secondary)]">Account Name</dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">{user.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--text-secondary)]">Email</dt>
                <dd className="mt-0.5 font-medium text-[var(--text-primary)]">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--text-secondary)]">Email Status</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Verified
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--text-secondary)]">
                  Operational Approval
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {user.approvalStatus}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 text-sm text-[var(--text-secondary)]">
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <p>
                  {user.role === "NGO"
                    ? "NGO accounts can coordinate large-scale distribution and community food requests only after organization details are reviewed by an EquiMeal administrator."
                    : "Volunteer accounts require administrator verification before delivery assignments or sensitive beneficiary address details can be viewed."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[var(--border)] pt-4">
              <Button
                type="button"
                variant="default"
                onClick={() => void onRefreshStatus()}
                isLoading={isRefreshing}
                loadingText="Checking status…"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh Approval Status
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/">Return to Home</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSigningOut}
                onClick={() => void onLogout()}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isSigningOut}
                onClick={() => void onLogoutAll()}
              >
                Sign Out All Devices
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
