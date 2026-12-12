import type { EquiMealRole } from "@/config/navigation";

export const ROLE_DASHBOARD_ROUTES: Record<EquiMealRole, string> = {
  DONOR: "/dashboard/donor",
  BENEFICIARY: "/dashboard/beneficiary",
  NGO: "/dashboard/ngo",
  VOLUNTEER: "/dashboard/volunteer",
  ADMIN: "/dashboard/admin",
};

export function getRoleDashboardPath(role: EquiMealRole): string {
  return ROLE_DASHBOARD_ROUTES[role] ?? "/dashboard";
}

/**
 * Validates post-authentication redirect paths so only safe internal relative paths are followed.
 * Rejects protocol-relative URLs, external domains, and control characters.
 */
export function resolveSafeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!candidate) {
    return fallback;
  }

  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://equimeal.local");
    if (parsed.origin !== "https://equimeal.local") {
      return fallback;
    }
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Prevent looping back into auth utility routes right after login.
    if (
      normalized.startsWith("/login") ||
      normalized.startsWith("/register") ||
      normalized.startsWith("/forgot-password") ||
      normalized.startsWith("/reset-password") ||
      normalized.startsWith("/verify-email")
    ) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}
