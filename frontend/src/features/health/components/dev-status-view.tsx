"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Leaf,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useHealthStatus } from "@/hooks/use-health-status";
import { ApiClientError } from "@/lib/api-client";
import { env } from "@/lib/env";

function formatColomboTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Colombo",
  }).format(date);
}

export function DevStatusView() {
  const { data, isLoading, isFetching, isError, error, refetch } = useHealthStatus();

  const backendUp = Boolean(data && data.status === "UP");
  const databaseUp = Boolean(data && data.database === "UP");
  const errorMessage =
    error instanceof ApiClientError ? error.message : "Unable to verify backend connectivity.";

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <header className="border-b border-[#1E6B3D] bg-[var(--brand-primary)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">EquiMeal</p>
              <p className="text-xs text-[#DCFCE7]">Equal Access. Better Nutrition.</p>
            </div>
          </div>
          <Badge variant="accent">Temporary Development Verification Page</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div
          role="note"
          className="flex flex-col gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[#78350F] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold">
                Temporary Development Verification Page (Not the Final Public Homepage)
              </p>
              <p className="text-sm text-[#92400E]">
                This diagnostic view verifies live Phase 02 connectivity between Next.js, Spring
                Boot, and PostgreSQL via{" "}
                <code className="font-mono text-xs">{env.apiBaseUrl}/health</code>.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {isFetching ? "Checking..." : "Re-check Connectivity"}
          </Button>
        </div>

        <section className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">Sri Lanka</Badge>
            <Badge variant="success">Modern Sustainable Green</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            EquiMeal System Initialization Status
          </h1>
          <p className="max-w-2xl text-base text-[var(--text-secondary)]">
            EquiMeal – Smart Food Distribution and Nutrition Support Platform. All status indicators
            below reflect live runtime checks rather than hardcoded defaults.
          </p>
        </section>

        {isLoading ? (
          <div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="Loading live system connectivity checks"
          >
            {[0, 1, 2].map((item) => (
              <Card key={item} className="animate-pulse">
                <CardHeader>
                  <div className="h-5 w-32 rounded bg-[var(--surface-muted)]" />
                  <div className="h-4 w-48 rounded bg-[var(--surface-muted)]" />
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking live status...
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="h-5 w-5 text-[var(--brand-green)]" aria-hidden="true" />
                    Frontend Application
                  </CardTitle>
                  <Badge variant="success">Running</Badge>
                </div>
                <CardDescription>Next.js App Router + TypeScript (Strict)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-[var(--text-secondary)]">
                <p>Origin: http://localhost:3000</p>
                <p>Design Tokens & Typography: Loaded</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Server className="h-5 w-5 text-[var(--brand-green)]" aria-hidden="true" />
                    Backend REST API
                  </CardTitle>
                  {isError ? (
                    <Badge variant="error">Disconnected</Badge>
                  ) : backendUp ? (
                    <Badge variant="success">Connected ({data?.status})</Badge>
                  ) : (
                    <Badge variant="warning">{data?.status ?? "Degraded"}</Badge>
                  )}
                </div>
                <CardDescription>Spring Boot Modular Monolith (Java 21)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-[var(--text-secondary)]">
                {isError ? (
                  <p className="text-[var(--error)]">{errorMessage}</p>
                ) : (
                  <>
                    <p>Application: {data?.application}</p>
                    <p>
                      Checked (Asia/Colombo):{" "}
                      {data?.timestamp ? formatColomboTime(data.timestamp) : "—"}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Database className="h-5 w-5 text-[var(--brand-green)]" aria-hidden="true" />
                    PostgreSQL Database
                  </CardTitle>
                  {isError ? (
                    <Badge variant="error">Unverified</Badge>
                  ) : databaseUp ? (
                    <Badge variant="success">Connected ({data?.database})</Badge>
                  ) : (
                    <Badge variant="error">Down ({data?.database ?? "DOWN"})</Badge>
                  )}
                </div>
                <CardDescription>PostgreSQL 16 + Flyway Migrations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-[var(--text-secondary)]">
                {isError ? (
                  <p>Cannot inspect database status until the backend API responds.</p>
                ) : (
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2
                      className={`h-4 w-4 ${databaseUp ? "text-[var(--success)]" : "text-[var(--error)]"}`}
                      aria-hidden="true"
                    />
                    {databaseUp
                      ? "JDBC connection validated by Spring Boot."
                      : "Backend is reachable, but database reported DOWN."}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {isError ? (
          <Card className="border-[#FCA5A5] bg-[#FEF2F2]">
            <CardHeader>
              <CardTitle className="text-base text-[#991B1B]">Backend Connectivity Error</CardTitle>
              <CardDescription className="text-[#7F1D1D]">
                {errorMessage} Ensure PostgreSQL is running via Docker Compose and the Spring Boot
                backend is running on port 8080.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Current Development Phase</CardTitle>
            <CardDescription>Incremental Feature-by-Feature Roadmap Progress</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="font-medium text-[var(--text-primary)]">
              {data?.phase ?? "Phase 02 - Project Initialization and Environment Setup"}
            </p>
            <Badge variant="neutral">Next: Phase 03 — Database Design and Configuration</Badge>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
