import type { EquiMealRole } from "@/config/navigation";

export type PublicUserRole = Exclude<EquiMealRole, "ADMIN">;

export type AccountStatus = "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

export type ApprovalStatus = "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED";

export type LocaleCode = "EN" | "SI" | "TA";

export type DonorType =
  "INDIVIDUAL" | "HOTEL" | "RESTAURANT" | "SUPERMARKET" | "FARM" | "CATERER" | "BUSINESS";

export interface CsrfTokenResponse {
  token: string;
  headerName: string;
  parameterName: string;
}

export interface CurrentUser {
  userId: string;
  email: string;
  fullName: string;
  firstName: string;
  lastName: string;
  role: EquiMealRole;
  status: AccountStatus;
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
  operationallyApproved: boolean;
  preferredLocale: LocaleCode;
}

export interface AuthTokenResponse {
  tokenType: string;
  accessToken: string;
  expiresAt: string;
  expiresIn: number;
  user: CurrentUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface DonorRegistrationDetails {
  donorType: DonorType;
  organizationName?: string;
  businessRegNo?: string;
}

export interface NgoRegistrationDetails {
  organizationName: string;
  registrationNumber: string;
  ngoType: string;
  capacityServings?: number;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: PublicUserRole;
  districtId: number;
  phone?: string;
  addressLine?: string;
  preferredLocale?: LocaleCode;
  donorProfile?: DonorRegistrationDetails;
  ngoProfile?: NgoRegistrationDetails;
}

export interface RegisterResponse {
  status: string;
  message: string;
  timestamp: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface VerifyEmailResponse {
  status: string;
  message: string;
  accountStatus: AccountStatus;
  approvalStatus: ApprovalStatus;
  adminApprovalRequired: boolean;
  timestamp: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface ResendVerificationResponse {
  status: string;
  message: string;
  timestamp: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  status: string;
  message: string;
  timestamp: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  status: string;
  message: string;
  timestamp: string;
}

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";
