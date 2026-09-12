"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap, SplitText, useGSAP, MQ, EASE, scrollToTarget, type MQConditions } from "./motion";
import { useHydrated, useMediaQuery, useWebGL } from "./useMedia";
import { Magnetic } from "./Magnetic";
import { OrbitMark } from "./OrbitMark";
import { btnLg, btnPrimary, btnSecondary, kicker } from "./ui";

// three / R3F / drei live only in this chunk.
const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false, loading: () => null });

const Q_3D = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

const META = [
  { n: "3", label: "specialist agents" },
  { n: "1", label: "conversation" },
  { n: "0", label: "tabs to juggle" },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [inView, setInView] = useState(true);

  const hydrated = useHydrated();
  const wants3D = useMediaQuery(Q_3D);
  const webgl = useWebGL();
  const show3D = wants3D && webgl;

  // Pause the WebGL loop whenever the hero is off-screen.
  useEffect(() => {
    const el = root.current;
    if (!el || !show3D) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [show3D]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { desktop, reduce } = ctx.conditions as MQConditions;
        if (reduce) return;

        const h1 = root.current!.querySelector("h1")!;
        const split = SplitText.create(h1, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit(self) {
            gsap.set(h1, { visibility: "visible" });
            return gsap.from(self.lines, { yPercent: 105, duration: 1.15, ease: "power4.out", stagger: 0.1, delay: 0.15 });
          },
        });

        gsap.fromTo(
          ".lp-hero-fade",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08, delay: 0.5 }
        );

        if (desktop) {
          // Scroll-out: copy lifts away, specialists collapse into the Agent core, canvas dissolves.
          gsap
            .timeline({
              scrollTrigger: {
                trigger: root.current,
                start: "top top",
                end: "bottom top",
                scrub: true,
                onUpdate: (self) => (progress.current = self.progress),
              },
            })
            .to(".lp-hero-content", { yPercent: -14, autoAlpha: 0, ease: "power1.in" }, 0)
            .to(".lp-hero-canvas", { autoAlpha: 0, ease: "power2.in" }, 0.15);
        }

        return () => split.revert();
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="top" className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-16">
      {show3D && (
        <div className="lp-hero-canvas absolute inset-0 -z-10" aria-hidden>
          <HeroCanvas progress={progress} active={inView} />
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-4 gap-gutter px-container-padding-mobile py-space-3xl md:grid-cols-8 lg:grid-cols-12 lg:px-container-padding-desktop">
        <div className="lp-hero-content col-span-4 flex flex-col gap-space-lg md:col-span-7 lg:col-span-7">
          <p className={`lp-hero-reveal lp-hero-fade flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
            <span className="h-px w-8 bg-primary-container" aria-hidden />
            AI student assistant · Built on Gemini
          </p>

          <h1 className="lp-hero-reveal font-display text-display-mobile text-secondary lg:text-display">
            Your AI study partner, <span className="text-primary-container">always in session.</span>
          </h1>

          <p className="lp-hero-reveal lp-hero-fade max-w-[52ch] font-body-lg text-body-lg text-on-surface-variant">
            Ask BaseCamp anything. A router agent hands your question to the right specialist — Study, Finance, or Calendar — and answers from your own lectures, deadlines, and budget.
          </p>

          <div className="lp-hero-reveal lp-hero-fade flex flex-wrap items-center gap-space-md pt-space-sm">
            <Magnetic>
              <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg} group`}>
                Get started
                <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5">arrow_forward</span>
              </Link>
            </Magnetic>
            <button type="button" onClick={() => scrollToTarget("#how")} className={`${btnSecondary} ${btnLg}`}>
              See how it works
            </button>
          </div>

          <ul className="lp-hero-reveal lp-hero-fade mt-space-lg flex flex-wrap gap-y-space-sm divide-x divide-border border-t border-border pt-space-lg">
            {META.map((m) => (
              <li key={m.label} className="flex items-baseline gap-space-sm px-space-lg first:pl-0">
                <span className="lp-tnum font-headline-sm text-headline-sm text-secondary">{m.n}</span>
                <span className="font-label-md text-label-md text-foreground-muted">{m.label}</span>
              </li>
            ))}
          </ul>

          <OrbitMark className="mx-auto mt-space-xl w-full max-w-[300px] lg:hidden" />
        </div>

        {/* Desktop without WebGL (reduced motion, touch, no GL): static mark on the right */}
        <div className={`${hydrated && !show3D ? "lg:flex" : "lg:motion-reduce:flex"} hidden items-center justify-center lg:col-span-5`}>
          <OrbitMark className="w-full max-w-[420px]" />
        </div>
      </div>

      <div className="lp-hero-reveal lp-hero-fade absolute inset-x-0 bottom-space-xl mx-auto hidden w-fit flex-col items-center gap-space-sm md:flex">
        <span className={`text-foreground-muted ${kicker}`}>Scroll</span>
        <span className="relative h-10 w-px overflow-hidden bg-border">
          <span className="lp-cue absolute inset-0 bg-primary-container" />
        </span>
      </div>
    </section>
  );
}
