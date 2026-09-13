"use client";

import Link from "next/link";
import { scrollToTarget } from "./motion";
import { kicker } from "./ui";

const PRODUCT = [
  { label: "Agent", href: "/agent" },
  { label: "Study", href: "/study" },
  { label: "Calendar", href: "/calendar" },
  { label: "Finance", href: "/finance" },
];

const PAGE = [
  { label: "Library · Learn", target: "#learn" },
  { label: "Clock tower · Plan", target: "#plan" },
  { label: "Vault · Spend", target: "#spend" },
  { label: "Campfire · Ask", target: "#ask" },
];

const COMPANY = [{ label: "Problem & Solution", href: "/problem-solution" }];

const link = "font-body-sm text-body-sm text-on-surface-variant transition-colors hover:text-primary";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-4 gap-gutter px-container-padding-mobile py-space-3xl md:grid-cols-8 lg:grid-cols-12 lg:px-container-padding-desktop">
        <div className="col-span-4 flex flex-col gap-space-md lg:col-span-6">
          <span className="font-headline-sm text-headline-sm tracking-tight text-secondary">BaseCamp</span>
          <p className="max-w-[36ch] font-body-sm text-body-sm text-foreground-muted">
            An AI student assistant. One island, four areas, one conversation that keeps a semester on track.
          </p>
        </div>

        <nav aria-label="Product" className="col-span-2 flex flex-col gap-space-sm lg:col-span-3">
          <span className={`pb-space-xs text-foreground-muted ${kicker}`}>Product</span>
          {PRODUCT.map((l) => (
            <Link key={l.href} href={l.href} className={link}>
              {l.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="The island" className="col-span-2 flex flex-col gap-space-sm lg:col-span-3">
          <span className={`pb-space-xs text-foreground-muted ${kicker}`}>The island</span>
          {PAGE.map((l) => (
            <a
              key={l.target}
              href={l.target}
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget(l.target);
              }}
              className={link}
            >
              {l.label}
            </a>
          ))}
          {COMPANY.map((l) => (
            <Link key={l.href} href={l.href} className={link}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="col-span-4 flex flex-col gap-space-sm border-t border-border pt-space-lg sm:flex-row sm:items-center sm:justify-between md:col-span-8 lg:col-span-12">
          <span className="lp-tnum font-tabular-counter text-tabular-counter text-foreground-muted">© 2026 BaseCamp · Built for the Designathon</span>
          <span className="font-tabular-counter text-tabular-counter text-foreground-muted">Powered by Google Gemini</span>
        </div>
      </div>
    </footer>
  );
}
