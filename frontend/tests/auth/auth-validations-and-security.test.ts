import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiRequest,
  ApiClientError,
  clearApiAuthHandlersForTests,
  registerApiAuthHandlers,
} from "@/lib/api-client";
import { mapAuthError } from "@/lib/auth-error";
import { resolveSafeRedirectPath } from "@/lib/auth-redirect";
import {
  clearAuthTokens,
  getAccessToken,
  incrementLogoutEpoch,
  resetAuthMemoryForTests,
  setAuthTokens,
} from "@/lib/auth-storage";
import {
  closeAuthSyncChannelForTests,
  supportsCrossTabRefreshLock,
  withCrossTabRefreshLock,
  withRefreshSerialization,
} from "@/lib/auth-sync";
import { resetCsrfForTests } from "@/lib/csrf";
import {
  getCurrentUser,
  loginUser,
  performCoordinatedRefresh,
  refreshAccessTokenOnly,
  resetRefreshFlightForTests,
} from "@/services/auth.service";
import {
  evaluatePasswordPolicy,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/validations/auth";

describe("Auth Validations, Redirect Safety, Memory Storage, CSRF & Single-Flight Refresh", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    resetAuthMemoryForTests();
    resetCsrfForTests();
    resetRefreshFlightForTests();
    clearApiAuthHandlersForTests();
  });

  afterEach(() => {
    closeAuthSyncChannelForTests();
  });

  it("enforces password passphrase policy without silent trimming and rejects ADMIN public registration", () => {
    const validPass = "  long passphrase with spaces  ";
    expect(evaluatePasswordPolicy(validPass, "donor@example.com").isPolicyValid).toBe(true);
    expect(evaluatePasswordPolicy("shortpass", "donor@example.com").isPolicyValid).toBe(false);
    expect(evaluatePasswordPolicy("               ", "donor@example.com").isPolicyValid).toBe(
      false
    );
    expect(
      evaluatePasswordPolicy("my donor@example.com pass", "donor@example.com").distinctFromEmail
    ).toBe(false);

    const validLogin = loginSchema.safeParse({
      email: "  user@example.com ",
      password: "  preserved-passphrase ",
    });
    expect(validLogin.success).toBe(true);
    if (validLogin.success) {
      expect(validLogin.data.email).toBe("user@example.com");
      expect(validLogin.data.password).toBe("  preserved-passphrase ");
    }

    const adminAttempt = registerSchema.safeParse({
      role: "ADMIN",
      firstName: "Root",
      lastName: "Admin",
      email: "admin@example.com",
      districtId: "1",
      password: "secure-admin-passphrase-15",
      confirmPassword: "secure-admin-passphrase-15",
    });
    expect(adminAttempt.success).toBe(false);

    const ngoMissingFields = registerSchema.safeParse({
      role: "NGO",
      firstName: "Nimali",
      lastName: "Silva",
      email: "ngo@example.com",
      districtId: "1",
      password: "valid-ngo-passphrase-2026",
      confirmPassword: "valid-ngo-passphrase-2026",
    });
    expect(ngoMissingFields.success).toBe(false);

    const resetMismatch = resetPasswordSchema.safeParse({
      newPassword: "new-passphrase-that-is-long",
      confirmPassword: "different-passphrase-long",
    });
    expect(resetMismatch.success).toBe(false);
  });

  it("validates redirect targets strictly and rejects open-redirect vectors", () => {
    expect(resolveSafeRedirectPath("/dashboard/donor")).toBe("/dashboard/donor");
    expect(resolveSafeRedirectPath("/dashboard/ngo?tab=overview")).toBe(
      "/dashboard/ngo?tab=overview"
    );
    expect(resolveSafeRedirectPath("https://evil.example/steal")).toBe("/dashboard");
    expect(resolveSafeRedirectPath("//evil.example/steal")).toBe("/dashboard");
    expect(resolveSafeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(resolveSafeRedirectPath("/login")).toBe("/dashboard");
    expect(resolveSafeRedirectPath("/reset-password#token=abc")).toBe("/dashboard");
  });

  it("keeps access tokens strictly in memory and leaves localStorage, sessionStorage, and cookies empty", () => {
    setAuthTokens("secret-jwt-access-token", new Date(Date.now() + 60_000).toISOString());
    expect(getAccessToken()).toBe("secret-jwt-access-token");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).not.toContain("secret-jwt-access-token");

    clearAuthTokens();
    expect(getAccessToken()).toBeNull();
  });

  it("maps backend error codes cleanly without exposing raw internals", () => {
    const unverified = mapAuthError(new ApiClientError("Not verified", 403, "EMAIL_NOT_VERIFIED"));
    expect(unverified.canResendVerification).toBe(true);

    const expiredReset = mapAuthError(new ApiClientError("Expired", 400, "RESET_TOKEN_EXPIRED"));
    expect(expiredReset.isTokenExpiredOrUsed).toBe(true);
  });

  it("bootstraps CSRF and retries CSRF_TOKEN_INVALID at most once", async () => {
    let csrfFetchCount = 0;
    let loginPostCount = 0;

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/auth/csrf")) {
        csrfFetchCount += 1;
        return new Response(
          JSON.stringify({
            token: `csrf-tok-${csrfFetchCount}`,
            headerName: "X-XSRF-TOKEN",
            parameterName: "_csrf",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (url.endsWith("/auth/login")) {
        loginPostCount += 1;
        const headers = init?.headers as Record<string, string>;
        if (loginPostCount === 1) {
          expect(headers["X-XSRF-TOKEN"]).toBe("csrf-tok-1");
          return new Response(JSON.stringify({ code: "CSRF_TOKEN_INVALID", message: "Bad CSRF" }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
          });
        }
        expect(headers["X-XSRF-TOKEN"]).toBe("csrf-tok-2");
        return new Response(JSON.stringify({ code: "CSRF_TOKEN_INVALID", message: "Still bad" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        });
      }

      throw new Error(`Unexpected fetch URL: ${url}`);
    });

    await expect(
      apiRequest("/auth/login", {
        method: "POST",
        body: { email: "a@b.com", password: "x" },
        csrf: true,
        includeCredentials: true,
      })
    ).rejects.toMatchObject({ code: "CSRF_TOKEN_INVALID", status: 403 });

    expect(csrfFetchCount).toBe(2);
    expect(loginPostCount).toBe(2);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("rejects untrusted third-party URLs in apiRequest", async () => {
    await expect(apiRequest("https://attacker.example/collect")).rejects.toMatchObject({
      code: "UNTRUSTED_TARGET",
    });
  });

  it("deduplicates concurrent 401 refreshes into a single backend /refresh request and retries callers", async () => {
    setAuthTokens("expired-jwt-token");
    const onSessionExpired = vi.fn();

    registerApiAuthHandlers({
      refreshAccessToken: refreshAccessTokenOnly,
      onSessionExpired,
    });

    let refreshCount = 0;
    let meCallsWithNewToken = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/auth/csrf")) {
        return new Response(
          JSON.stringify({ token: "csrf-1", headerName: "X-XSRF-TOKEN", parameterName: "_csrf" }),
          { status: 200 }
        );
      }
      if (url.endsWith("/auth/refresh")) {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 25));
        return new Response(
          JSON.stringify({
            tokenType: "Bearer",
            accessToken: "fresh-jwt-token",
            expiresAt: new Date(Date.now() + 900_000).toISOString(),
            expiresIn: 900,
            user: {
              userId: "u-1",
              email: "donor@example.com",
              fullName: "Kamal Perera",
              firstName: "Kamal",
              lastName: "Perera",
              role: "DONOR",
              status: "ACTIVE",
              emailVerified: true,
              approvalStatus: "VERIFIED",
              operationallyApproved: true,
              preferredLocale: "EN",
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/auth/me")) {
        const headers = init?.headers as Record<string, string>;
        if (headers.Authorization === "Bearer expired-jwt-token") {
          return new Response(JSON.stringify({ code: "INVALID_TOKEN", message: "Expired" }), {
            status: 401,
          });
        }
        if (headers.Authorization === "Bearer fresh-jwt-token") {
          meCallsWithNewToken += 1;
          return new Response(
            JSON.stringify({
              userId: "u-1",
              email: "donor@example.com",
              fullName: "Kamal Perera",
              firstName: "Kamal",
              lastName: "Perera",
              role: "DONOR",
              status: "ACTIVE",
              emailVerified: true,
              approvalStatus: "VERIFIED",
              operationallyApproved: true,
              preferredLocale: "EN",
            }),
            { status: 200 }
          );
        }
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    const results = await Promise.all([getCurrentUser(), getCurrentUser(), getCurrentUser()]);
    expect(results).toHaveLength(3);
    expect(refreshCount).toBe(1);
    expect(meCallsWithNewToken).toBe(3);
    expect(getAccessToken()).toBe("fresh-jwt-token");
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("acquires Web Locks mutex during cross-tab refresh coordination when available", async () => {
    const requestMock = vi.fn(
      async (_name: string, _options: unknown, callback: () => Promise<unknown>) => callback()
    );
    Object.defineProperty(navigator, "locks", {
      value: { request: requestMock },
      configurable: true,
    });

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/auth/csrf")) {
        return new Response(JSON.stringify({ token: "c1", headerName: "X-XSRF-TOKEN" }), {
          status: 200,
        });
      }
      if (url.endsWith("/auth/refresh")) {
        return new Response(JSON.stringify({ code: "REFRESH_TOKEN_MISSING" }), { status: 401 });
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const refreshed = await performCoordinatedRefresh();
    expect(refreshed).toBeNull();
    expect(requestMock).toHaveBeenCalledWith(
      "equimeal_auth_refresh",
      { mode: "exclusive" },
      expect.any(Function)
    );

    await expect(withCrossTabRefreshLock(async () => "ok")).resolves.toBe("ok");
  });

  it("distinguishes Web Locks cross-tab support from in-tab fallback and prevents ping-pong or stale login reversal", async () => {
    Object.defineProperty(navigator, "locks", {
      value: undefined,
      configurable: true,
    });
    expect(supportsCrossTabRefreshLock()).toBe(false);
    const fallbackExec = await withRefreshSerialization(async () => "in-tab-only");
    expect(fallbackExec).toEqual({ result: "in-tab-only", coordinatedCrossTab: false });

    const postedEvents: Array<{ type: string }> = [];
    class SpyBroadcastChannel {
      postMessage(msg: { type: string }) {
        postedEvents.push(msg);
      }
      addEventListener() {}
      removeEventListener() {}
      close() {}
    }
    vi.stubGlobal("BroadcastChannel", SpyBroadcastChannel);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/auth/csrf")) {
        return new Response(JSON.stringify({ token: "c1", headerName: "X-XSRF-TOKEN" }), {
          status: 200,
        });
      }
      if (url.endsWith("/auth/refresh")) {
        return new Response(
          JSON.stringify({
            tokenType: "Bearer",
            accessToken: "rot-jwt",
            expiresAt: new Date(Date.now() + 900_000).toISOString(),
            expiresIn: 900,
            user: {
              userId: "u-1",
              email: "donor@example.com",
              fullName: "Kamal Perera",
              firstName: "Kamal",
              lastName: "Perera",
              role: "DONOR",
              status: "ACTIVE",
              emailVerified: true,
              approvalStatus: "VERIFIED",
              operationallyApproved: true,
              preferredLocale: "EN",
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/auth/login")) {
        incrementLogoutEpoch();
        return new Response(
          JSON.stringify({
            tokenType: "Bearer",
            accessToken: "stale-login-jwt",
            expiresAt: new Date(Date.now() + 900_000).toISOString(),
            expiresIn: 900,
            user: {
              userId: "u-1",
              email: "donor@example.com",
              fullName: "Kamal Perera",
              firstName: "Kamal",
              lastName: "Perera",
              role: "DONOR",
              status: "ACTIVE",
              emailVerified: true,
              approvalStatus: "VERIFIED",
              operationallyApproved: true,
              preferredLocale: "EN",
            },
          }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    // Silent refresh must NOT re-broadcast SESSION_UPDATED across tabs.
    const refreshed = await performCoordinatedRefresh();
    expect(refreshed?.accessToken).toBe("rot-jwt");
    expect(postedEvents).toHaveLength(0);

    // Logout occurring while login request is in-flight must discard stale token.
    await expect(
      loginUser({ email: "donor@example.com", password: "long-valid-passphrase" })
    ).rejects.toMatchObject({ code: "REQUEST_CANCELLED" });
    expect(getAccessToken()).toBeNull();
  });

  it("never blindly retries non-idempotent POST requests on HTTP 401", async () => {
    setAuthTokens("expired-jwt-token");
    const refreshSpy = vi.fn(async () => "fresh-jwt-token");
    registerApiAuthHandlers({
      refreshAccessToken: refreshSpy,
      onSessionExpired: vi.fn(),
    });

    let postAttempts = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).endsWith("/donations")) {
        postAttempts += 1;
        return new Response(JSON.stringify({ code: "UNAUTHORIZED", message: "Expired" }), {
          status: 401,
        });
      }
      throw new Error(`Unexpected request: ${input}`);
    });

    await expect(
      apiRequest("/donations", {
        method: "POST",
        body: { title: "Rice packets" },
        auth: "required",
      })
    ).rejects.toMatchObject({ status: 401 });

    expect(postAttempts).toBe(1);
    expect(refreshSpy).not.toHaveBeenCalled();
  });
});
