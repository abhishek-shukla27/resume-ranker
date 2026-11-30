import * as React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Override height with a Tailwind class like h-6 */
  height?: string;
  /** Override width with a Tailwind class like w-48 */
  width?: string;
}

/**
 * Animated shimmer skeleton for loading states.
 * Usage: <Skeleton height="h-4" width="w-48" />
 */
export function Skeleton({
  height = "h-4",
  width = "w-full",
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <div
      role="presentation"
      aria-hidden="true"
      className={[
        "skeleton-shimmer rounded-[var(--radius-panel)]",
        height,
        width,
        className,
      ].join(" ")}
      {...props}
    />
  );
}

/** Pre-built skeleton for the dashboard layout (auth loading state) */
export function DashboardSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-5" aria-label="Loading…">
      {/* Input panel skeleton */}
      <div className="space-y-4 md:col-span-2">
        <Skeleton height="h-40" />
        <Skeleton height="h-32" />
        <Skeleton height="h-12" width="w-40" />
      </div>
      {/* Report panel skeleton */}
      <div className="space-y-4 md:col-span-3">
        <Skeleton height="h-64" />
      </div>
    </div>
  );
}
