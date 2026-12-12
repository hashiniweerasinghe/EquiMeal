import { env } from "@/lib/env";
import type { CsrfTokenResponse } from "@/types/auth";

interface CachedCsrf {
  token: string;
  headerName: string;
}

const DEFAULT_CSRF_HEADER = "X-XSRF-TOKEN";
const DEFAULT_CSRF_COOKIE = "XSRF-TOKEN";

let cachedCsrf: CachedCsrf | null = null;
let inFlightCsrfFetch: Promise<CachedCsrf> | null = null;

function readCookieValue(cookieName: string): string | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }
  const cookies = document.cookie.split(";");
  for (const entry of cookies) {
    const trimmed = entry.trim();
    if (!trimmed.startsWith(`${cookieName}=`)) {
      continue;
    }
    const rawValue = trimmed.slice(cookieName.length + 1);
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

export function invalidateCsrfToken(): void {
  cachedCsrf = null;
}

/**
 * Ensures an active CSRF token and header name are available before credentialed state-changing requests.
 * Uses the same-origin XSRF-TOKEN cookie when readable, otherwise bootstraps via GET /api/v1/auth/csrf.
 */
export async function ensureCsrfToken(forceRefresh = false): Promise<CachedCsrf> {
  if (!forceRefresh) {
    const cookieToken = readCookieValue(DEFAULT_CSRF_COOKIE);
    if (cookieToken && cookieToken.length > 0) {
      cachedCsrf = {
        token: cookieToken,
        headerName: cachedCsrf?.headerName ?? DEFAULT_CSRF_HEADER,
      };
      return cachedCsrf;
    }
    if (cachedCsrf) {
      return cachedCsrf;
    }
  } else {
    cachedCsrf = null;
  }

  if (inFlightCsrfFetch) {
    return inFlightCsrfFetch;
  }

  inFlightCsrfFetch = (async () => {
    const response = await fetch(`${env.apiBaseUrl}/auth/csrf`, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Unable to initialize CSRF protection (${response.status})`);
    }

    const data = (await response.json()) as Partial<CsrfTokenResponse>;
    if (!data.token) {
      throw new Error("CSRF bootstrap endpoint returned an empty token.");
    }

    const resolved: CachedCsrf = {
      token: data.token,
      headerName: data.headerName || DEFAULT_CSRF_HEADER,
    };
    cachedCsrf = resolved;
    return resolved;
  })();

  try {
    return await inFlightCsrfFetch;
  } finally {
    inFlightCsrfFetch = null;
  }
}

export function resetCsrfForTests(): void {
  cachedCsrf = null;
  inFlightCsrfFetch = null;
}
