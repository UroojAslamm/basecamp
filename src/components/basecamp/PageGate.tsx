"use client";

import type { ReactNode } from "react";
import { useHydrated } from "@/lib/useDB";

/**
 * App pages read localStorage and the local clock, so they render only after hydration.
 * The server sends a shimmering skeleton of the page shape instead — no seed-data flash,
 * no locale/timezone mismatches.
 */
export function PageGate({ children, variant = "page" }: { children: ReactNode; variant?: "page" | "split" }) {
  const ready = useHydrated();
  if (ready) return <>{children}</>;
  if (variant === "split")
    return (
      <div className="flex h-[calc(100dvh-4rem-var(--app-bottom))]" aria-busy="true" aria-label="Loading">
        <div className="hidden lg:flex w-[320px] shrink-0 border-r border-border bg-surface-container-high/60 p-5 flex-col gap-4">
          <div className="bc-skeleton h-8 w-40" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bc-skeleton h-11" />
          ))}
        </div>
        <div className="flex-1 p-6 flex flex-col gap-5">
          <div className="bc-skeleton h-9 w-56" />
          <div className="bc-skeleton h-8 w-80" />
          <div className="bc-skeleton flex-1" />
        </div>
      </div>
    );
  return (
    <div className="px-container-padding-mobile sm:px-gutter py-space-xl flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="bc-skeleton h-4 w-32" />
      <div className="bc-skeleton h-11 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bc-skeleton h-28" />
        ))}
      </div>
      <div className="bc-skeleton h-80" />
    </div>
  );
}
