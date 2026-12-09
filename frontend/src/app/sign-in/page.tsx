"use client";

import { signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { mapAuthError } from "@/lib/errors";
import { getFirebaseAuth } from "@/lib/firebase";
import { getNextRoute } from "@/lib/routing";

export default function SignInPage() {
  const router = useRouter();
  const { authError, clearAuthError, refreshMe } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearAuthError();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const profile = await refreshMe(cred.user);
      if (profile) {
        router.push(getNextRoute(profile));
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const displayedError = error || authError;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[var(--ink)]">Sign in</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Sign in with your email and password.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="signin-email"
              className="block text-sm font-medium text-[var(--ink)]"
            >
              Email
            </label>
            <input
              id="signin-email"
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
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="block text-sm font-medium text-[var(--ink)]"
              >
                Password
              </label>
              <Link
                href="/reset-password"
                className="text-sm font-medium text-[var(--signal-blue)] underline underline-offset-2"
              >
                Forgot password
              </Link>
            </div>
            <div className="relative mt-1">
              <input
                id="signin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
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
          </div>

          <div className="min-h-5" aria-live="polite">
            {displayedError && (
              <p className="text-sm font-medium text-[var(--error-red)]">
                {displayedError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full cursor-pointer rounded-lg bg-[var(--signal-blue)] px-4 text-base font-medium text-white transition-colors hover:bg-[var(--signal-blue-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-2 text-center text-sm text-[var(--ink-muted)]">
          <p>
            New to Resume Ranker?{" "}
            <Link
              href="/create-account"
              className="font-medium text-[var(--signal-blue)] underline underline-offset-2"
            >
              Create account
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
