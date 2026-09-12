"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, SplitText, useGSAP, MQ, EASE, type MQConditions } from "./motion";
import { Magnetic } from "./Magnetic";
import { btnLg, btnPrimary, btnSecondary, kicker } from "./ui";

// Ruled "ledger" grid behind the CTA — lines draw themselves in as the section arrives.
const COLS = 12;
const ROWS = 6;

export function FinalCTA() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { reduce } = ctx.conditions as MQConditions;
        if (reduce) return;
        const q = gsap.utils.selector(root);

        gsap.fromTo(
          q(".lp-grid-line"),
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: "none",
            stagger: { each: 0.04, from: "center" },
            scrollTrigger: { trigger: root.current, start: "top 85%", end: "center 55%", scrub: 0.6 },
          }
        );

        const h2 = q<HTMLElement>("h2")[0];
        const split = SplitText.create(h2, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 105,
              duration: 1.1,
              ease: "power4.out",
              stagger: 0.1,
              scrollTrigger: { trigger: h2, start: "top 80%" },
            }),
        });

        gsap.from(q(".lp-cta-fade"), {
          autoAlpha: 0,
          y: 16,
          stagger: 0.08,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: h2, start: "top 75%" },
        });

        return () => split.revert();
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} aria-labelledby="cta-heading" className="relative isolate overflow-hidden border-t border-border bg-surface-container-low">
      <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1200 600" preserveAspectRatio="none">
        {Array.from({ length: COLS - 1 }, (_, i) => {
          const x = ((i + 1) * 1200) / COLS;
          return <line key={`v${i}`} className="lp-grid-line stroke-border" x1={x} y1="0" x2={x} y2="600" pathLength={1} strokeDasharray="1" strokeDashoffset="0" strokeOpacity="0.55" vectorEffect="non-scaling-stroke" />;
        })}
        {Array.from({ length: ROWS - 1 }, (_, i) => {
          const y = ((i + 1) * 600) / ROWS;
          return <line key={`h${i}`} className="lp-grid-line stroke-border" x1="0" y1={y} x2="1200" y2={y} pathLength={1} strokeDasharray="1" strokeDashoffset="0" strokeOpacity="0.55" vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      {/* Fade the grid toward the edges so it reads as texture, not a table */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_0%,#fff2e2_75%)]" />

      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-space-lg px-container-padding-mobile py-[7rem] text-center lg:px-container-padding-desktop lg:py-[9rem]">
        <p className={`lp-cta-fade text-foreground-muted ${kicker}`}>Ready when you are</p>
        <h2 id="cta-heading" className="max-w-[18ch] font-display text-display-mobile text-secondary lg:text-display">
          Walk into every class <span className="text-primary-container">already prepared.</span>
        </h2>
        <p className="lp-cta-fade max-w-[46ch] font-body-lg text-body-lg text-on-surface-variant">
          Set up takes a minute. Pick your courses, record your next lecture, and let the agent handle the rest.
        </p>
        <div className="lp-cta-fade flex flex-wrap items-center justify-center gap-space-md pt-space-sm">
          <Magnetic>
            <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg} group`}>
              Get started
              <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5">arrow_forward</span>
            </Link>
          </Magnetic>
          <Link href="/login" className={`${btnSecondary} ${btnLg}`}>
            Log in
          </Link>
        </div>
      </div>
    </section>
  );
}
