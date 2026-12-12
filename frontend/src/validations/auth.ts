import { z } from "zod";
import type { DonorType, PublicUserRole } from "@/types/auth";
import { emailSchema } from "@/validations/common";

export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

export const PUBLIC_USER_ROLES = [
  "DONOR",
  "BENEFICIARY",
  "NGO",
  "VOLUNTEER",
] as const satisfies readonly PublicUserRole[];

export const DONOR_TYPES = [
  "INDIVIDUAL",
  "HOTEL",
  "RESTAURANT",
  "SUPERMARKET",
  "FARM",
  "CATERER",
  "BUSINESS",
] as const satisfies readonly DonorType[];

export const ORGANIZATION_DONOR_TYPES: readonly DonorType[] = [
  "HOTEL",
  "RESTAURANT",
  "SUPERMARKET",
  "FARM",
  "CATERER",
  "BUSINESS",
];

export const NGO_TYPE_OPTIONS = [
  "COMMUNITY_KITCHEN",
  "FOOD_BANK",
  "CHARITABLE_TRUST",
  "RELIEF_ORGANIZATION",
  "SOCIAL_ENTERPRISE",
  "OTHER",
] as const;

export interface PasswordFeedbackResult {
  hasMinLength: boolean;
  withinMaxLength: boolean;
  notWhitespaceOnly: boolean;
  distinctFromEmail: boolean;
  strengthLabel: "Too short" | "Fair" | "Good" | "Strong";
  isPolicyValid: boolean;
}

/**
 * Mirrors the backend NIST-aligned passphrase policy without inventing client-side composition rules.
 */
export function evaluatePasswordPolicy(password: string, email?: string): PasswordFeedbackResult {
  const hasMinLength = password.length >= PASSWORD_MIN_LENGTH;
  const withinMaxLength = password.length <= PASSWORD_MAX_LENGTH;
  const notWhitespaceOnly = password.trim().length > 0;

  let distinctFromEmail = true;
  if (email && password.length > 0) {
    const normalizedPassword = password.toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const localPart = normalizedEmail.split("@")[0] ?? "";
    if (
      normalizedEmail.length > 0 &&
      (normalizedPassword === normalizedEmail ||
        (localPart.length >= 4 && normalizedPassword.includes(localPart)))
    ) {
      distinctFromEmail = false;
    }
  }

  let strengthLabel: PasswordFeedbackResult["strengthLabel"] = "Too short";
  if (hasMinLength && withinMaxLength && notWhitespaceOnly) {
    if (password.length >= 22) {
      strengthLabel = "Strong";
    } else if (password.length >= 18) {
      strengthLabel = "Good";
    } else {
      strengthLabel = "Fair";
    }
  }

  return {
    hasMinLength,
    withinMaxLength,
    notWhitespaceOnly,
    distinctFromEmail,
    strengthLabel,
    isPolicyValid: hasMinLength && withinMaxLength && notWhitespaceOnly && distinctFromEmail,
  };
}

// Passwords are never trimmed or silently modified.
export const loginPasswordSchema = z
  .string({ error: "Password is required." })
  .min(1, "Password is required.")
  .max(PASSWORD_MAX_LENGTH, `Password must not exceed ${PASSWORD_MAX_LENGTH} characters.`);

export const newPasswordSchema = z
  .string({ error: "Password is required." })
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`)
  .max(PASSWORD_MAX_LENGTH, `Password must not exceed ${PASSWORD_MAX_LENGTH} characters.`)
  .refine((val) => val.trim().length > 0, {
    message: "Password cannot consist only of spaces.",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    role: z.enum(PUBLIC_USER_ROLES, { error: "Please select an account role." }),
    firstName: z
      .string()
      .trim()
      .min(1, "First name is required.")
      .max(70, "First name must not exceed 70 characters."),
    lastName: z
      .string()
      .trim()
      .min(1, "Last name is required.")
      .max(70, "Last name must not exceed 70 characters."),
    email: emailSchema,
    districtId: z
      .string()
      .trim()
      .min(1, "Please select your district.")
      .refine((val) => /^\d+$/.test(val) && Number(val) > 0, {
        message: "Please select a valid Sri Lankan district.",
      }),
    phone: z
      .string()
      .trim()
      .max(25, "Phone number must not exceed 25 characters.")
      .optional()
      .or(z.literal("")),
    addressLine: z
      .string()
      .trim()
      .max(255, "Address must not exceed 255 characters.")
      .optional()
      .or(z.literal("")),
    donorType: z.enum(DONOR_TYPES).optional(),
    donorOrganizationName: z
      .string()
      .trim()
      .max(180, "Organization name must not exceed 180 characters.")
      .optional()
      .or(z.literal("")),
    donorBusinessRegNo: z
      .string()
      .trim()
      .max(80, "Business registration number must not exceed 80 characters.")
      .optional()
      .or(z.literal("")),
    ngoOrganizationName: z
      .string()
      .trim()
      .max(180, "Organization name must not exceed 180 characters.")
      .optional()
      .or(z.literal("")),
    ngoRegistrationNumber: z
      .string()
      .trim()
      .max(80, "Registration number must not exceed 80 characters.")
      .optional()
      .or(z.literal("")),
    ngoType: z
      .string()
      .trim()
      .max(50, "NGO type must not exceed 50 characters.")
      .optional()
      .or(z.literal("")),
    ngoCapacityServings: z.string().trim().optional().or(z.literal("")),
    password: newPasswordSchema,
    confirmPassword: z
      .string({ error: "Please confirm your password." })
      .min(1, "Please confirm your password."),
  })
  .superRefine((data, ctx) => {
    const fullName = `${data.firstName.trim()} ${data.lastName.trim()}`.trim();
    if (fullName.length < 2 || fullName.length > 150) {
      ctx.addIssue({
        code: "custom",
        path: ["firstName"],
        message: "Full name must be between 2 and 150 characters.",
      });
    }

    const policy = evaluatePasswordPolicy(data.password, data.email);
    if (!policy.distinctFromEmail) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password should not contain your email address or username.",
      });
    }

    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }

    if (data.role === "DONOR") {
      if (!data.donorType) {
        ctx.addIssue({
          code: "custom",
          path: ["donorType"],
          message: "Please select a donor category.",
        });
      } else if (
        data.donorType !== "INDIVIDUAL" &&
        (!data.donorOrganizationName || data.donorOrganizationName.trim().length < 2)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["donorOrganizationName"],
          message: "Organization or business name is required for organizational donors.",
        });
      }
    }

    if (data.role === "NGO") {
      if (!data.ngoOrganizationName || data.ngoOrganizationName.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["ngoOrganizationName"],
          message: "NGO organization name is required.",
        });
      }
      if (!data.ngoRegistrationNumber || data.ngoRegistrationNumber.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["ngoRegistrationNumber"],
          message: "NGO registration number is required.",
        });
      }
      if (!data.ngoType || data.ngoType.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["ngoType"],
          message: "Please select an NGO classification.",
        });
      }
      if (data.ngoCapacityServings && data.ngoCapacityServings.trim().length > 0) {
        const parsed = Number(data.ngoCapacityServings);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000000) {
          ctx.addIssue({
            code: "custom",
            path: ["ngoCapacityServings"],
            message: "Serving capacity must be a whole number between 1 and 1,000,000.",
          });
        }
      }
    }
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export type ResendVerificationFormValues = z.infer<typeof resendVerificationSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z
      .string({ error: "Please confirm your new password." })
      .min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
