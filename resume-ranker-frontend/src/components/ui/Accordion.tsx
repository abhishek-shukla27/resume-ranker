"use client";

import { ChevronDown } from "lucide-react";
import * as React from "react";

export interface AccordionItem {
  id: string;
  question: React.ReactNode;
  answer: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  className?: string;
}

/**
 * Accessible FAQ accordion built on <details>/<summary>.
 * No JS state needed — the browser manages open/closed.
 * CSS animates the chevron via the [open] selector.
 */
export function Accordion({ items, className = "" }: AccordionProps) {
  return (
    <div
      className={["divide-y divide-[var(--color-ink-line)]", className].join(" ")}
    >
      {items.map((item) => (
        <details key={item.id} className="group">
          <summary
            className={[
              "flex cursor-pointer list-none items-center justify-between gap-4",
              "py-5 text-[var(--color-paper)] font-medium text-base",
              "hover:text-white transition-colors",
              // remove default marker in Safari
              "[&::-webkit-details-marker]:hidden",
            ].join(" ")}
          >
            <span>{item.question}</span>
            <ChevronDown
              size={20}
              strokeWidth={1.75}
              aria-hidden
              className="shrink-0 text-[var(--color-mist)] transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <div className="pb-5 text-[var(--color-mist)] text-base leading-relaxed">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
