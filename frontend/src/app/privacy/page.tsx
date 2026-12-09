import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-8">
        <span className="inline-block rounded border border-[var(--caution-amber)] px-2 py-0.5 text-xs font-semibold text-[var(--caution-amber-text)]">
          Draft, to be replaced before launch
        </span>
        <h1 className="mt-3 text-3xl font-semibold text-[var(--ink)]">
          Privacy policy
        </h1>
        <p className="mt-4 text-base text-[var(--ink-muted)]">
          This placeholder page outlines planned privacy commitments for
          Resume Ranker. Uploaded resumes will remain private to your
          organisation, can be deleted by your team, and are not used to train
          external models.
        </p>
        <p className="mt-6">
          <Link
            href="/"
            className="text-sm font-medium text-[var(--signal-blue)] underline underline-offset-2"
          >
            Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}
