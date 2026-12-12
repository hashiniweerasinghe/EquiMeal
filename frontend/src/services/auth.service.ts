import { apiRequest, ApiClientError } from "@/lib/api-client";
import {
  clearAuthTokens,
  getAccessToken,
  getLogoutEpoch,
  incrementLogoutEpoch,
  setAuthTokens,
} from "@/lib/auth-storage";
import { broadcastAuthSyncEvent, withCrossTabRefreshLock } from "@/lib/auth-sync";
import { invalidateCsrfToken } from "@/lib/csrf";
import type { DistrictResponse } from "@/types/api";
import type {
  AuthTokenResponse,
  CurrentUser,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  ResendVerificationPayload,
  ResendVerificationResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  VerifyEmailPayload,
  VerifyEmailResponse,
} from "@/types/auth";

let inFlightRefreshPromise: Promise<AuthTokenResponse | null> | null = null;

export async function getDistricts(): Promise<DistrictResponse[]> {
  return apiRequest<DistrictResponse[]>("/districts", {
    method: "GET",
    auth: "none",
  });
}

export async function registerUser(payload: RegisterPayload): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>("/auth/register", {
    method: "POST",
    body: payload,
    auth: "none",
  });
}

export async function verifyEmail(payload: VerifyEmailPayload): Promise<VerifyEmailResponse> {
  return apiRequest<VerifyEmailResponse>("/auth/verify-email", {
    method: "POST",
    body: payload,
    auth: "none",
  });
}

export async function resendVerification(
  payload: ResendVerificationPayload
): Promise<ResendVerificationResponse> {
  return apiRequest<ResendVerificationResponse>("/auth/resend-verification", {
    method: "POST",
    body: payload,
    auth: "none",
  });
}

export async function forgotPassword(
  payload: ForgotPasswordPayload
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    body: payload,
    auth: "none",
  });
}

export async function resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
  return apiRequest<ResetPasswordResponse>("/auth/reset-password", {
    method: "POST",
    body: payload,
    auth: "none",
  });
}

export async function loginUser(payload: LoginPayload): Promise<AuthTokenResponse> {
  const epochAtStart = getLogoutEpoch();
  const tokenResponse = await apiRequest<AuthTokenResponse>("/auth/login", {
    method: "POST",
    body: payload,
    auth: "none",
    includeCredentials: true,
    csrf: true,
    retryOnUnauthorized: false,
  });

  if (getLogoutEpoch() !== epochAtStart) {
    clearAuthTokens();
    invalidateCsrfToken();
    throw new ApiClientError("Session ended before sign-in completed.", 499, "REQUEST_CANCELLED");
  }

  setAuthTokens(tokenResponse.accessToken, tokenResponse.expiresAt);
  invalidateCsrfToken();
  broadcastAuthSyncEvent("SESSION_UPDATED");
  return tokenResponse;
}

export async function getCurrentUser(): Promise<CurrentUser> {
  return apiRequest<CurrentUser>("/auth/me", {
    method: "GET",
    auth: "required",
    retryOnUnauthorized: true,
  });
}

/**
 * Single-flight in-tab and Web-Locks serialized refresh rotation.
 * Does not re-broadcast SESSION_UPDATED (avoiding cross-tab ping-pong cascades) and aborts if logout occurred.
 */
export async function performCoordinatedRefresh(): Promise<AuthTokenResponse | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  const epochAtStart = getLogoutEpoch();
  inFlightRefreshPromise = withCrossTabRefreshLock(async () => {
    if (getLogoutEpoch() !== epochAtStart) {
      clearAuthTokens();
      return null;
    }
    try {
      const response = await apiRequest<AuthTokenResponse>("/auth/refresh", {
        method: "POST",
        auth: "none",
        includeCredentials: true,
        csrf: true,
        retryOnUnauthorized: false,
      });

      if (getLogoutEpoch() !== epochAtStart) {
        clearAuthTokens();
        return null;
      }

      setAuthTokens(response.accessToken, response.expiresAt);
      return response;
    } catch (error) {
      if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
        clearAuthTokens();
        return null;
      }
      throw error;
    }
  });

  try {
    return await inFlightRefreshPromise;
  } finally {
    inFlightRefreshPromise = null;
  }
}

export async function refreshAccessTokenOnly(): Promise<string | null> {
  try {
    const refreshed = await performCoordinatedRefresh();
    return refreshed?.accessToken ?? null;
  } catch {
    return null;
  }
}

export async function logoutCurrentSession(): Promise<{ serverRevoked: boolean }> {
  const currentBearer = getAccessToken();
  incrementLogoutEpoch();
  broadcastAuthSyncEvent("LOGOUT");

  try {
    await apiRequest<void>("/auth/logout", {
      method: "POST",
      auth: "none",
      includeCredentials: true,
      csrf: true,
      retryOnUnauthorized: false,
      headers: currentBearer ? { Authorization: `Bearer ${currentBearer}` } : undefined,
    });
    invalidateCsrfToken();
    return { serverRevoked: true };
  } catch {
    invalidateCsrfToken();
    return { serverRevoked: false };
  }
}

export async function logoutAllSessions(): Promise<{ serverRevoked: boolean }> {
  const currentBearer = getAccessToken();
  incrementLogoutEpoch();
  broadcastAuthSyncEvent("LOGOUT");

  if (!currentBearer) {
    return { serverRevoked: false };
  }

  try {
    await apiRequest<void>("/auth/logout-all", {
      method: "POST",
      auth: "none",
      includeCredentials: true,
      csrf: true,
      retryOnUnauthorized: false,
      headers: { Authorization: `Bearer ${currentBearer}` },
    });
    invalidateCsrfToken();
    return { serverRevoked: true };
  } catch {
    invalidateCsrfToken();
    return { serverRevoked: false };
  }
}

export function resetRefreshFlightForTests(): void {
  inFlightRefreshPromise = null;
}
