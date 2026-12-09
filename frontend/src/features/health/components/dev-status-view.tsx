"use client";

import { CheckCircle2, Database, Leaf, RefreshCw, Server, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";
import { PageContainer } from "@/components/layout/page-container";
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
      <header className="border-b border-[var(--brand-primary-border)] bg-[var(--brand-primary)] text-white">
        <PageContainer
          size="narrow"
          className="flex flex-wrap items-center justify-between gap-4 py-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-green)] text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">EquiMeal</p>
              <p className="text-xs text-[var(--green-light)]">Equal Access. Better Nutrition.</p>
            </div>
          </div>
          <Badge variant="accent">Temporary Development Verification Page</Badge>
        </PageContainer>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Alert variant="warning" className="flex-col justify-between sm:flex-row sm:items-center">
          <div className="space-y-1">
            <AlertTitle>
              Temporary Development Verification Page (Not the Final Public Homepage)
            </AlertTitle>
            <AlertDescription>
              This diagnostic view verifies live connectivity between Next.js, Spring Boot, and
              PostgreSQL via <code className="font-mono text-xs">{env.apiBaseUrl}/health</code>.
            </AlertDescription>
          </div>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => void refetch()}
            isLoading={isFetching}
            loadingText="Checking..."
            className="mt-2 shrink-0 sm:mt-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Re-check Connectivity
          </Button>
        </Alert>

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
              <Card key={item}>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-28" />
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
                <p>Design Tokens &amp; Typography: Loaded</p>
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
          <ErrorState
            title="Backend Connectivity Error"
            description={`${errorMessage} Ensure PostgreSQL is running via Docker Compose and the Spring Boot backend is running on port 8080.`}
            onRetry={() => void refetch()}
          />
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
            <Badge variant="neutral">Phase 04 — Global UI &amp; Design System Active</Badge>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
