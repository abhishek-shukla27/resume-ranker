import type { CSSProperties } from "react";

interface SampleCandidate {
  rank: number;
  name: string;
  score: number;
  note: string;
  initialOffsetPx: number;
}

const SAMPLE_CANDIDATES: SampleCandidate[] = [
  {
    rank: 1,
    name: "Ananya Rao",
    score: 92,
    note: "Matches Python, Django and PostgreSQL requirements",
    initialOffsetPx: 112,
  },
  {
    rank: 2,
    name: "Vikram Nair",
    score: 86,
    note: "Strong API delivery; limited Redis experience noted",
    initialOffsetPx: -56,
  },
  {
    rank: 3,
    name: "Meera Kulkarni",
    score: 79,
    note: "Solid SQL background; missing CI deployment detail",
    initialOffsetPx: 112,
  },
  {
    rank: 4,
    name: "Rohan Verma",
    score: 71,
    note: "General backend experience; no Django listed",
    initialOffsetPx: -112,
  },
  {
    rank: 5,
    name: "Neha Iyer",
    score: 64,
    note: "Mostly frontend focus; fewer backend matches",
    initialOffsetPx: -56,
  },
];

export function SampleRankingCard() {
  return (
    <aside
      aria-label="Sample candidate ranking"
      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <div>
          <span className="inline-block rounded-md border border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]">
            Sample
          </span>
          <h2 className="mt-1.5 text-lg font-semibold text-[var(--ink)]">
            Backend engineer shortlist
          </h2>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Fictional data
        </span>
      </div>

      <ol className="mt-4 space-y-3" aria-label="Sample ranked candidates">
        {SAMPLE_CANDIDATES.map((candidate) => {
          const rowStyle = {
            "--row-offset": `${candidate.initialOffsetPx}px`,
          } as CSSProperties;
          const barStyle = {
            "--bar-target": `${candidate.score}%`,
          } as CSSProperties;

          return (
            <li
              key={candidate.name}
              style={rowStyle}
              className="sample-row-animate rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold tabular-nums text-[var(--ink-muted)]">
                    #{candidate.rank}
                  </span>
                  <span className="text-sm font-semibold text-[var(--ink)]">
                    {candidate.name}
                  </span>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[var(--match-green-text)]">
                  {candidate.score}%
                </span>
              </div>

              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
                aria-hidden="true"
              >
                <div
                  style={barStyle}
                  className="sample-bar-animate h-full rounded-full bg-[var(--match-green)]"
                />
              </div>

              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                {candidate.note}
              </p>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
