import Link from "next/link";

// Year is stable for a given build — hardcode to avoid new Date() prerender error.
const YEAR = 2026;

export function Footer() {
  return (
    <footer className="bg-[var(--color-ink-deep)] border-t border-[var(--color-ink-line)]">
      <div className="content-container flex flex-col items-center justify-between gap-4 py-8 sm:flex-row">
        {/* Wordmark */}
        <Link
          href="/"
          className="display-semibold text-[var(--color-paper)] text-base hover:text-white transition-colors"
          aria-label="Resume Ranker — home"
        >
          Resume Ranker
        </Link>

        {/* Links + copyright */}
        <div className="flex flex-col items-center gap-2 text-[var(--color-mist)] text-sm sm:flex-row sm:gap-6">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-paper)] transition-colors"
          >
            GitHub
          </a>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>© {YEAR} Resume Ranker</span>
        </div>
      </div>
    </footer>
  );
}
