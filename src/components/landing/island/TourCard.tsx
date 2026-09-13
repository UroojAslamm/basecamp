import Link from "next/link";
import type { Stop } from "./tour";
import { kicker } from "../ui";

/** One small, real-looking result per area — the proof under each claim. */
function Result({ id }: { id: Stop["id"] }) {
  switch (id) {
    case "learn":
      return (
        <div className="flex flex-col gap-space-sm">
          <span className={`text-foreground-muted ${kicker}`}>Library · CS301</span>
          <span className="font-headline-sm text-headline-sm text-secondary">Lecture 7 — Raft consensus</span>
          <span className="lp-tnum border-t border-border pt-space-sm font-tabular-counter text-tabular-counter text-foreground-muted">
            12 notes · 8 practice questions · 42:18 transcribed
          </span>
        </div>
      );
    case "plan":
      return (
        <div className="flex items-center gap-space-md">
          <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[2px] bg-tertiary-fixed text-on-tertiary-fixed">
            <span className="font-label-kicker text-label-kicker uppercase leading-none">Oct</span>
            <span className="lp-tnum font-label-lg text-label-lg leading-tight">14</span>
          </span>
          <span className="flex flex-col">
            <span className="font-label-lg text-label-lg text-secondary">ECON210 Midterm</span>
            <span className="font-body-sm text-body-sm text-foreground-muted">Split into 5 study sessions</span>
          </span>
        </div>
      );
    case "spend":
      return (
        <div className="flex flex-col gap-space-sm">
          <span className="flex items-baseline justify-between gap-space-md">
            <span className="font-body-md text-body-md text-on-surface-variant">Food, this month</span>
            <span className="lp-tnum font-headline-sm text-headline-sm text-secondary">$184.20</span>
          </span>
          <span className="h-1 overflow-hidden rounded-[2px] bg-surface-container-highest" role="img" aria-label="62% of food budget used">
            <span className="block h-full w-[62%] bg-primary-container" />
          </span>
          <span className="lp-tnum font-tabular-counter text-tabular-counter text-foreground-muted">62% of a $300 budget · 11 days left</span>
        </div>
      );
    case "ask":
      return (
        <div className="flex flex-col gap-space-sm">
          <span className="font-body-md text-body-md text-on-surface">“How much have I spent on food this month?”</span>
          <span className="flex items-center gap-space-sm border-t border-border pt-space-sm font-label-md text-label-md text-foreground-muted">
            Routed to
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-border px-2 py-1 text-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-container" aria-hidden />
              Vault
            </span>
          </span>
        </div>
      );
  }
}

export function TourCardBody({ stop, headingId, headingLevel = "h2" }: { stop: Stop; headingId?: string; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <>
      <p className={`lp-card-item flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
        <span className="lp-tnum text-primary-container">{stop.n}</span>
        {stop.area} · {stop.verb}
      </p>
      <H id={headingId} className="lp-card-item font-headline-md text-headline-md text-secondary lg:text-headline-lg lg:font-headline-lg">{stop.title}</H>
      <p className="lp-card-item font-body-md text-body-md text-on-surface-variant">{stop.body}</p>
      <div className="lp-card-item rounded-[2px] border border-border bg-surface-container-low p-space-md">
        <Result id={stop.id} />
      </div>
      <Link
        href={stop.href}
        className="lp-card-item group inline-flex w-fit items-center gap-1.5 font-label-lg text-label-lg text-primary-container transition-colors hover:text-primary"
      >
        {stop.cta}
        <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden>
          arrow_forward
        </span>
      </Link>
    </>
  );
}
