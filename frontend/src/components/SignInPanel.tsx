"use client";

import {
  GoogleAuthProvider,
  OAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  type ConfirmationResult,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  GoogleIcon,
  MailIcon,
  MicrosoftIcon,
  PhoneIcon,
} from "@/components/ProviderIcons";
import { useAuth } from "@/lib/auth-context";
import { mapAuthError } from "@/lib/errors";
import { getFirebaseAuth } from "@/lib/firebase";
import { getNextRoute } from "@/lib/routing";

const COUNTRY_CODES = [
  { label: "India (+91)", code: "+91" },
  { label: "United States (+1)", code: "+1" },
  { label: "United Kingdom (+44)", code: "+44" },
  { label: "Singapore (+65)", code: "+65" },
  { label: "Australia (+61)", code: "+61" },
];

export function SignInPanel() {
  const router = useRouter();
  const { authError, setAuthError, clearAuthError, refreshMe } = useAuth();

  const [busyMethod, setBusyMethod] = useState<string | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null,
  );
  const [resendCooldown, setResendCooldown] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  function getOrCreateRecaptcha(): RecaptchaVerifier {
    if (recaptchaVerifierRef.current) {
      return recaptchaVerifierRef.current;
    }
    const auth = getFirebaseAuth();
    const container = recaptchaContainerRef.current;
    if (!container) {
      throw new Error("reCAPTCHA container missing");
    }
    const verifier = new RecaptchaVerifier(auth, container, {
      size: "invisible",
    });
    recaptchaVerifierRef.current = verifier;
    return verifier;
  }

  async function finishSignIn(overrideUser: Parameters<typeof refreshMe>[0]) {
    const profile = await refreshMe(overrideUser);
    if (profile) {
      router.push(getNextRoute(profile));
    }
  }

  async function handleGoogle() {
    clearAuthError();
    setLocalError(null);
    setBusyMethod("google");
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await finishSignIn(result.user);
    } catch (err) {
      setLocalError(mapAuthError(err));
    } finally {
      setBusyMethod(null);
    }
  }

  async function handleMicrosoft() {
    clearAuthError();
    setLocalError(null);
    setBusyMethod("microsoft");
    const auth = getFirebaseAuth();
    const provider = new OAuthProvider("microsoft.com");
    try {
      const result = await signInWithPopup(auth, provider);
      await finishSignIn(result.user);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code ?? "")
          : "";
      if (code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          setLocalError(mapAuthError(redirectErr));
        }
      } else {
        setLocalError(mapAuthError(err));
      }
    } finally {
      setBusyMethod(null);
    }
  }

  async function sendPhoneOtp() {
    clearAuthError();
    setLocalError(null);
    const digits = phoneLocal.replace(/\D/g, "");
    if (digits.length < 6) {
      setLocalError("Enter a valid phone number.");
      return;
    }
    const fullNumber = `${countryCode}${digits}`;
    setBusyMethod("phone-send");
    try {
      const auth = getFirebaseAuth();
      const verifier = getOrCreateRecaptcha();
      const result = await signInWithPhoneNumber(auth, fullNumber, verifier);
      setConfirmation(result);
      setResendCooldown(30);
    } catch (err) {
      setLocalError(mapAuthError(err));
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    } finally {
      setBusyMethod(null);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmation) return;
    clearAuthError();
    setLocalError(null);
    const cleaned = otpCode.trim();
    if (cleaned.length !== 6) {
      setLocalError("Enter the 6-digit code sent to your phone.");
      return;
    }
    setBusyMethod("phone-verify");
    try {
      const cred = await confirmation.confirm(cleaned);
      await finishSignIn(cred.user);
    } catch (err) {
      setLocalError(mapAuthError(err));
    } finally {
      setBusyMethod(null);
    }
  }

  const displayedError = localError || authError;
  const isBusy = busyMethod !== null;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
      <h2 className="text-lg font-semibold text-[var(--ink)]">
        Sign in to get started
      </h2>

      <div className="mt-4 space-y-3">
        {/* 1. Continue with Google */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={isBusy}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          <span>
            {busyMethod === "google"
              ? "Signing in with Google..."
              : "Continue with Google"}
          </span>
        </button>

        {/* 2. Continue with Microsoft */}
        <button
          type="button"
          onClick={handleMicrosoft}
          disabled={isBusy}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <MicrosoftIcon />
          <span>
            {busyMethod === "microsoft"
              ? "Signing in with Microsoft..."
              : "Continue with Microsoft"}
          </span>
        </button>

        {/* 3. Continue with phone number */}
        <button
          type="button"
          onClick={() => {
            setAuthError(null);
            setLocalError(null);
            setPhoneOpen((prev) => !prev);
          }}
          disabled={isBusy}
          aria-expanded={phoneOpen}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PhoneIcon />
          <span>Continue with phone number</span>
        </button>

        {phoneOpen && (
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4">
            {!confirmation ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPhoneOtp();
                }}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="phone-country"
                    className="block text-sm font-medium text-[var(--ink)]"
                  >
                    Country
                  </label>
                  <select
                    id="phone-country"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    disabled={isBusy}
                    className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="phone-number-input"
                    className="block text-sm font-medium text-[var(--ink)]"
                  >
                    Phone number
                  </label>
                  <input
                    id="phone-number-input"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="9876543210"
                    value={phoneLocal}
                    onChange={(e) => setPhoneLocal(e.target.value)}
                    disabled={isBusy}
                    required
                    className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="h-10 w-full cursor-pointer rounded-md bg-[var(--signal-blue)] px-4 text-base font-medium text-white transition-colors hover:bg-[var(--signal-blue-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busyMethod === "phone-send" ? "Sending code..." : "Send code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div>
                  <label
                    htmlFor="phone-otp-input"
                    className="block text-sm font-medium text-[var(--ink)]"
                  >
                    6-digit verification code
                  </label>
                  <input
                    id="phone-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    disabled={isBusy}
                    required
                    className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base tracking-widest tabular-nums text-[var(--ink)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="h-10 w-full cursor-pointer rounded-md bg-[var(--signal-blue)] px-4 text-base font-medium text-white transition-colors hover:bg-[var(--signal-blue-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busyMethod === "phone-verify"
                    ? "Verifying..."
                    : "Verify code"}
                </button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    disabled={isBusy || resendCooldown > 0}
                    onClick={() => void sendPhoneOtp()}
                    className="cursor-pointer font-medium text-[var(--signal-blue)] underline underline-offset-2 disabled:cursor-not-allowed disabled:text-[var(--ink-muted)] disabled:no-underline"
                  >
                    {resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : "Resend code"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setConfirmation(null);
                      setOtpCode("");
                      setLocalError(null);
                    }}
                    className="cursor-pointer text-[var(--ink-muted)] underline underline-offset-2"
                  >
                    Change number
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* 4. Create account with email */}
        <Link
          href="/create-account"
          className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)]"
        >
          <MailIcon />
          <span>Create account with email</span>
        </Link>
      </div>

      <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-[var(--signal-blue)] underline underline-offset-2"
        >
          Sign in
        </Link>
      </p>

      <div className="mt-3 min-h-5" aria-live="polite">
        {displayedError && (
          <p className="text-sm font-medium text-[var(--error-red)]">
            {displayedError}
          </p>
        )}
      </div>

      <div ref={recaptchaContainerRef} />
    </div>
  );
}
