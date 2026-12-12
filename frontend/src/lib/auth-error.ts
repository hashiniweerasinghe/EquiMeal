import { ApiClientError } from "@/lib/api-client";

export interface MappedAuthError {
  title: string;
  message: string;
  code: string;
  canResendVerification: boolean;
  isRateLimited: boolean;
  isTokenExpiredOrUsed: boolean;
}

const AUTH_ERROR_MESSAGES: Record<string, { title: string; message: string }> = {
  INVALID_CREDENTIALS: {
    title: "Incorrect email or password",
    message:
      "The email address or password you entered did not match our records. Please try again.",
  },
  EMAIL_NOT_VERIFIED: {
    title: "Email verification required",
    message:
      "Please verify your email address before signing in. You can request a fresh verification link below.",
  },
  ACCOUNT_SUSPENDED: {
    title: "Account suspended",
    message:
      "This account is currently suspended. Please contact an EquiMeal administrator if you believe this is an error.",
  },
  ACCOUNT_DEACTIVATED: {
    title: "Account deactivated",
    message: "This account has been deactivated and cannot be accessed.",
  },
  ACCOUNT_RESTRICTED: {
    title: "Account action restricted",
    message: "This account cannot complete the requested action due to its current account status.",
  },
  VERIFICATION_TOKEN_INVALID: {
    title: "Invalid verification link",
    message:
      "This email verification link is invalid or malformed. Request a new verification email to continue.",
  },
  VERIFICATION_TOKEN_USED: {
    title: "Verification link already used",
    message: "This email verification link has already been used or superseded by a newer request.",
  },
  VERIFICATION_TOKEN_EXPIRED: {
    title: "Verification link expired",
    message: "This verification link has expired. Please request a fresh verification email below.",
  },
  RESET_TOKEN_INVALID: {
    title: "Invalid reset link",
    message:
      "This password reset link is invalid or incomplete. Request a new password reset link below.",
  },
  RESET_TOKEN_USED: {
    title: "Reset link already used",
    message:
      "This password reset link has already been used or superseded. Please request a new reset link.",
  },
  RESET_TOKEN_EXPIRED: {
    title: "Reset link expired",
    message: "This password reset link has expired. Please request a new password reset link.",
  },
  RATE_LIMIT_EXCEEDED: {
    title: "Too many attempts",
    message: "Too many requests were received in a short time. Please wait a moment and try again.",
  },
  CSRF_TOKEN_INVALID: {
    title: "Security session refreshed",
    message: "Your security check expired. Please submit your request once more.",
  },
  UNTRUSTED_ORIGIN: {
    title: "Request blocked",
    message: "This request origin is not permitted by the server security policy.",
  },
  ADMIN_REGISTRATION_FORBIDDEN: {
    title: "Role not permitted",
    message: "Administrator accounts cannot be created through public registration.",
  },
  ACCESS_DENIED: {
    title: "Access denied",
    message: "You do not have permission to view this resource.",
  },
  NETWORK_ERROR: {
    title: "Backend connection unavailable",
    message:
      "Unable to reach the EquiMeal authentication service right now. Please check your connection and try again.",
  },
  TIMEOUT: {
    title: "Request timed out",
    message: "The authentication server took too long to respond. Please try again.",
  },
};

export function mapAuthError(error: unknown): MappedAuthError {
  if (error instanceof ApiClientError) {
    const code = error.code || "HTTP_ERROR";
    const preset = AUTH_ERROR_MESSAGES[code];
    return {
      title: preset?.title ?? "Unable to complete request",
      message: preset?.message ?? error.message,
      code,
      canResendVerification: code === "EMAIL_NOT_VERIFIED",
      isRateLimited: code === "RATE_LIMIT_EXCEEDED" || error.status === 429,
      isTokenExpiredOrUsed:
        code === "VERIFICATION_TOKEN_USED" ||
        code === "VERIFICATION_TOKEN_EXPIRED" ||
        code === "RESET_TOKEN_USED" ||
        code === "RESET_TOKEN_EXPIRED",
    };
  }

  return {
    title: "Unexpected error",
    message: "Something went wrong while processing your request. Please try again.",
    code: "UNKNOWN_ERROR",
    canResendVerification: false,
    isRateLimited: false,
    isTokenExpiredOrUsed: false,
  };
}
