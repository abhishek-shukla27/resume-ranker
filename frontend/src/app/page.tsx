"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { SampleRankingCard } from "@/components/SampleRankingCard";
import { SignInPanel } from "@/components/SignInPanel";
import { useAuth } from "@/lib/auth-context";
import { getNextRoute } from "@/lib/routing";

export default function HomePage() {
  const router = useRouter();
  const { me, loading } = useAuth();

  useEffect(() => {
    if (!loading && me) {
      router.replace(getNextRoute(me));
    }
  }, [loading, me, router]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--ink)]"
          >
            Resume Ranker
          </Link>
          <Link
            href="/sign-in"
            className="text-sm font-medium text-[var(--signal-blue)] underline underline-offset-2"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-6">
              <div className="space-y-3">
                <h1 className="text-3xl leading-tight font-semibold text-[var(--ink)] sm:text-4xl">
                  Compare candidate resumes against your job description
                </h1>
                <p className="max-w-[60ch] text-base text-[var(--ink-muted)]">
                  Keep shortlisted resumes in one workspace and review ranked
                  matches with clear reasons from each document.
                </p>
              </div>

              <SignInPanel />
            </div>

            <div className="lg:col-span-6">
              <SampleRankingCard />
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--line)] bg-[var(--surface)]">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
            <div>
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                How it works
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-base text-[var(--ink-muted)]">
                <li>Save a job description for the role.</li>
                <li>Add 10 to 20 resumes from selected candidates.</li>
                <li>Read the ranked list and decide who to interview.</li>
              </ol>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                What you get
              </h2>
              <p className="mt-3 max-w-[60ch] text-base text-[var(--ink-muted)]">
                Ranked candidates with the reason behind each score, along with
                contact details pulled out of each resume.
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-[var(--ink)]">
                  How we treat resumes
                </h2>
                <span className="rounded border border-[var(--caution-amber)] px-1.5 py-0.5 text-xs font-semibold text-[var(--caution-amber-text)]">
                  Draft
                </span>
              </div>
              <p className="mt-3 max-w-[60ch] text-base text-[var(--ink-muted)]">
                Resumes stay private to your organisation. You can delete them,
                and they are not used to train anything.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--paper)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-[var(--ink-muted)] sm:px-6">
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy
            </Link>
            <Link href="/terms" className="underline underline-offset-2">
              Terms
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-[var(--caution-amber)] px-1.5 py-0.5 text-xs font-semibold text-[var(--caution-amber-text)]">
              Draft
            </span>
            <span>Contact: owner@example.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
