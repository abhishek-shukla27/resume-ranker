"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { createWorkspace } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ApiError, mapAuthError } from "@/lib/errors";
import { getNextRoute } from "@/lib/routing";

export default function OnboardingPage() {
  const router = useRouter();
  const { firebaseUser, me, loading, refreshMe, signOutUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser || !me) {
      router.replace("/");
      return;
    }
    const next = getNextRoute(me);
    if (next !== "/onboarding") {
      router.replace(next);
    }
  }, [firebaseUser, loading, me, router]);

  if (loading || !firebaseUser || !me || getNextRoute(me) !== "/onboarding") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
        <p className="text-base text-[var(--ink-muted)]">Loading...</p>
      </main>
    );
  }

  const needsFullName = !me.full_name.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedOrg = orgName.trim();
    const cleanedName = fullName.trim();

    if (needsFullName && !cleanedName) {
      setError("Enter your name.");
      return;
    }
    if (!cleanedOrg) {
      setError("Enter your company or team name.");
      return;
    }

    setBusy(true);
    try {
      await createWorkspace(cleanedOrg, needsFullName ? cleanedName : undefined);
      await refreshMe(firebaseUser);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.code === "already_onboarded") {
        await refreshMe(firebaseUser);
        router.push("/dashboard");
        return;
      }
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[var(--ink)]">
          Set up your workspace
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Create an organisation for your hiring team.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {needsFullName && (
            <div>
              <label
                htmlFor="onboarding-fullname"
                className="block text-sm font-medium text-[var(--ink)]"
              >
                Your name
              </label>
              <input
                id="onboarding-fullname"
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
          )}

          <div>
            <label
              htmlFor="onboarding-orgname"
              className="block text-sm font-medium text-[var(--ink)]"
            >
              Company or team name
            </label>
            <input
              id="onboarding-orgname"
              type="text"
              autoComplete="organization"
              maxLength={150}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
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
            {busy ? "Creating workspace..." : "Create workspace"}
          </button>
        </form>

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
