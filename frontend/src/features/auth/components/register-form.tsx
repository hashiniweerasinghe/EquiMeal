"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  HeartHandshake,
  Mail,
  PackagePlus,
  RefreshCw,
  ShieldAlert,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/feedback/alert";
import { Spinner } from "@/components/feedback/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PasswordInput } from "@/features/auth/components/password-input";
import { PasswordRequirements } from "@/features/auth/components/password-requirements";
import { useAuth } from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import { mapAuthError, type MappedAuthError } from "@/lib/auth-error";
import { getRoleDashboardPath } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import { authKeys } from "@/services/auth-query-keys";
import { getDistricts, registerUser } from "@/services/auth.service";
import type { DonorType, PublicUserRole, RegisterPayload } from "@/types/auth";
import {
  DONOR_TYPES,
  NGO_TYPE_OPTIONS,
  ORGANIZATION_DONOR_TYPES,
  PUBLIC_USER_ROLES,
  registerSchema,
  type RegisterFormValues,
} from "@/validations/auth";

const ROLE_CARDS: Array<{
  role: PublicUserRole;
  label: string;
  description: string;
  policyNote: string;
  icon: LucideIcon;
  tone: "green" | "amber";
}> = [
  {
    role: "DONOR",
    label: "Food Donor",
    description:
      "Individuals, restaurants, hotels, markets, farms, or businesses with surplus food.",
    policyNote: "Requires email verification before signing in.",
    icon: PackagePlus,
    tone: "green",
  },
  {
    role: "BENEFICIARY",
    label: "Beneficiary",
    description: "Households or individuals seeking equitable, nutrition-aware food support.",
    policyNote: "Requires email verification before signing in.",
    icon: HeartHandshake,
    tone: "amber",
  },
  {
    role: "NGO",
    label: "NGO Partner",
    description: "Community kitchens, food banks, and relief organizations coordinating aid.",
    policyNote: "Requires email verification and mandatory administrator approval.",
    icon: Building2,
    tone: "green",
  },
  {
    role: "VOLUNTEER",
    label: "Volunteer",
    description: "Community members assisting with verified pickup and delivery coordination.",
    policyNote: "Requires email verification and administrator approval for deliveries.",
    icon: Truck,
    tone: "amber",
  },
];

const DONOR_TYPE_LABELS: Record<DonorType, string> = {
  INDIVIDUAL: "Individual Donor",
  HOTEL: "Hotel / Hospitality",
  RESTAURANT: "Restaurant / Cafe",
  SUPERMARKET: "Supermarket / Grocer",
  FARM: "Farm / Producer",
  CATERER: "Caterer",
  BUSINESS: "Corporate / Business",
};

const NGO_TYPE_LABELS: Record<(typeof NGO_TYPE_OPTIONS)[number], string> = {
  COMMUNITY_KITCHEN: "Community Kitchen",
  FOOD_BANK: "Food Bank",
  CHARITABLE_TRUST: "Charitable Trust",
  RELIEF_ORGANIZATION: "Relief Organization",
  SOCIAL_ENTERPRISE: "Social Enterprise",
  OTHER: "Other Registered Non-Profit",
};

function parseRoleQueryParam(rawRole: string | null): PublicUserRole {
  if (!rawRole) {
    return "DONOR";
  }
  const normalized = rawRole.trim().toUpperCase();
  return (PUBLIC_USER_ROLES as readonly string[]).includes(normalized)
    ? (normalized as PublicUserRole)
    : "DONOR";
}

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isInitializing } = useAuth();

  const initialRole = parseRoleQueryParam(searchParams.get("role"));

  const [submitError, setSubmitError] = React.useState<MappedAuthError | null>(null);
  const [submittedState, setSubmittedState] = React.useState<{
    message: string;
    role: PublicUserRole;
    email: string;
  } | null>(null);

  const districtsQuery = useQuery({
    queryKey: authKeys.districts(),
    queryFn: getDistricts,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: initialRole,
      firstName: "",
      lastName: "",
      email: "",
      districtId: "",
      phone: "",
      addressLine: "",
      donorType: "INDIVIDUAL",
      donorOrganizationName: "",
      donorBusinessRegNo: "",
      ngoOrganizationName: "",
      ngoRegistrationNumber: "",
      ngoType: "",
      ngoCapacityServings: "",
      password: "",
      confirmPassword: "",
    },
  });

  React.useEffect(() => {
    const queryRole = searchParams.get("role");
    if (queryRole) {
      setValue("role", parseRoleQueryParam(queryRole));
    }
  }, [searchParams, setValue]);

  React.useEffect(() => {
    if (!isInitializing && isAuthenticated && user) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [isAuthenticated, isInitializing, router, user]);

  const selectedRole = useWatch({ control, name: "role" });
  const selectedDonorType = useWatch({ control, name: "donorType" });
  const watchedEmail = useWatch({ control, name: "email" });
  const watchedPassword = useWatch({ control, name: "password" });

  const activeRoleCard = ROLE_CARDS.find((card) => card.role === selectedRole) ?? ROLE_CARDS[0]!;
  const isOrganizationDonor =
    selectedRole === "DONOR" &&
    selectedDonorType !== undefined &&
    ORGANIZATION_DONOR_TYPES.includes(selectedDonorType);

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);

    const payload: RegisterPayload = {
      role: values.role,
      fullName: `${values.firstName.trim()} ${values.lastName.trim()}`.trim(),
      email: values.email.trim(),
      districtId: Number(values.districtId),
      password: values.password,
      preferredLocale: "EN",
      ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
      ...(values.addressLine?.trim() ? { addressLine: values.addressLine.trim() } : {}),
      ...(values.role === "DONOR" && values.donorType
        ? {
            donorProfile: {
              donorType: values.donorType,
              ...(values.donorOrganizationName?.trim()
                ? { organizationName: values.donorOrganizationName.trim() }
                : {}),
              ...(values.donorBusinessRegNo?.trim()
                ? { businessRegNo: values.donorBusinessRegNo.trim() }
                : {}),
            },
          }
        : {}),
      ...(values.role === "NGO"
        ? {
            ngoProfile: {
              organizationName: values.ngoOrganizationName?.trim() ?? "",
              registrationNumber: values.ngoRegistrationNumber?.trim() ?? "",
              ngoType: values.ngoType?.trim() ?? "",
              ...(values.ngoCapacityServings?.trim()
                ? { capacityServings: Number(values.ngoCapacityServings.trim()) }
                : {}),
            },
          }
        : {}),
    };

    try {
      const response = await registerUser(payload);
      setSubmittedState({
        message: response.message,
        role: values.role,
        email: payload.email,
      });
    } catch (error) {
      if (error instanceof ApiClientError && error.fieldErrors) {
        const fieldMap: Record<string, keyof RegisterFormValues> = {
          email: "email",
          password: "password",
          fullName: "firstName",
          districtId: "districtId",
          phone: "phone",
          addressLine: "addressLine",
          "donorProfile.donorType": "donorType",
          "donorProfile.organizationName": "donorOrganizationName",
          "donorProfile.businessRegNo": "donorBusinessRegNo",
          "ngoProfile.organizationName": "ngoOrganizationName",
          "ngoProfile.registrationNumber": "ngoRegistrationNumber",
          "ngoProfile.ngoType": "ngoType",
          "ngoProfile.capacityServings": "ngoCapacityServings",
        };

        for (const [backendField, message] of Object.entries(error.fieldErrors)) {
          const targetField = fieldMap[backendField];
          if (targetField) {
            setError(targetField, { message });
          }
        }
      }
      setSubmitError(mapAuthError(error));
    }
  };

  if (isInitializing || isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <Spinner size="md" label="Checking session status" />
        <p className="text-sm text-[var(--text-secondary)]">
          {isAuthenticated ? "Redirecting to your dashboard…" : "Preparing registration…"}
        </p>
      </div>
    );
  }

  if (submittedState) {
    return (
      <div className="space-y-5">
        <Alert variant="success">
          <AlertTitle>Registration request received</AlertTitle>
          <AlertDescription>{submittedState.message}</AlertDescription>
        </Alert>

        <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-light)] text-[var(--brand-primary)]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Check your email to verify your address
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                If your account for <span className="font-medium">{submittedState.email}</span> is
                eligible for registration, a verification link has been sent. Verification links
                expire after 24 hours.
              </p>
            </div>
          </div>

          {(submittedState.role === "NGO" || submittedState.role === "VOLUNTEER") && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--info-border)] bg-[var(--info-light)] p-3.5 text-xs leading-relaxed text-[var(--info-foreground)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                After confirming your email, {submittedState.role === "NGO" ? "NGO" : "Volunteer"}{" "}
                accounts also require administrator verification before operational features are
                unlocked.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild className="flex-1" size="lg">
            <Link href="/login">Go to Sign In</Link>
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => setSubmittedState(null)}>
            Register Another Account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {submitError ? (
        <Alert variant="error">
          <AlertTitle>{submitError.title}</AlertTitle>
          <AlertDescription>{submitError.message}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Role selection */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-[var(--text-primary)]">
            Choose your community role <span className="text-[var(--error)]">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ROLE_CARDS.map((item) => {
              const isSelected = selectedRole === item.role;
              const RoleIcon = item.icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setValue("role", item.role, { shouldValidate: true })}
                  aria-pressed={isSelected}
                  className={cn(
                    "group flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none disabled:opacity-50",
                    isSelected
                      ? "border-[var(--button-primary)] bg-gradient-to-br from-[var(--green-light)]/75 via-[var(--surface)] to-[var(--amber-light)]/45 shadow-[var(--shadow-sm)] ring-2 ring-[var(--brand-green)]/15"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand-green)]/40 hover:bg-[var(--surface-muted)]/70"
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                          isSelected
                            ? "bg-[image:var(--gradient-forest)] text-white shadow-xs"
                            : item.tone === "amber"
                              ? "border border-[var(--amber-border)] bg-[var(--amber-light)] text-[var(--amber-foreground)]"
                              : "bg-[var(--green-light)] text-[var(--brand-primary)]"
                        )}
                      >
                        <RoleIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.label}
                      </span>
                    </span>
                    {isSelected ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[var(--button-primary)]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.role?.message ? (
            <p role="alert" className="text-xs font-medium text-[var(--error)]">
              {errors.role.message}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Badge
              variant={selectedRole === "NGO" || selectedRole === "VOLUNTEER" ? "info" : "neutral"}
            >
              Verification Policy
            </Badge>
            <span>{activeRoleCard.policyNote}</span>
          </div>
        </fieldset>

        {/* Personal Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="register-first-name"
            label="First Name"
            required
            error={errors.firstName?.message}
          >
            <Input
              autoComplete="given-name"
              placeholder="Kamal"
              disabled={isSubmitting}
              {...register("firstName")}
            />
          </FormField>

          <FormField
            id="register-last-name"
            label="Last Name"
            required
            error={errors.lastName?.message}
          >
            <Input
              autoComplete="family-name"
              placeholder="Perera"
              disabled={isSubmitting}
              {...register("lastName")}
            />
          </FormField>
        </div>

        <FormField id="register-email" label="Email Address" required error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            disabled={isSubmitting}
            {...register("email")}
          />
        </FormField>

        {/* District selector backed by GET /api/v1/districts */}
        <div className="space-y-2">
          {districtsQuery.isError ? (
            <Alert variant="warning">
              <AlertTitle>Unable to load Sri Lankan districts</AlertTitle>
              <AlertDescription className="space-y-2">
                <span className="block">
                  The backend reference service could not be reached. Please verify the server is
                  running before completing registration.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void districtsQuery.refetch()}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry loading districts
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <FormField
              id="register-district"
              label="District (Sri Lanka)"
              required
              hint={districtsQuery.isLoading ? "Loading all 25 Sri Lankan districts…" : undefined}
              error={errors.districtId?.message}
            >
              {(controlProps) => (
                <Controller
                  name="districtId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting || districtsQuery.isLoading}
                    >
                      <SelectTrigger
                        id={controlProps.id}
                        aria-describedby={controlProps["aria-describedby"]}
                        aria-invalid={controlProps["aria-invalid"]}
                      >
                        <SelectValue
                          placeholder={
                            districtsQuery.isLoading ? "Loading districts…" : "Select your district"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {(districtsQuery.data ?? []).map((district) => (
                          <SelectItem key={district.id} value={String(district.id)}>
                            {district.nameEn} ({district.province})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="register-phone"
            label="Phone Number"
            hint="Optional"
            error={errors.phone?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder="+94 77 123 4567"
              disabled={isSubmitting}
              {...register("phone")}
            />
          </FormField>

          <FormField
            id="register-address"
            label="Street / Area Address"
            hint="Optional"
            error={errors.addressLine?.message}
          >
            <Input
              autoComplete="street-address"
              placeholder="City or town locality"
              disabled={isSubmitting}
              {...register("addressLine")}
            />
          </FormField>
        </div>

        {/* Donor role fields */}
        {selectedRole === "DONOR" && (
          <div className="space-y-4 rounded-xl border border-[var(--brand-green)]/25 bg-[var(--green-light)]/25 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
              <PackagePlus className="h-4 w-4 text-[var(--brand-green)]" aria-hidden="true" />
              Donor Details
            </h2>

            <FormField
              id="register-donor-type"
              label="Donor Category"
              required
              error={errors.donorType?.message}
            >
              {(controlProps) => (
                <Controller
                  name="donorType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "INDIVIDUAL"}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger
                        id={controlProps.id}
                        aria-describedby={controlProps["aria-describedby"]}
                        aria-invalid={controlProps["aria-invalid"]}
                      >
                        <SelectValue placeholder="Select donor category" />
                      </SelectTrigger>
                      <SelectContent>
                        {DONOR_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {DONOR_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>

            {isOrganizationDonor && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="register-donor-org"
                  label="Organization / Business Name"
                  required
                  error={errors.donorOrganizationName?.message}
                >
                  <Input
                    placeholder="Green Valley Bakery"
                    disabled={isSubmitting}
                    {...register("donorOrganizationName")}
                  />
                </FormField>

                <FormField
                  id="register-donor-reg-no"
                  label="Business Registration No."
                  hint="Optional"
                  error={errors.donorBusinessRegNo?.message}
                >
                  <Input
                    placeholder="BR-12345"
                    disabled={isSubmitting}
                    {...register("donorBusinessRegNo")}
                  />
                </FormField>
              </div>
            )}
          </div>
        )}

        {/* NGO role fields */}
        {selectedRole === "NGO" && (
          <div className="space-y-4 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-light)]/25 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
              <Building2 className="h-4 w-4 text-[var(--amber-foreground)]" aria-hidden="true" />
              NGO &amp; Community Organization Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="register-ngo-name"
                label="NGO Organization Name"
                required
                error={errors.ngoOrganizationName?.message}
              >
                <Input
                  placeholder="Colombo Food Relief Trust"
                  disabled={isSubmitting}
                  {...register("ngoOrganizationName")}
                />
              </FormField>

              <FormField
                id="register-ngo-reg-no"
                label="Official Registration Number"
                required
                error={errors.ngoRegistrationNumber?.message}
              >
                <Input
                  placeholder="NGO-SL-0042"
                  disabled={isSubmitting}
                  {...register("ngoRegistrationNumber")}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="register-ngo-type"
                label="Organization Classification"
                required
                error={errors.ngoType?.message}
              >
                {(controlProps) => (
                  <Controller
                    name="ngoType"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id={controlProps.id}
                          aria-describedby={controlProps["aria-describedby"]}
                          aria-invalid={controlProps["aria-invalid"]}
                        >
                          <SelectValue placeholder="Select classification" />
                        </SelectTrigger>
                        <SelectContent>
                          {NGO_TYPE_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {NGO_TYPE_LABELS[opt]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
              </FormField>

              <FormField
                id="register-ngo-capacity"
                label="Daily Serving Capacity"
                hint="Optional estimate (meals/servings)"
                error={errors.ngoCapacityServings?.message}
              >
                <Input
                  type="number"
                  min={1}
                  max={1000000}
                  placeholder="250"
                  disabled={isSubmitting}
                  {...register("ngoCapacityServings")}
                />
              </FormField>
            </div>
          </div>
        )}

        {/* Password & Confirmation */}
        <div className="space-y-4">
          <FormField
            id="register-password"
            label="Password"
            required
            error={errors.password?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Minimum 15-character passphrase"
              disabled={isSubmitting}
              aria-describedby="register-password-requirements"
              {...register("password")}
            />
          </FormField>

          <PasswordRequirements
            id="register-password-requirements"
            password={watchedPassword ?? ""}
            email={watchedEmail}
          />

          <FormField
            id="register-confirm-password"
            label="Confirm Password"
            required
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              autoComplete="new-password"
              placeholder="Re-enter your passphrase"
              disabled={isSubmitting}
              {...register("confirmPassword")}
            />
          </FormField>
        </div>

        <Button
          type="submit"
          variant="brandGradient"
          className="w-full"
          size="lg"
          isLoading={isSubmitting}
          loadingText="Creating your account…"
          disabled={districtsQuery.isError}
        >
          Create EquiMeal Account
        </Button>

        <p className="text-center text-xs leading-relaxed text-[var(--text-secondary)]">
          Public registration is limited to Food Donors, Beneficiaries, NGOs, and Volunteers.
          Administrator accounts are provisioned strictly through internal governance controls.
        </p>
      </form>

      <p className="border-t border-[var(--border)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[var(--brand-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
