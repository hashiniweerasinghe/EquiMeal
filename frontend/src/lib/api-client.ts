import { getAccessToken, incrementLogoutEpoch } from "@/lib/auth-storage";
import { ensureCsrfToken, invalidateCsrfToken } from "@/lib/csrf";
import { env } from "@/lib/env";
import type { ApiErrorResponse } from "@/types/api";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code = "REQUEST_FAILED",
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export type AuthMode = "none" | "optional" | "required";

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
  auth?: AuthMode;
  includeCredentials?: boolean;
  csrf?: boolean;
  retryOnUnauthorized?: boolean;
  retryOnCsrf?: boolean;
}

type RefreshCoordinator = () => Promise<string | null>;

let refreshCoordinator: RefreshCoordinator | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function registerApiAuthHandlers(handlers: {
  refreshAccessToken: RefreshCoordinator;
  onSessionExpired: () => void;
}): void {
  refreshCoordinator = handlers.refreshAccessToken;
  sessionExpiredHandler = handlers.onSessionExpired;
}

export function clearApiAuthHandlersForTests(): void {
  refreshCoordinator = null;
  sessionExpiredHandler = null;
}

function isTrustedBackendPath(path: string): boolean {
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(path) || path.startsWith("//")) {
    try {
      const targetUrl = new URL(path);
      const trustedUrl = new URL(env.apiBaseUrl);
      return targetUrl.origin === trustedUrl.origin;
    } catch {
      return false;
    }
  }
  return true;
}

function buildUrl(path: string): string {
  if (!isTrustedBackendPath(path)) {
    throw new ApiClientError("Untrusted request target.", 400, "UNTRUSTED_TARGET");
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${env.apiBaseUrl}${normalizedPath}`;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let errorPayload: Partial<ApiErrorResponse> | null = null;
  try {
    errorPayload = (await response.json()) as Partial<ApiErrorResponse>;
  } catch {
    errorPayload = null;
  }

  return new ApiClientError(
    errorPayload?.message ?? `Request failed with status ${response.status}`,
    response.status,
    errorPayload?.code ?? "HTTP_ERROR",
    errorPayload?.fieldErrors ?? {}
  );
}

function linkAbortSignals(
  externalSignal: AbortSignal | null | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void; wasExternalAbort: () => boolean } {
  const controller = new AbortController();
  let abortedExternally = false;

  const onExternalAbort = () => {
    abortedExternally = true;
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      abortedExternally = true;
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    },
    wasExternalAbort: () => abortedExternally,
  };
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return executeApiRequest<T>(path, options, false, false);
}

async function executeApiRequest<T>(
  path: string,
  options: RequestOptions,
  hasRetriedUnauthorized: boolean,
  hasRetriedCsrf: boolean
): Promise<T> {
  const {
    body,
    headers,
    timeoutMs = env.apiTimeoutMs,
    auth = "none",
    includeCredentials = false,
    csrf = false,
    retryOnUnauthorized,
    retryOnCsrf = true,
    signal: externalSignal,
    method = "GET",
    ...rest
  } = options;

  const targetUrl = buildUrl(path);
  const requestMethod = method.toUpperCase();
  const canRetry401 = retryOnUnauthorized ?? (requestMethod === "GET" || requestMethod === "HEAD");

  let bearerToken: string | null = null;
  if (auth === "required" || auth === "optional") {
    bearerToken = getAccessToken();
    if (!bearerToken && auth === "required" && refreshCoordinator && !hasRetriedUnauthorized) {
      bearerToken = await refreshCoordinator();
    }
    if (!bearerToken && auth === "required") {
      throw new ApiClientError("Authentication is required.", 401, "AUTH_REQUIRED");
    }
  }

  let csrfHeader: Record<string, string> = {};
  if (csrf) {
    try {
      const csrfState = await ensureCsrfToken(hasRetriedCsrf);
      csrfHeader = { [csrfState.headerName]: csrfState.token };
    } catch {
      throw new ApiClientError(
        "Unable to initialize security protection with the backend server.",
        0,
        "NETWORK_ERROR"
      );
    }
  }

  const { signal, cleanup, wasExternalAbort } = linkAbortSignals(externalSignal, timeoutMs);

  try {
    const response = await fetch(targetUrl, {
      ...rest,
      method: requestMethod,
      credentials: includeCredentials || csrf ? "include" : "omit",
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        ...csrfHeader,
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const apiError = await parseErrorResponse(response);

      if (
        apiError.status === 403 &&
        apiError.code === "CSRF_TOKEN_INVALID" &&
        csrf &&
        retryOnCsrf &&
        !hasRetriedCsrf
      ) {
        invalidateCsrfToken();
        return executeApiRequest<T>(path, options, hasRetriedUnauthorized, true);
      }

      if (
        apiError.status === 401 &&
        auth !== "none" &&
        canRetry401 &&
        !hasRetriedUnauthorized &&
        refreshCoordinator
      ) {
        const refreshedToken = await refreshCoordinator();
        if (refreshedToken) {
          return executeApiRequest<T>(path, options, true, hasRetriedCsrf);
        }
        incrementLogoutEpoch();
        sessionExpiredHandler?.();
      }

      throw apiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (wasExternalAbort()) {
      throw new ApiClientError("Request was cancelled.", 499, "REQUEST_CANCELLED");
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiClientError(
        "Request timed out while contacting the backend API.",
        408,
        "TIMEOUT"
      );
    }
    throw new ApiClientError(
      "Unable to reach the EquiMeal backend server. Please verify the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    cleanup();
  }
}
