"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth-context";
import { getNextRoute } from "@/lib/routing";

export default function DashboardPage() {
  const router = useRouter();
  const { firebaseUser, me, loading, signOutUser } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser || !me) {
      router.replace("/");
      return;
    }
    const next = getNextRoute(me);
    if (next !== "/dashboard") {
      router.replace(next);
    }
  }, [firebaseUser, loading, me, router]);

  if (loading || !firebaseUser || !me || getNextRoute(me) !== "/dashboard") {
    return (
      <main className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4">
        <p className="text-base text-[var(--ink-muted)]">Loading...</p>
      </main>
    );
  }

  const orgName = me.organizations[0]?.name ?? "Workspace";
  const displayIdentity =
    me.full_name || me.email || me.phone_number || "Signed-in user";

  async function handleSignOut() {
    await signOutUser();
    router.push("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--ink)]">
            {orgName}
          </span>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-[var(--ink-muted)] sm:inline">
              {displayIdentity}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="h-9 cursor-pointer rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper)]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-lg rounded-xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center shadow-xs">
          <h1 className="text-2xl font-semibold text-[var(--ink)]">
            No jobs yet
          </h1>
          <p className="mt-2 text-base text-[var(--ink-muted)]">
            Jobs will hold a job description and the resumes you compare.
          </p>

          <div className="mt-6 flex flex-col items-center gap-2">
            <button
              type="button"
              disabled
              className="h-11 cursor-not-allowed rounded-lg bg-[var(--signal-blue)] px-5 text-base font-medium text-white opacity-50"
            >
              Create job
            </button>
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Coming soon
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
