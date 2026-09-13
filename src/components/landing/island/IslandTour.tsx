"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";
import { gsap, SplitText, useGSAP, MQ, EASE, scrollToTarget } from "../motion";
import { useHydrated, useMediaQuery, useWebGL } from "../useMedia";
import { Magnetic } from "../Magnetic";
import { btnLg, btnPrimary, btnSecondarySolid, kicker } from "../ui";
import { TourCardBody } from "./TourCard";
import { StaticTour } from "./StaticTour";
import { IslandSlot } from "./IslandHost";
import {
  STOPS,
  TIMES,
  SEG,
  OUTRO_AT,
  CTA_AT,
  TOTAL,
  SCROLL_SVH,
  MARKERS,
  cameraKeys,
  chapterAt,
  tourState,
  type Projected,
} from "./tour";


export function IslandTour() {
  const hydrated = useHydrated();
  const webgl = useWebGL();
  const reduce = useMediaQuery(MQ.reduce);
  // Server + first paint assume the immersive tour (the common case); swap after hydration if we can't run it.
  if (hydrated && (!webgl || reduce)) return <StaticTour webgl={webgl} />;
  return <ImmersiveTour />;
}

const META = [
  { n: "4", label: "areas on the island" },
  { n: "1", label: "conversation" },
  { n: "0", label: "tabs to juggle" },
];

function ImmersiveTour() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const setChapter = useRef<((n: number) => void) | null>(null);
  const [inView, setInView] = useState(true);

  // Pause WebGL once the tour has scrolled away (footer).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Leader lines: the render loop hands us each anchor's screen position every frame.
  useEffect(() => {
    const st = stage.current!;
    const groups = STOPS.map((_, i) => st.querySelector<SVGGElement>(`.lp-line-${i}`)!);
    const paths = STOPS.map((_, i) => st.querySelector<SVGPathElement>(`.lp-path-${i}`)!);
    const dots = STOPS.map((_, i) => st.querySelector<SVGGElement>(`.lp-dot-${i}`)!);
    const ends = STOPS.map((_, i) => st.querySelector<SVGRectElement>(`.lp-end-${i}`)!);
    const cards = STOPS.map((_, i) => st.querySelector<HTMLElement>(`.lp-card-${i}`)!);
    const desktop = window.matchMedia(MQ.desktop);

    tourState.onProject = (pts: Projected[]) => {
      let sr: DOMRect | null = null;
      for (let i = 0; i < STOPS.length; i++) {
        if (groups[i].style.visibility === "hidden") continue;
        sr ??= st.getBoundingClientRect();
        const a = pts[i];
        const cr = cards[i].getBoundingClientRect();
        const left = cr.left - sr.left;
        const right = cr.right - sr.left;
        const top = cr.top - sr.top;
        let d: string;
        let ex: number;
        let ey: number;
        if (desktop.matches) {
          const toRight = STOPS[i].side === "right";
          ex = toRight ? left : right;
          ey = top + 34;
          const kx = ex + (toRight ? -56 : 56);
          d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${kx.toFixed(1)},${ey.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
        } else {
          ex = Math.min(Math.max(a.x, left + 28), right - 28);
          ey = top;
          d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
        }
        paths[i].setAttribute("d", d);
        dots[i].setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
        dots[i].style.opacity = a.visible ? "1" : "0";
        ends[i].setAttribute("x", (ex - 3).toFixed(1));
        ends[i].setAttribute("y", (ey - 3).toFixed(1));
      }
    };
    return () => {
      tourState.onProject = null;
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      // gsap.matchMedia only runs when a condition matches, so give mobile its own query.
      mm.add({ desktop: MQ.desktop, mobile: "(max-width: 1023.98px)" }, (ctx) => {
        const { desktop } = ctx.conditions as { desktop: boolean };
        const q = gsap.utils.selector(root);
        const keys = cameraKeys(desktop);
        Object.assign(tourState.cam, keys.intro);
        tourState.routing = 0;
        let chapter = -2;

        // Entrance — headline lines rise, supporting copy fades up.
        const h1 = q<HTMLElement>("h1")[0];
        const split = SplitText.create(h1, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit(self) {
            gsap.set(h1, { visibility: "visible" });
            return gsap.from(self.lines, { yPercent: 105, duration: 1.15, ease: "power4.out", stagger: 0.1, delay: 0.25 });
          },
        });
        gsap.fromTo(q(".lp-hero-fade"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08, delay: 0.6 });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            onUpdate(self) {
              const c = chapterAt(self.progress * TOTAL);
              if (c !== chapter) {
                chapter = c;
                setChapter.current?.(c);
              }
            },
          },
        });

        tl.to(q(".lp-tour-hero"), { autoAlpha: 0, y: -56, duration: 0.9, ease: "power2.in" }, SEG.intro);
        tl.fromTo(q(".lp-rail"), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5 }, SEG.intro + 0.4);
        tl.fromTo(q(".lp-rail-fill"), { scaleX: 0 }, { scaleX: 1, duration: OUTRO_AT - SEG.intro, ease: "none" }, SEG.intro);

        STOPS.forEach((_, i) => {
          const T = TIMES[i];
          const card = q(`.lp-card-${i}`);
          const items = q(`.lp-card-${i} .lp-card-item`);
          const line = q(`.lp-line-${i}`);
          const path = q(`.lp-path-${i}`);

          tl.to(tourState.cam, { ...keys.stops[i], duration: SEG.fly, ease: "power2.inOut" }, T.fly);
          tl.to(tourState.focus, { [`f${i}`]: 1, duration: 0.5 }, T.arrive - 0.35);
          // Line draws from the zone out to where the card will land…
          tl.fromTo(line, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, T.arrive - 0.3);
          tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, T.arrive - 0.25);
          // …then the card unfolds along it.
          tl.fromTo(
            card,
            { autoAlpha: 0, y: 28, clipPath: "inset(0% 0% 100% 0%)" },
            { autoAlpha: 1, y: 0, clipPath: "inset(-12% -12% -12% -12%)", duration: 0.5, ease: "power3.out" },
            T.arrive + 0.1
          );
          tl.fromTo(items, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: "power2.out" }, T.arrive + 0.18);
          if (i === 3) tl.to(tourState, { routing: 1, duration: 1.0, ease: "power1.inOut" }, T.arrive - 0.1);
          // Hold, then fade out and retract the line toward the card.
          tl.to(card, { autoAlpha: 0, y: -24, duration: SEG.exit * 0.8, ease: "power2.in" }, T.leave);
          tl.to(path, { strokeDashoffset: -1, duration: SEG.exit * 0.8, ease: "power2.in" }, T.leave);
          tl.to(line, { autoAlpha: 0, duration: 0.12 }, T.leave + SEG.exit * 0.75);
          tl.to(tourState.focus, { [`f${i}`]: 0, duration: 0.4 }, T.leave + 0.1);
        });

        // Outro — pull back to the whole island, light every area, bring in the CTA.
        tl.to(tourState.cam, { ...keys.outro, duration: SEG.outroFly, ease: "power2.inOut" }, OUTRO_AT);
        tl.to(tourState.focus, { f0: 1, f1: 1, f2: 1, f3: 1, duration: 0.8 }, OUTRO_AT + 0.6);
        tl.to(q(".lp-rail"), { autoAlpha: 0, y: 12, duration: 0.4 }, CTA_AT - 0.2);
        tl.fromTo(q(".lp-tour-cta"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, CTA_AT);
        tl.fromTo(q(".lp-cta-item"), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: SEG.ctaIn, stagger: 0.07, ease: "power3.out" }, CTA_AT);
        tl.set({}, {}, TOTAL);

        return () => split.revert();
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="tour" aria-label="Tour of the BaseCamp island" className="relative" style={{ height: `calc(100svh + ${SCROLL_SVH}svh)` }}>
      {/* Jump targets for the nav + rail: each sits where its card is fully in view. */}
      {MARKERS.map((m) => (
        <div key={m.id} id={m.id} aria-hidden className="pointer-events-none absolute inset-x-0 h-px" style={{ top: `${m.svh}svh` }} />
      ))}

      <div ref={stage} className="sticky top-0 h-[100svh] overflow-hidden bg-[radial-gradient(ellipse_at_62%_46%,#fff8f3_0%,#fbecd9_58%,#f5e6d3_100%)]">
        {/* Shared island canvas lands here. Loader sits where the island will appear: right of the copy on desktop, below it on mobile. */}
        <IslandSlot mode="tour" active={inView} minDelay={1600} className="absolute inset-0" loaderClassName="pt-[42svh] lg:pl-[40%] lg:pt-0" />

        <LeaderLines />

        <Hero />

        {STOPS.map((s, i) => (
          <div key={s.id} className="lp-card-wrap pointer-events-none" data-side={s.side}>
            <article
              className={`lp-card-${i} lp-shadow pointer-events-auto invisible flex max-h-[58svh] w-full flex-col gap-space-md overflow-y-auto rounded-[2px] border border-border bg-surface-container-lowest/95 p-space-lg backdrop-blur-sm lg:max-h-none lg:overflow-visible`}
              aria-labelledby={`stop-${s.id}`}
            >
              <TourCardBody stop={s} headingId={`stop-${s.id}`} />
            </article>
          </div>
        ))}

        <Cta />
        <Rail setChapterRef={setChapter} />
      </div>
    </section>
  );
}

function Hero() {
  return (
    <div className="lp-tour-hero absolute inset-0 flex items-start pt-24 lg:items-center lg:pt-16">
      <div aria-hidden className="absolute inset-y-0 left-0 hidden w-[58%] bg-gradient-to-r from-background/90 via-background/55 to-transparent lg:block" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-background/90 via-background/60 to-transparent lg:hidden" />
      <div className="relative mx-auto w-full max-w-[1280px] px-container-padding-mobile lg:px-container-padding-desktop">
        <div className="flex max-w-[34rem] flex-col gap-space-md lg:gap-space-lg">
          <p className={`lp-hero-reveal lp-hero-fade flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
            <span className="h-px w-8 bg-primary-container" aria-hidden />
            AI student assistant · One island
          </p>
          <h1 className="lp-hero-reveal font-display text-display-mobile text-secondary lg:text-display [@media(max-height:720px)]:text-headline-lg">
            Everything starts at <span className="text-primary-container">BaseCamp.</span>
          </h1>
          <p className="lp-hero-reveal lp-hero-fade max-w-[48ch] font-body-md text-body-md text-on-surface-variant lg:font-body-lg lg:text-body-lg">
            One small island holds your whole semester: a library for learning, a clock tower for time, a vault for money, and a campfire that answers when you ask.
          </p>
          <div className="lp-hero-reveal lp-hero-fade flex flex-wrap items-center gap-space-md pt-space-xs">
            <Magnetic>
              <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg} group`}>
                Get started
                <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden>
                  arrow_forward
                </span>
              </Link>
            </Magnetic>
            <button type="button" onClick={() => scrollToTarget("#learn")} className={`${btnSecondarySolid} ${btnLg}`}>
              Tour the island
            </button>
          </div>
          <ul className="lp-hero-reveal lp-hero-fade mt-space-sm hidden flex-wrap gap-y-space-sm divide-x divide-border border-t border-border pt-space-lg sm:flex">
            {META.map((m) => (
              <li key={m.label} className="flex items-baseline gap-space-sm px-space-lg first:pl-0">
                <span className="lp-tnum font-headline-sm text-headline-sm text-secondary">{m.n}</span>
                <span className="font-label-md text-label-md text-foreground-muted">{m.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="lp-hero-reveal lp-hero-fade absolute inset-x-0 bottom-space-lg mx-auto flex w-fit flex-col items-center gap-space-sm">
        <span className={`text-foreground-muted ${kicker}`}>Scroll to explore</span>
        <span className="relative h-10 w-px overflow-hidden bg-border">
          <span className="lp-cue absolute inset-0 bg-primary-container" />
        </span>
      </div>
    </div>
  );
}

function LeaderLines() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      {STOPS.map((s, i) => (
        <g key={s.id} className={`lp-line-${i}`} style={{ visibility: "hidden" }}>
          <path className={`lp-path-${i}`} fill="none" stroke="#8b4513" strokeWidth={1.25} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeLinejoin="round" />
          <rect className={`lp-end-${i}`} width={6} height={6} fill="#8b4513" />
          <g className={`lp-dot-${i}`}>
            <circle className="lp-ping" r={14} fill="none" stroke="#e8846f" strokeWidth={1.25} />
            <circle r={5} fill="#8b4513" stroke="#fff8f3" strokeWidth={2} />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Cta() {
  return (
    <div className="lp-tour-cta invisible absolute inset-0 flex justify-center px-container-padding-mobile pt-24 lg:pt-[13svh] [@media(max-height:720px)]:pt-20">
      {/* Parchment wash behind the copy so the island never competes with the buttons. */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[72%] bg-gradient-to-b from-background via-background/90 to-transparent lg:h-[62%] lg:via-background/70" />
      <div className="relative flex max-w-[40rem] flex-col items-center gap-space-md text-center lg:gap-space-lg [@media(max-height:720px)]:gap-space-sm">
        <p className={`lp-cta-item text-foreground-muted ${kicker}`}>Ready when you are</p>
        <h2 id="get-started-heading" className="lp-cta-item font-display text-display-mobile text-secondary lg:text-display [@media(max-height:720px)]:text-headline-lg">
          Set up your island <span className="text-primary-container">in a minute.</span>
        </h2>
        <p className="lp-cta-item max-w-[44ch] font-body-md text-body-md text-on-surface-variant lg:font-body-lg lg:text-body-lg">
          Pick your courses, record your next lecture, and let the campfire handle the rest.
        </p>
        <div className="lp-cta-item flex flex-wrap items-center justify-center gap-space-md pt-space-xs">
          <Magnetic>
            <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg} group`}>
              Get started
              <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden>
                arrow_forward
              </span>
            </Link>
          </Magnetic>
          <Link href="/login" className={`${btnSecondarySolid} ${btnLg}`}>
            Log in
          </Link>
        </div>
        <p className="lp-cta-item lp-tnum font-tabular-counter text-tabular-counter text-foreground-muted">3 specialist agents · 8 shared tools · 1 thread</p>
      </div>
    </div>
  );
}

/** Chapter rail: where you are in the tour, and a way to jump. Bottom-centre on desktop, under the nav on mobile. */
function Rail({ setChapterRef }: { setChapterRef: RefObject<((n: number) => void) | null> }) {
  const [active, setActive] = useState(-1);
  useEffect(() => {
    setChapterRef.current = setActive;
    return () => {
      setChapterRef.current = null;
    };
  }, [setChapterRef]);

  return (
    <nav aria-label="Island areas" className="lp-rail invisible absolute inset-x-0 top-[4.5rem] flex justify-center px-container-padding-mobile lg:top-auto lg:bottom-space-lg">
      <div className="relative w-full max-w-[34rem] rounded-[2px] border border-border bg-background/85 px-space-sm py-1 backdrop-blur-md lg:w-auto">
        <ol className="flex items-center justify-between gap-0.5 lg:gap-space-xs">
          {STOPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => scrollToTarget(`#${s.id}`)}
                aria-current={active === i ? "step" : undefined}
                className="group flex items-center gap-1.5 rounded-[2px] px-space-sm py-1.5 font-label-md text-label-md text-foreground-muted transition-colors hover:text-secondary aria-[current=step]:text-primary-container lg:px-space-md"
              >
                <span className="lp-tnum text-[10px] tracking-[0.2em] opacity-70">{s.n}</span>
                {s.verb}
                <span className="hidden text-foreground-muted/80 lg:inline">· {s.area}</span>
              </button>
            </li>
          ))}
        </ol>
        <span aria-hidden className="absolute inset-x-space-sm bottom-0 h-px bg-border" />
        <span aria-hidden className="lp-rail-fill absolute inset-x-space-sm bottom-0 h-px origin-left scale-x-0 bg-primary-container" />
      </div>
    </nav>
  );
}
