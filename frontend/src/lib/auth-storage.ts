export interface AuthSessionTokenState {
  accessToken: string | null;
  expiresAt: number | null;
  logoutEpoch: number;
}

// Strict memory-only storage: access tokens live solely inside module closure
// and are never persisted to localStorage, sessionStorage, IndexedDB, or cookies.
let accessToken: string | null = null;
let expiresAtMs: number | null = null;
let logoutEpoch = 0;

export function setAuthTokens(token: string, expiresAtIso?: string): void {
  accessToken = token;
  if (expiresAtIso) {
    const parsed = Date.parse(expiresAtIso);
    expiresAtMs = Number.isFinite(parsed) ? parsed : null;
  } else {
    expiresAtMs = null;
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getAccessTokenExpiresAt(): number | null {
  return expiresAtMs;
}

export function isAccessTokenExpiringSoon(bufferMs = 30_000): boolean {
  if (!accessToken) {
    return true;
  }
  if (expiresAtMs === null) {
    return false;
  }
  return Date.now() + bufferMs >= expiresAtMs;
}

export function clearAuthTokens(): void {
  accessToken = null;
  expiresAtMs = null;
}

export function getLogoutEpoch(): number {
  return logoutEpoch;
}

export function incrementLogoutEpoch(): number {
  logoutEpoch += 1;
  clearAuthTokens();
  return logoutEpoch;
}

export function resetAuthMemoryForTests(): void {
  accessToken = null;
  expiresAtMs = null;
  logoutEpoch = 0;
}
