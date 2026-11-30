/**
 * Landing page — server component shell.
 * Phase 1: header + footer wired; section placeholders for phases 2–4.
 */
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main id="main-content" className="flex-1">
        {/* ── Hero (Phase 2 / 3) ───────────────────────────────── */}
        <section
          aria-labelledby="hero-heading"
          className="flex min-h-svh items-center"
          style={{ background: "var(--color-ink)" }}
        >
          <div className="content-container section-pad">
            <h1
              id="hero-heading"
              className="display text-hero text-[var(--color-paper)] max-w-[16ch]"
            >
              See your resume against the job, line by line.
            </h1>
            <p
              className="mt-6 text-body-lg text-[var(--color-mist)] max-w-[55ch]"
            >
              Upload your resume and paste a job description. Get an estimated
              ATS score, what to fix, and a rewritten Word file.
            </p>
            {/* CTA placeholder — Phase 2 will swap in LoginButton */}
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a
                href="/dashboard"
                className="inline-flex h-12 items-center justify-center rounded-[999px] bg-[var(--color-marker)] px-6 font-semibold text-[var(--color-ink)] transition-all hover:-translate-y-0.5 active:translate-y-px"
              >
                Continue with Google
              </a>
              <a
                href="#how-it-works"
                className="text-[var(--color-mist)] text-sm font-medium hover:text-[var(--color-paper)] transition-colors underline underline-offset-4"
              >
                See how it works
              </a>
            </div>
          </div>
        </section>

        {/* ── Scroll story (Phase 4) ───────────────────────────── */}
        <section
          id="how-it-works"
          aria-label="How Resume Ranker works"
          className="section-pad"
          style={{ background: "var(--color-ink)" }}
        >
          <div className="content-container">
            <h2 className="display text-h2 text-[var(--color-paper)]">
              How it works
            </h2>
            <p className="mt-4 text-[var(--color-mist)] text-body-lg max-w-[55ch]">
              The 3D scroll story will appear here in Phase 4.
            </p>
          </div>
        </section>

        {/* ── What you get (Phase 2) ───────────────────────────── */}
        <section
          aria-labelledby="whatyouget-heading"
          className="section-pad"
          style={{ background: "var(--color-ink-deep)" }}
        >
          <div className="content-container">
            <h2
              id="whatyouget-heading"
              className="display text-h2 text-[var(--color-paper)]"
            >
              What you get
            </h2>
            <p className="mt-4 text-[var(--color-mist)] text-body-lg max-w-[55ch]">
              Sample report will appear here in Phase 2.
            </p>
          </div>
        </section>

        {/* ── Questions / FAQ (Phase 2) ────────────────────────── */}
        <section
          id="questions"
          aria-labelledby="faq-heading"
          className="section-pad"
          style={{ background: "var(--color-ink)" }}
        >
          <div className="content-container">
            <h2
              id="faq-heading"
              className="display text-h2 text-[var(--color-paper)]"
            >
              Questions
            </h2>
            <p className="mt-4 text-[var(--color-mist)] text-body-lg max-w-[55ch]">
              FAQ accordion will appear here in Phase 2.
            </p>
          </div>
        </section>

        {/* ── Final call (Phase 2) ─────────────────────────────── */}
        <section
          aria-label="Call to action"
          className="on-marker"
          style={{ background: "var(--color-marker)" }}
        >
          <div className="content-container section-pad flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="display text-h2 text-[var(--color-ink)] max-w-[22ch]">
              Check your resume before the next application.
            </p>
            <a
              href="/dashboard"
              className="shrink-0 inline-flex h-12 items-center justify-center rounded-[999px] border border-[var(--color-ink)] bg-transparent px-6 font-semibold text-[var(--color-ink)] transition-all hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)] active:translate-y-px"
            >
              Continue with Google
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
