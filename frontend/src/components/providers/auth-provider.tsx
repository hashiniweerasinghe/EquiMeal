"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiClientError, registerApiAuthHandlers } from "@/lib/api-client";
import { incrementLogoutEpoch, getLogoutEpoch } from "@/lib/auth-storage";
import {
  broadcastAuthSyncEvent,
  subscribeAuthSyncEvents,
  supportsCrossTabRefreshLock,
} from "@/lib/auth-sync";
import {
  getCurrentUser,
  loginUser,
  logoutAllSessions,
  logoutCurrentSession,
  performCoordinatedRefresh,
  refreshAccessTokenOnly,
} from "@/services/auth.service";
import { authKeys } from "@/services/auth-query-keys";
import type { AuthStatus, CurrentUser, LoginPayload } from "@/types/auth";

export interface AuthContextValue {
  user: CurrentUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isInitializing: boolean;
  sessionExpired: boolean;
  explicitLogout: boolean;
  clearSessionExpired: () => void;
  login: (payload: LoginPayload) => Promise<CurrentUser>;
  logout: () => Promise<{ serverRevoked: boolean }>;
  logoutAll: () => Promise<{ serverRevoked: boolean }>;
  refreshUser: () => Promise<CurrentUser | null>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = React.useState<CurrentUser | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>("initializing");
  const [sessionExpired, setSessionExpired] = React.useState(false);
  const [explicitLogout, setExplicitLogout] = React.useState(false);
  const isAuthenticatedRef = React.useRef(false);

  React.useEffect(() => {
    isAuthenticatedRef.current = status === "authenticated" && user !== null;
  }, [status, user]);

  const handleForcedLogout = React.useCallback(
    (expired = false, isCrossTabLogout = false) => {
      incrementLogoutEpoch();
      void queryClient.cancelQueries();
      queryClient.clear();
      setUser(null);
      setStatus("unauthenticated");
      setSessionExpired(expired);
      setExplicitLogout(isCrossTabLogout);
    },
    [queryClient]
  );

  React.useEffect(() => {
    registerApiAuthHandlers({
      refreshAccessToken: refreshAccessTokenOnly,
      onSessionExpired: () => {
        handleForcedLogout(true);
        broadcastAuthSyncEvent("SESSION_REVOKED");
      },
    });
  }, [handleForcedLogout]);

  React.useEffect(() => {
    let active = true;

    const unsubscribe = subscribeAuthSyncEvents((event) => {
      if (!active) {
        return;
      }
      if (event.type === "LOGOUT" || event.type === "SESSION_REVOKED") {
        handleForcedLogout(event.type === "SESSION_REVOKED", event.type === "LOGOUT");
        return;
      }
      if (event.type === "SESSION_UPDATED") {
        // Skip reactive cross-tab refresh if this tab is already signed in or if Web Locks
        // cannot serialize concurrent tabs (prevents multi-tab refresh token replay in legacy browsers).
        if (isAuthenticatedRef.current || !supportsCrossTabRefreshLock()) {
          return;
        }
        void (async () => {
          const epochAtStart = getLogoutEpoch();
          try {
            const refreshed = await performCoordinatedRefresh();
            if (!active || getLogoutEpoch() !== epochAtStart) {
              return;
            }
            if (refreshed) {
              setUser(refreshed.user);
              setStatus("authenticated");
              setSessionExpired(false);
              setExplicitLogout(false);
              queryClient.setQueryData(authKeys.me(), refreshed.user);
            }
          } catch {
            // Keep existing state if background cross-tab sync fails silently.
          }
        })();
      }
    });

    const restoreSession = async () => {
      try {
        const restored = await performCoordinatedRefresh();
        if (!active) {
          return;
        }
        if (restored) {
          setUser(restored.user);
          setStatus("authenticated");
          setSessionExpired(false);
          queryClient.setQueryData(authKeys.me(), restored.user);
        } else {
          setUser(null);
          setStatus("unauthenticated");
        }
      } catch {
        if (!active) {
          return;
        }
        setUser(null);
        setStatus("unauthenticated");
      }
    };

    void restoreSession();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [handleForcedLogout, queryClient]);

  const login = React.useCallback(
    async (payload: LoginPayload): Promise<CurrentUser> => {
      const response = await loginUser(payload);
      setUser(response.user);
      setStatus("authenticated");
      setSessionExpired(false);
      setExplicitLogout(false);
      queryClient.setQueryData(authKeys.me(), response.user);
      return response.user;
    },
    [queryClient]
  );

  const logout = React.useCallback(async () => {
    setExplicitLogout(true);
    await queryClient.cancelQueries();
    const result = await logoutCurrentSession();
    queryClient.clear();
    setUser(null);
    setStatus("unauthenticated");
    setSessionExpired(false);
    return result;
  }, [queryClient]);

  const logoutAll = React.useCallback(async () => {
    setExplicitLogout(true);
    await queryClient.cancelQueries();
    const result = await logoutAllSessions();
    queryClient.clear();
    setUser(null);
    setStatus("unauthenticated");
    setSessionExpired(false);
    return result;
  }, [queryClient]);

  const refreshUser = React.useCallback(async (): Promise<CurrentUser | null> => {
    const epochAtStart = getLogoutEpoch();
    try {
      const freshUser = await getCurrentUser();
      if (getLogoutEpoch() !== epochAtStart) {
        return null;
      }
      setUser(freshUser);
      setStatus("authenticated");
      queryClient.setQueryData(authKeys.me(), freshUser);
      return freshUser;
    } catch (error) {
      if (getLogoutEpoch() !== epochAtStart) {
        return null;
      }
      if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
        handleForcedLogout(true);
        return null;
      }
      throw error;
    }
  }, [handleForcedLogout, queryClient]);

  const clearSessionExpired = React.useCallback(() => {
    setSessionExpired(false);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated" && user !== null,
      isInitializing: status === "initializing",
      sessionExpired,
      explicitLogout,
      clearSessionExpired,
      login,
      logout,
      logoutAll,
      refreshUser,
    }),
    [
      user,
      status,
      sessionExpired,
      explicitLogout,
      clearSessionExpired,
      login,
      logout,
      logoutAll,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useOptionalAuth(): AuthContextValue | null {
  return React.useContext(AuthContext);
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
