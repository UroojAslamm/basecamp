"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ScrollTrigger, useGSAP, scrollToTarget } from "./motion";
import { Magnetic } from "./Magnetic";
import { btnPrimary, btnSm } from "./ui";

const LINKS = [
  { label: "Learn", target: "#learn" },
  { label: "Plan", target: "#plan" },
  { label: "Spend", target: "#spend" },
  { label: "Ask", target: "#ask" },
];

export function Nav() {
  const ref = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const onLanding = pathname === "/";

  // Transparent over the hero, parchment + hairline once the page moves. Not motion — runs in every mode.
  useGSAP(() => {
    const el = ref.current!;
    ScrollTrigger.create({
      start: 40,
      // Past max so the trigger never deactivates at the very bottom of the page.
      end: () => ScrollTrigger.maxScroll(window) + 1,
      onToggle: (self) => el.toggleAttribute("data-scrolled", self.isActive),
    });
  });

  return (
    <header
      ref={ref}
      className="group fixed inset-x-0 top-0 z-50 h-16 border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-500 data-[scrolled]:border-border data-[scrolled]:bg-surface/90 data-[scrolled]:backdrop-blur-md"
    >
      <nav aria-label="Primary" className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-container-padding-mobile lg:px-container-padding-desktop">
        <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-secondary">
          BaseCamp
        </Link>

        <ul className="hidden items-center gap-space-xl md:flex">
          {LINKS.map((l) =>
            onLanding ? (
              <li key={l.target}>
                <a
                  href={l.target}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget(l.target);
                  }}
                  className="relative font-label-lg text-label-lg text-secondary transition-colors hover:text-primary after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-primary-container after:transition-transform after:duration-500 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:after:scale-x-100"
                >
                  {l.label}
                </a>
              </li>
            ) : (
              <li key={l.target}>
                <Link
                  href={`/${l.target}`}
                  className="relative font-label-lg text-label-lg text-secondary transition-colors hover:text-primary after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-primary-container after:transition-transform after:duration-500 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:after:scale-x-100"
                >
                  {l.label}
                </Link>
              </li>
            )
          )}
          <li>
            <Link
              href="/problem-solution"
              aria-current={pathname === "/problem-solution" ? "page" : undefined}
              className="relative font-label-lg text-label-lg text-secondary transition-colors hover:text-primary after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-primary-container after:transition-transform after:duration-500 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:after:scale-x-100 aria-[current=page]:text-primary"
            >
              Problem &amp; Solution
            </Link>
          </li>
        </ul>

        <div className="flex items-center gap-space-md">
          <Link href="/login" className="hidden font-label-lg text-label-lg text-secondary transition-colors hover:text-primary sm:inline">
            Log in
          </Link>
          <Magnetic>
            <Link href="/login?mode=signup" className={`${btnPrimary} ${btnSm}`}>
              Get started
            </Link>
          </Magnetic>
        </div>
      </nav>
    </header>
  );
}
