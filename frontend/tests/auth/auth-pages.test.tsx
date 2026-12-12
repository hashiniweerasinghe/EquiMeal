import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { LoginForm } from "@/features/auth/components/login-form";
import { RegisterForm } from "@/features/auth/components/register-form";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { VerifyEmailView } from "@/features/auth/components/verify-email-view";
import { ApiClientError } from "@/lib/api-client";
import * as authService from "@/services/auth.service";

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
  }),
  useSearchParams: () => currentSearchParams,
  usePathname: () => "/login",
}));

function renderWithAuth(ui: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>
  );
}

describe("Frontend Authentication Pages & Forms (Phase 06.6)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
    window.history.replaceState(null, "", "/");
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(authService, "performCoordinatedRefresh").mockResolvedValue(null);
  });

  it("renders LoginForm, validates fields, toggles password visibility, and supports EMAIL_NOT_VERIFIED resend", async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, "loginUser").mockRejectedValueOnce(
      new ApiClientError("Verify email", 403, "EMAIL_NOT_VERIFIED")
    );
    const resendSpy = vi.spyOn(authService, "resendVerification").mockResolvedValueOnce({
      status: "ACCEPTED",
      message: "If your email is pending verification, we sent a fresh link.",
      timestamp: "2026-12-11T10:00:00Z",
    });

    renderWithAuth(<LoginForm />);

    const emailInput = await screen.findByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/^Password/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: "Show password" });
    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.type(emailInput, "unverified@example.com");
    await user.type(passwordInput, "some-valid-passphrase-15");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByText("Email verification required")).toBeInTheDocument();
    });

    const resendBtn = screen.getByRole("button", { name: "Resend Verification Email" });
    await user.click(resendBtn);

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledWith({ email: "unverified@example.com" });
      expect(screen.getByText(/we sent a fresh link/i)).toBeInTheDocument();
    });
  });

  it("renders RegisterForm with 4 public roles, excludes ADMIN, handles role fields and 202 confirmation", async () => {
    const user = userEvent.setup();
    currentSearchParams = new URLSearchParams("role=NGO");
    vi.spyOn(authService, "getDistricts").mockResolvedValueOnce([
      { id: 1, code: "LK-11", nameEn: "Colombo", province: "Western" },
      { id: 7, code: "LK-21", nameEn: "Kandy", province: "Central" },
    ]);
    const registerSpy = vi.spyOn(authService, "registerUser").mockResolvedValueOnce({
      status: "ACCEPTED",
      message: "Registration received. Check your email for verification instructions.",
      timestamp: "2026-12-11T10:00:00Z",
    });

    renderWithAuth(<RegisterForm />);

    expect(await screen.findByRole("button", { name: /NGO Partner/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.queryByRole("button", { name: /Admin/i })).not.toBeInTheDocument();

    expect(screen.getByLabelText(/NGO Organization Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Official Registration Number/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/First Name/i), "Nimali");
    await user.type(screen.getByLabelText(/Last Name/i), "Silva");
    await user.type(screen.getByLabelText(/Email Address/i), "ngo-partner@example.com");

    await user.click(screen.getByRole("combobox", { name: /District \(Sri Lanka\)/i }));
    await user.click(await screen.findByRole("option", { name: /Colombo/i }));

    await user.type(screen.getByLabelText(/NGO Organization Name/i), "Colombo Relief Trust");
    await user.type(screen.getByLabelText(/Official Registration Number/i), "NGO-9921");

    await user.click(screen.getByRole("combobox", { name: /Organization Classification/i }));
    await user.click(await screen.findByRole("option", { name: /Community Kitchen/i }));

    await user.type(screen.getByLabelText(/^Password/i), "sustainable community share 2026");
    await user.type(
      screen.getByLabelText(/^Confirm Password/i),
      "sustainable community share 2026"
    );

    await user.click(screen.getByRole("button", { name: "Create EquiMeal Account" }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Registration request received")).toBeInTheDocument();
      expect(
        screen.getByText(/administrator verification before operational/i)
      ).toBeInTheDocument();
    });
  });

  it("shows graceful retry banner if districts fail to load on RegisterForm", async () => {
    vi.spyOn(authService, "getDistricts").mockRejectedValueOnce(
      new ApiClientError("Down", 0, "NETWORK_ERROR")
    );

    renderWithAuth(<RegisterForm />);

    await waitFor(() => {
      expect(screen.getByText("Unable to load Sri Lankan districts")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Retry loading districts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create EquiMeal Account" })).toBeDisabled();
  });

  it("matches primary submit button styling cleanly between LoginForm and RegisterForm", async () => {
    vi.spyOn(authService, "getDistricts").mockResolvedValueOnce([
      { id: 1, code: "LK-11", nameEn: "Colombo", province: "Western" },
    ]);

    const { unmount } = renderWithAuth(<LoginForm />);
    const signInClass = (await screen.findByRole("button", { name: "Sign In" })).className;
    unmount();

    renderWithAuth(<RegisterForm />);
    const registerButton = await screen.findByRole("button", {
      name: "Create EquiMeal Account",
    });

    await waitFor(() => {
      expect(registerButton).toBeEnabled();
    });
    expect(registerButton.className).toBe(signInClass);
  });

  it("reads VerifyEmailView #token fragment, scrubs URL history, and requires explicit button click", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/verify-email#token=verify-secret-token-123");

    const verifySpy = vi.spyOn(authService, "verifyEmail").mockResolvedValueOnce({
      status: "VERIFIED",
      message: "Your email has been verified.",
      accountStatus: "ACTIVE",
      approvalStatus: "PENDING",
      adminApprovalRequired: true,
      timestamp: "2026-12-11T10:00:00Z",
    });

    render(<VerifyEmailView />);

    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(verifySpy).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole("button", { name: "Verify My Email" });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({ token: "verify-secret-token-123" });
      expect(screen.getByText("Email verified successfully")).toBeInTheDocument();
      expect(
        screen.getByText(/administrator must approve your organization or volunteer profile/i)
      ).toBeInTheDocument();
    });
  });

  it("handles ForgotPasswordForm and ResetPasswordForm with hash fragment scrubbing", async () => {
    const user = userEvent.setup();
    const forgotSpy = vi.spyOn(authService, "forgotPassword").mockResolvedValueOnce({
      status: "ACCEPTED",
      message: "If an eligible account exists, password reset instructions have been sent.",
      timestamp: "2026-12-11T10:00:00Z",
    });

    const { unmount } = render(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText(/Registered Email Address/i), "member@example.com");
    await user.click(screen.getByRole("button", { name: "Send Password Reset Link" }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith({ email: "member@example.com" });
      expect(screen.getByText("Check your email for reset instructions")).toBeInTheDocument();
    });
    unmount();

    window.history.replaceState(null, "", "/reset-password#token=reset-frag-456");
    const resetSpy = vi.spyOn(authService, "resetPassword").mockResolvedValueOnce({
      status: "PASSWORD_RESET",
      message: "Your password has been updated.",
      timestamp: "2026-12-11T10:00:00Z",
    });

    render(<ResetPasswordForm />);
    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });

    const form = screen.getByRole("button", { name: "Update Password" }).closest("form")!;
    await user.type(
      within(form).getByLabelText(/^New Password/i),
      "brand-new-long-passphrase-2026"
    );
    await user.type(
      within(form).getByLabelText(/^Confirm New Password/i),
      "brand-new-long-passphrase-2026"
    );
    await user.click(screen.getByRole("button", { name: "Update Password" }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: "reset-frag-456",
        newPassword: "brand-new-long-passphrase-2026",
      });
      expect(screen.getByText("Password updated successfully")).toBeInTheDocument();
    });
  });
});
