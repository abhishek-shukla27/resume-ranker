"use client";

import { sendEmailVerification } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { mapAuthError } from "@/lib/errors";
import { getNextRoute } from "@/lib/routing";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { firebaseUser, me, loading, refreshMe, signOutUser } = useAuth();

  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser) {
      router.replace("/");
      return;
    }
    if (me && (me.sign_in_provider !== "password" || me.email_verified)) {
      router.replace(getNextRoute(me));
    }
  }, [firebaseUser, loading, me, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function handleResend() {
    if (!firebaseUser || cooldown > 0) return;
    setError(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      await sendEmailVerification(firebaseUser);
      setCooldown(30);
      setStatusMessage("A new verification email has been sent.");
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckVerified() {
    if (!firebaseUser) return;
    setError(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      await firebaseUser.reload();
      await firebaseUser.getIdToken(true);
      const updated = await refreshMe(firebaseUser);
      if (updated && updated.email_verified) {
        router.push(getNextRoute(updated));
      } else {
        setError(
          "Your email is not verified yet. Open the link in your inbox, then try again.",
        );
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading || !firebaseUser) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
        <p className="text-base text-[var(--ink-muted)]">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[var(--ink)]">
          Verify your email
        </h1>
        <p className="mt-2 text-base text-[var(--ink-muted)]">
          Check your inbox at{" "}
          <span className="font-medium text-[var(--ink)]">
            {firebaseUser.email || me?.email}
          </span>{" "}
          and open the verification link to continue.
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleCheckVerified}
            className="h-11 w-full cursor-pointer rounded-lg bg-[var(--signal-blue)] px-4 text-base font-medium text-white transition-colors hover:bg-[var(--signal-blue-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Checking..." : "I have verified"}
          </button>

          <button
            type="button"
            disabled={busy || cooldown > 0}
            onClick={handleResend}
            className="h-11 w-full cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend"}
          </button>
        </div>

        <div className="mt-4 min-h-5" aria-live="polite">
          {statusMessage && (
            <p className="text-sm font-medium text-[var(--match-green-text)]">
              {statusMessage}
            </p>
          )}
          {error && (
            <p className="text-sm font-medium text-[var(--error-red)]">
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 border-t border-[var(--line)] pt-4 text-center">
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="cursor-pointer text-sm font-medium text-[var(--ink-muted)] underline underline-offset-2"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}
