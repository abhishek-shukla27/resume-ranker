"use client";

import * as React from "react";

type Variant = "primary" | "secondary" | "secondary-on-paper";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** Render as a different element (e.g. an <a>) while keeping button styles */
  asChild?: boolean;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-[999px] font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-[3px] focus-visible:ring-[var(--color-marker)] focus-visible:ring-offset-[var(--color-ink)] disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  primary:
    // marker bg, ink text, 48px height, lifts 2px hover, presses on click
    "h-12 px-6 text-base bg-[var(--color-marker)] text-[var(--color-ink)] hover:-translate-y-0.5 active:translate-y-px shadow-[0_4px_16px_0_rgba(232,255,90,0.2)]",
  secondary:
    // 1px mist border, paper text — for use on ink surfaces
    "h-12 px-6 text-base border border-[var(--color-mist)] text-[var(--color-paper)] hover:border-[var(--color-paper)] hover:text-white",
  "secondary-on-paper":
    // ink text and border — for use on paper/marker surfaces
    "h-12 px-6 text-base border border-[var(--color-ink)] text-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)] focus-visible:ring-[var(--color-ink)] focus-visible:ring-offset-[var(--color-paper)]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", className = "", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={[baseStyles, variants[variant], className].join(" ")}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

/** Convenience: renders an <a> with button styling */
interface LinkButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: Variant;
}

export function LinkButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: LinkButtonProps) {
  return (
    <a
      className={[baseStyles, variants[variant], className].join(" ")}
      {...props}
    >
      {children}
    </a>
  );
}
