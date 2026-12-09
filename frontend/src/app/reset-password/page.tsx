"use client";

import { sendPasswordResetEmail } from "firebase/auth";
import Link from "next/link";
import { useState } from "react";

import { getFirebaseAuth } from "@/lib/firebase";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = email.trim();
    if (!EMAIL_PATTERN.test(cleaned)) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, cleaned);
    } catch {
      // Always show the same confirmation so we do not reveal account existence.
    } finally {
      setBusy(false);
      setSubmitted(true);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[var(--ink)]">
          Reset password
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Enter your email to receive a password reset link.
        </p>

        {submitted ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4 text-base text-[var(--ink)]">
              If an account exists for that email, a password reset link has
              been sent.
            </p>
            <Link
              href="/sign-in"
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[var(--signal-blue)] px-4 text-base font-medium text-white"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-[var(--ink)]"
              >
                Email
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                required
                className="mt-1 h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
              />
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
              {busy ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-[var(--ink-muted)]">
          <Link href="/sign-in" className="underline underline-offset-2">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
