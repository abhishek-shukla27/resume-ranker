import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();
const replaceMock = vi.fn();

const mockSignInWithPhoneNumber = vi.fn();
const mockSignInWithPopup = vi.fn();
const mockCreateUserWithEmailAndPassword = vi.fn();
const mockUpdateProfile = vi.fn();
const mockSendEmailVerification = vi.fn();
const mockRecaptchaClear = vi.fn();
const mockRefreshMe = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("firebase/auth", () => {
  class MockGoogleAuthProvider {}
  class MockOAuthProvider {
    constructor(public providerId: string) {}
  }
  class MockRecaptchaVerifier {
    clear = mockRecaptchaClear;
  }
  return {
    GoogleAuthProvider: MockGoogleAuthProvider,
    OAuthProvider: MockOAuthProvider,
    RecaptchaVerifier: MockRecaptchaVerifier,
    signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
    signInWithRedirect: vi.fn(),
    signInWithPhoneNumber: (...args: unknown[]) =>
      mockSignInWithPhoneNumber(...args),
    createUserWithEmailAndPassword: (...args: unknown[]) =>
      mockCreateUserWithEmailAndPassword(...args),
    updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
    sendEmailVerification: (...args: unknown[]) =>
      mockSendEmailVerification(...args),
  };
});

vi.mock("@/lib/firebase", () => ({
  getFirebaseAuth: () => ({ currentUser: null }),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    firebaseUser: null,
    me: null,
    loading: false,
    authError: null,
    clearAuthError: vi.fn(),
    setAuthError: vi.fn(),
    refreshMe: mockRefreshMe,
    signOutUser: vi.fn(),
  }),
}));

import CreateAccountPage from "@/app/create-account/page";
import { SignInPanel } from "@/components/SignInPanel";
import { getNextRoute } from "@/lib/routing";
import type { MeResponse } from "@/lib/types";

describe("CreateAccountPage validation", () => {
  beforeEach(() => {
    mockCreateUserWithEmailAndPassword.mockReset();
  });

  it("rejects bad email and short password without calling Firebase", async () => {
    const user = userEvent.setup();
    render(<CreateAccountPage />);

    await user.type(screen.getByLabelText("Full name"), "Priya Sharma");
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "short123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
    expect(mockCreateUserWithEmailAndPassword).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "priya@example.com");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      screen.getByText("Password must be at least 10 characters long."),
    ).toBeTruthy();
    expect(mockCreateUserWithEmailAndPassword).not.toHaveBeenCalled();
  });
});

describe("Phone sign-in flow", () => {
  beforeEach(() => {
    mockSignInWithPhoneNumber.mockReset();
    mockRefreshMe.mockReset();
    pushMock.mockReset();
  });

  it("sends code, shows wrong-code message, and shows 30s resend cooldown", async () => {
    const user = userEvent.setup();
    const confirmMock = vi
      .fn()
      .mockRejectedValueOnce({ code: "auth/invalid-verification-code" });
    mockSignInWithPhoneNumber.mockResolvedValue({ confirm: confirmMock });

    render(<SignInPanel />);

    await user.click(
      screen.getByRole("button", { name: /continue with phone number/i }),
    );
    const countrySelect = screen.getByLabelText("Country") as HTMLSelectElement;
    expect(countrySelect.value).toBe("+91");

    await user.type(screen.getByLabelText("Phone number"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    expect(mockSignInWithPhoneNumber).toHaveBeenCalledWith(
      expect.anything(),
      "+919876543210",
      expect.anything(),
    );

    const resendBtn = screen.getByRole("button", {
      name: /resend code in 30s/i,
    }) as HTMLButtonElement;
    expect(resendBtn.disabled).toBe(true);

    await user.type(
      screen.getByLabelText("6-digit verification code"),
      "000000",
    );
    await user.click(screen.getByRole("button", { name: "Verify code" }));

    expect(
      screen.getByText(
        "That verification code is incorrect. Check the code and try again.",
      ),
    ).toBeTruthy();
  });

  it("routes after sign-in based on /me result", async () => {
    const user = userEvent.setup();
    mockSignInWithPopup.mockResolvedValue({ user: { uid: "u1" } });

    const cases: Array<[MeResponse, string]> = [
      [
        {
          id: "1",
          email: "u@example.com",
          email_verified: false,
          phone_number: null,
          full_name: "User",
          sign_in_provider: "password",
          organizations: [],
          needs_onboarding: true,
        },
        "/verify-email",
      ],
      [
        {
          id: "1",
          email: "u@example.com",
          email_verified: true,
          phone_number: null,
          full_name: "User",
          sign_in_provider: "google.com",
          organizations: [],
          needs_onboarding: true,
        },
        "/onboarding",
      ],
      [
        {
          id: "1",
          email: "u@example.com",
          email_verified: true,
          phone_number: null,
          full_name: "User",
          sign_in_provider: "google.com",
          organizations: [{ id: "org-1", name: "Acme", role: "owner" }],
          needs_onboarding: false,
        },
        "/dashboard",
      ],
    ];

    for (const [me, expectedRoute] of cases) {
      expect(getNextRoute(me)).toBe(expectedRoute);
      mockRefreshMe.mockResolvedValueOnce(me);
      pushMock.mockReset();

      const { unmount } = render(<SignInPanel />);
      await user.click(
        screen.getByRole("button", { name: /continue with google/i }),
      );
      expect(pushMock).toHaveBeenCalledWith(expectedRoute);
      unmount();
    }
  });
});
