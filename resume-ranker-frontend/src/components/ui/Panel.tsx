import * as React from "react";

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: React.ElementType;
}

/**
 * Base panel: ink-deep background, 16px radius, ink-line border.
 * Use as a wrapper for dashboard sections or any "card" surface.
 */
export function Panel({
  as: Tag = "div",
  className = "",
  children,
  ...props
}: PanelProps) {
  return (
    <Tag
      className={[
        "rounded-[var(--radius-panel)] border border-[var(--color-ink-line)] bg-[var(--color-ink-deep)] p-6",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </Tag>
  );
}
