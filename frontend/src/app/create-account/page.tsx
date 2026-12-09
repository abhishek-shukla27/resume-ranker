"use client";

import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { mapAuthError } from "@/lib/errors";
import { getFirebaseAuth } from "@/lib/firebase";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateAccountPage() {
  const router = useRouter();
  const { refreshMe } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedPasswordLen = password.length;
  const strengthText =
    trimmedPasswordLen === 0
      ? "Minimum 10 characters."
      : trimmedPasswordLen < 10
        ? `${10 - trimmedPasswordLen} more characters needed.`
        : trimmedPasswordLen >= 14
          ? "Strong password length."
          : "Meets minimum length.";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedName = fullName.trim();
    const cleanedEmail = email.trim();

    if (!cleanedName) {
      setError("Enter your full name.");
      return;
    }
    if (!EMAIL_PATTERN.test(cleanedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }

    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const cred = await createUserWithEmailAndPassword(
        auth,
        cleanedEmail,
        password,
      );
      await updateProfile(cred.user, { displayName: cleanedName });
      await sendEmailVerification(cred.user);
      await refreshMe(cred.user);
      router.push("/verify-email");
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[var(--ink)]">
          Create account
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          We will send a verification link to your email.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="create-name"
              className="block text-sm font-medium text-[var(--ink)]"
            >
              Full name
            </label>
            <input
              id="create-name"
              type="text"
              autoComplete="name"
              maxLength={150}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={busy}
              required
              className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="create-email"
              className="block text-sm font-medium text-[var(--ink)]"
            >
              Email
            </label>
            <input
              id="create-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
              required
              className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="create-password"
              className="block text-sm font-medium text-[var(--ink)]"
            >
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="create-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                required
                className="h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 pr-16 text-base text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-2 cursor-pointer px-2 text-sm font-medium text-[var(--ink-muted)]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {strengthText}
            </p>
          </div>

          <div className="min-h-5" aria-live="polite">
            {error && (
              <p className="text-sm font-medium text-[var(--error-red)]">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full cursor-pointer rounded-lg bg-[var(--signal-blue)] px-4 text-base font-medium text-white transition-colors hover:bg-[var(--signal-blue-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-2 text-center text-sm text-[var(--ink-muted)]">
          <p>
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-[var(--signal-blue)] underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
          <p>
            <Link href="/" className="underline underline-offset-2">
              Other sign-in options
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
