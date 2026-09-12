"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SmoothScroll } from "./SmoothScroll";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { gsap, SplitText, ScrollTrigger, useGSAP, MQ, EASE, scrollToTarget, type MQConditions } from "./motion";
import { useHydrated, useMediaQuery, useWebGL } from "./useMedia";
import { Magnetic } from "./Magnetic";
import { FlowDiagram, FocusChart, FragmentMark, RingViz, ScatterDiagram, TickViz } from "./PSDiagrams";
import { btnLg, btnPrimary, btnSecondary, card, cardHover, kicker } from "./ui";
import "./landing.css";

const PSCanvas = dynamic(() => import("./PSCanvas"), { ssr: false, loading: () => null });

const Q_3D = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

const CHAPTERS = [
  { n: "01", label: "The problem", target: "#problem" },
  { n: "02", label: "Mini research", target: "#research" },
  { n: "03", label: "The solution", target: "#solution" },
  { n: "04", label: "Why it matters", target: "#matters" },
];

const PERSONAS = [
  {
    icon: "work",
    title: "Students who work",
    body: "Shifts move; deadlines don’t. Every minute spent re-finding a due date comes out of sleep or study.",
  },
  {
    icon: "explore",
    title: "First-generation students",
    body: "No inherited playbook for syllabi, office hours or budgeting. The system assumes knowledge they were never handed.",
  },
  {
    icon: "psychology",
    title: "Students with ADHD or learning differences",
    body: "Each app switch is a fresh working-memory tax. Scattered information quietly becomes missed information.",
  },
];

const STATS = [
  {
    value: 70,
    suffix: "%",
    viz: "ring",
    pct: 70,
    label: "of college students say they feel stressed about their personal finances.",
    source: "Ohio State University — National Student Financial Wellness Study",
  },
  {
    value: 23,
    suffix: " min",
    viz: "clock",
    pct: 38.3, // 23 of 60 minutes
    label: "to fully get back on task after a single interruption or switch.",
    source: "Gloria Mark, UC Irvine — research on interrupted work",
  },
  {
    value: 1200,
    suffix: "×",
    viz: "ticks",
    pct: 0,
    label: "a day people toggle between apps — almost 4 hours a week lost to re-orienting.",
    source: "Harvard Business Review, 2022 — “How Much Time and Energy Do We Waste Toggling Between Applications?”",
  },
] as const;

const FIXES = [
  {
    pain: "A test date said once in week 3, and buried on page 9 of the syllabus.",
    fix: "The agent hears it in the lecture and files it on your calendar — with a reminder.",
    tag: "Calendar",
    icon: "calendar_today",
  },
  {
    pain: "Lecture notes typed half-right, in a different app for every course.",
    fix: "Record once. Transcript, structured notes and practice questions, filed by course and date.",
    tag: "Study",
    icon: "menu_book",
  },
  {
    pain: "A budget spreadsheet nobody has opened since week two.",
    fix: "“Spent $12 on lunch” is enough. Finance tracks it and shows where the stipend actually goes.",
    tag: "Finance",
    icon: "pie_chart",
  },
  {
    pain: "Re-explaining your context every time you open a different app.",
    fix: "One conversation that already knows your courses, deadlines and spending.",
    tag: "Agent",
    icon: "hub",
  },
];

const TRY = [
  { href: "/record", icon: "mic", title: "Record a lecture", body: "Watch the agent transcribe, take notes and pull out dates." },
  { href: "/study", icon: "menu_book", title: "Study", body: "Ask questions answered from your own lecture notes." },
  { href: "/calendar", icon: "calendar_today", title: "Calendar", body: "See the deadlines the agent filed for you." },
  { href: "/finance", icon: "pie_chart", title: "Finance", body: "Log spending in plain language." },
];

const CHAIN = ["A deadline slips through", "Marks lost, or a late fee", "Stress and lost sleep", "Grades start to slide", "Dropping out becomes an option"];

const INCLUSIVE = [
  { icon: "mic", title: "Voice-first", body: "Record instead of type — for students who struggle with note-taking speed, dexterity or vision." },
  { icon: "chat", title: "Plain language", body: "No forms or menus to learn. Ask the way you’d ask a friend." },
  { icon: "motion_photos_off", title: "Calm motion", body: "Every animation respects reduced-motion settings and none carries meaning on its own." },
  { icon: "keyboard", title: "Keyboard & screen reader", body: "Skip link, visible focus, labelled landmarks and text alternatives on every diagram." },
];

// Ruled grid behind "Why it matters"
const COLS = 12;
const ROWS = 6;

export function ProblemSolution() {
  const root = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [inView, setInView] = useState(true);

  const hydrated = useHydrated();
  const wants3D = useMediaQuery(Q_3D);
  const webgl = useWebGL();
  const show3D = wants3D && webgl;

  useEffect(() => {
    const el = heroRef.current;
    if (!el || !show3D) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [show3D]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { desktop, tall, reduce } = ctx.conditions as MQConditions;
        const q = gsap.utils.selector(root);

        // Chapter rail: active state runs in every mode (it's navigation, not decoration).
        // Created after the hero pin (when there is one) so positions include the pin spacing.
        const railTriggers = () =>
          CHAPTERS.forEach((c, i) => {
            ScrollTrigger.create({
              trigger: c.target,
              start: "top 50%",
              end: "bottom 50%",
              onToggle: (self) => q(".ps-rail-item")[i]?.toggleAttribute("data-active", self.isActive),
            });
          });

        if (reduce) {
          railTriggers();
          return;
        }
        const splits: SplitText[] = [];

        /* ── Hero ── */
        const h1 = q<HTMLElement>(".ps-hero h1")[0];
        splits.push(
          SplitText.create(h1, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit(self) {
              gsap.set(h1, { visibility: "visible" });
              return gsap.from(self.lines, { yPercent: 105, duration: 1.15, ease: "power4.out", stagger: 0.1, delay: 0.15 });
            },
          })
        );
        gsap.fromTo(q(".ps-hero-fade"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08, delay: 0.5 });

        const heroTl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger:
            desktop && tall
              ? { trigger: heroRef.current, start: "top top", end: "+=130%", pin: true, scrub: 0.6, onUpdate: (s) => (progress.current = s.progress) }
              : { trigger: heroRef.current, start: "top top", end: "bottom top", scrub: 0.6, onUpdate: (s) => (progress.current = s.progress) },
        });
        heroTl
          .fromTo(q(".ps-state-fill"), { scaleX: 0 }, { scaleX: 1, duration: 0.75 }, 0)
          .fromTo(q(".ps-state-a"), { opacity: 1 }, { opacity: 0.35, duration: 0.2 }, 0.35)
          .fromTo(q(".ps-state-b"), { opacity: 0.35 }, { opacity: 1, duration: 0.2 }, 0.55);
        if (desktop && tall) {
          heroTl.to(q(".ps-hero-content"), { yPercent: -10, autoAlpha: 0, duration: 0.2, ease: "power1.in" }, 0.8).to(q(".ps-hero-canvas"), { autoAlpha: 0, duration: 0.2 }, 0.85);
        }

        railTriggers();

        /* ── Chapter rail fill ── */
        gsap.fromTo(q(".ps-rail-fill"), { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: "#problem", start: "top 50%", endTrigger: "#matters", end: "bottom 50%", scrub: true } });

        /* ── Shared section-head reveal ── */
        q<HTMLElement>(".ps-head").forEach((head) =>
          gsap.from(head.children, { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.9, ease: EASE, scrollTrigger: { trigger: head, start: "top 80%" } })
        );

        /* ── 01 · Problem ── */
        const words = SplitText.create(q(".ps-problem-text"), { type: "words" });
        splits.push(words);
        gsap.from(words.words, { opacity: 0.14, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q(".ps-problem-text")[0], start: "top 80%", end: "bottom 45%", scrub: 0.6 } });

        const sd = q<SVGSVGElement>(".ps-scatter svg")[0];
        const sq = gsap.utils.selector(sd);
        const sdTl = gsap
          .timeline({ scrollTrigger: { trigger: sd, start: "top 75%" }, defaults: { ease: EASE } })
          .from(sq(".ps-sd-node"), { autoAlpha: 0, scale: 0.85, transformOrigin: "50% 50%", stagger: 0.08, duration: 0.6 })
          .from(sq(".ps-sd-you"), { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%", duration: 0.6, ease: "back.out(2)" }, "-=0.3")
          .fromTo(sq(".ps-sd-broken"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.05, duration: 0.5, ease: "power2.inOut" }, "-=0.2")
          .from(sq(".ps-sd-x"), { scale: 0, transformOrigin: "50% 50%", stagger: 0.08, duration: 0.4, ease: "back.out(3)" }, "-=0.2")
          .fromTo(sq(".ps-sd-link"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.1, duration: 0.6, ease: "power2.inOut" })
          .from(sq(".ps-sd-label"), { autoAlpha: 0, y: 6, stagger: 0.08, duration: 0.4 }, "-=0.4");
        // The student shuttling between apps, forever.
        const links = sq<SVGPathElement>(".ps-sd-link");
        sdTl.addLabel("loop", "-=0.2");
        sq<SVGCircleElement>(".ps-sd-pk").forEach((pk, i) => {
          const path = links[i];
          const o = { p: 0 };
          sdTl.add(
            gsap.to(o, {
              p: 1,
              duration: 1.4,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              delay: i * 0.35,
              onStart: () => pk.setAttribute("opacity", "1"),
              onUpdate: () => {
                const pt = path.getPointAtLength(o.p * path.getTotalLength());
                pk.setAttribute("cx", String(pt.x));
                pk.setAttribute("cy", String(pt.y));
              },
            }),
            "loop"
          );
        });
        gsap.to(sq(".ps-sd-pulse"), { scale: 1.35, opacity: 0, transformOrigin: "50% 50%", duration: 1.8, repeat: -1, ease: "power1.out" });

        gsap.from(q(".ps-persona"), { autoAlpha: 0, y: 24, stagger: 0.1, duration: 0.8, ease: EASE, scrollTrigger: { trigger: q(".ps-personas")[0], start: "top 80%" } });
        gsap.from(q(".ps-persona-line"), { scaleX: 0, stagger: 0.1, duration: 0.9, ease: "power2.inOut", scrollTrigger: { trigger: q(".ps-personas")[0], start: "top 80%" } });

        /* ── 02 · Research ── */
        q<HTMLElement>(".ps-stat").forEach((stat, i) => {
          const st = { trigger: stat, start: "top 85%" };
          const tl = gsap.timeline({ scrollTrigger: st, delay: i * 0.12 });
          tl.from(stat, { autoAlpha: 0, y: 24, duration: 0.8, ease: EASE });
          const ring = stat.querySelector<SVGCircleElement>(".ps-ring");
          if (ring) tl.fromTo(ring, { strokeDashoffset: 100 }, { strokeDashoffset: Number(ring.dataset.offset), duration: 1.4, ease: "power2.out" }, 0.1);
          const hand = stat.querySelector<SVGLineElement>(".ps-hand");
          if (hand) tl.fromTo(hand, { rotation: 0, svgOrigin: "50 50" }, { rotation: Number(hand.dataset.deg), svgOrigin: "50 50", duration: 1.4, ease: "power2.out" }, 0.1);
          const ticks = stat.querySelectorAll(".ps-tick");
          if (ticks.length) tl.from(ticks, { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.025, duration: 0.3, ease: "power2.out" }, 0.1);
          const count = stat.querySelector<HTMLElement>(".ps-count");
          if (count) {
            const target = Number(count.dataset.value);
            const o = { v: 0 };
            count.textContent = "0";
            tl.to(o, { v: target, duration: 1.4, ease: "power2.out", onUpdate: () => (count.textContent = Math.round(o.v).toLocaleString("en-US")) }, 0.1);
          }
        });

        const chart = q(".ps-chart")[0];
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: chart, start: "top 75%", end: "bottom 60%", scrub: 0.6 } })
          .fromTo(q(".ps-chart-line"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, stagger: 0.15 }, 0)
          .from(q(".ps-chart-switch"), { autoAlpha: 0, y: -6, stagger: 0.2, duration: 0.15 }, 0.1)
          .from(q(".ps-chart-gap"), { opacity: 0, duration: 0.4 }, 0.7);

        /* ── 03 · Solution ── */
        const flow = q<SVGSVGElement>(desktop ? ".ps-flow-h" : ".ps-flow-v")[0];
        if (flow) {
          const fq = gsap.utils.selector(flow);
          gsap
            .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: flow, start: "top 80%", end: desktop ? "bottom 70%" : "bottom 85%", scrub: 0.6 } })
            .from(fq(".ps-in"), { autoAlpha: 0, x: desktop ? -24 : 0, y: desktop ? 0 : -12, stagger: 0.1, duration: 0.4, ease: "power2.out" })
            .fromTo(fq(".ps-in-path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.08, duration: 0.7, ease: "power1.inOut" }, "-=0.1")
            .from(fq(".ps-core"), { scale: 0, transformOrigin: "50% 50%", duration: 0.4, ease: "back.out(2)" }, "-=0.2")
            .fromTo(fq(".ps-out-path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.12, duration: 0.7, ease: "power1.inOut" })
            .from(fq(".ps-out"), { autoAlpha: 0, x: desktop ? 24 : 0, y: desktop ? 0 : 12, stagger: 0.12, duration: 0.4, ease: "power2.out" }, "-=0.5")
            .to(fq(".ps-pk"), { attr: { opacity: 1 }, duration: 0.1 });

          // Requests keep flowing through the agent while the diagram is on screen.
          const paths = fq<SVGPathElement>(".ps-in-path, .ps-out-path");
          const pks = fq<SVGCircleElement>(".ps-pk");
          const nIn = fq(".ps-in-path").length;
          const loop = gsap.timeline({ repeat: -1, paused: true });
          paths.forEach((path, i) => {
            const o = { p: 0 };
            const at = i < nIn ? i * 0.18 : 0.95 + (i - nIn) * 0.22;
            loop.to(
              o,
              {
                p: 1,
                duration: 1,
                ease: "power1.inOut",
                onUpdate: () => {
                  const pt = path.getPointAtLength(o.p * path.getTotalLength());
                  pks[i].setAttribute("cx", String(pt.x));
                  pks[i].setAttribute("cy", String(pt.y));
                },
              },
              at
            );
          });
          loop.to({}, { duration: 0.6 });
          ScrollTrigger.create({ trigger: flow, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? loop.play() : loop.pause()) });
          gsap.to(fq(".ps-core-halo"), { scale: 1.25, opacity: 0, transformOrigin: "50% 50%", duration: 2, repeat: -1, ease: "power1.out" });
        }

        q<HTMLElement>(".ps-fix").forEach((row) => {
          gsap
            .timeline({ scrollTrigger: { trigger: row, start: "top 85%" }, defaults: { ease: EASE } })
            .from(row.querySelector(".ps-fix-pain"), { autoAlpha: 0, x: -16, duration: 0.6 })
            .fromTo(row.querySelectorAll(".ps-fix-arrow"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" }, "-=0.2")
            .from(row.querySelector(".ps-fix-cure"), { autoAlpha: 0, x: 16, duration: 0.6 }, "-=0.15");
        });
        gsap.from(q(".ps-try"), { autoAlpha: 0, y: 24, stagger: 0.08, duration: 0.8, ease: EASE, scrollTrigger: { trigger: q(".ps-tries")[0], start: "top 85%" } });

        /* ── 04 · Why it matters ── */
        gsap.fromTo(
          q(".ps-grid-line"),
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, ease: "none", stagger: { each: 0.04, from: "center" }, scrollTrigger: { trigger: "#matters", start: "top 85%", end: "top 20%", scrub: 0.6 } }
        );
        const mh2 = q<HTMLElement>("#matters h2")[0];
        splits.push(
          SplitText.create(mh2, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.1, ease: "power4.out", stagger: 0.1, scrollTrigger: { trigger: mh2, start: "top 80%" } }),
          })
        );
        gsap.from(q(".ps-matters-fade"), { autoAlpha: 0, y: 16, stagger: 0.08, duration: 0.9, ease: EASE, scrollTrigger: { trigger: mh2, start: "top 75%" } });

        const chain = q(".ps-chain")[0];
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: chain, start: "top 80%", end: "bottom 60%", scrub: 0.6 } })
          .fromTo(q(".ps-chain-fill"), { scaleX: desktop ? 0 : 1, scaleY: desktop ? 1 : 0 }, { scaleX: 1, scaleY: 1, duration: 1 }, 0)
          .from(q(".ps-chain-item"), { autoAlpha: 0.15, stagger: 0.2, duration: 0.2 }, 0)
          .from(q(".ps-chain-dot"), { scale: 0, stagger: 0.2, duration: 0.2, ease: "back.out(3)" }, 0);

        gsap.from(q(".ps-incl"), { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.8, ease: EASE, scrollTrigger: { trigger: q(".ps-incls")[0], start: "top 85%" } });

        return () => splits.forEach((s) => s.revert());
      });
    },
    { scope: root }
  );

  return (
    <div ref={root}>
      <SmoothScroll />
      <Nav />

      {/* Chapter rail — only where the viewport has a spare margin for it */}
      <nav aria-label="Page sections" className="fixed left-6 top-1/2 z-40 hidden -translate-y-1/2 2xl:block">
        <div className="relative flex flex-col gap-space-lg pl-space-md">
          <span aria-hidden className="absolute inset-y-1 left-0 w-px bg-border">
            <span className="ps-rail-fill block h-full w-full origin-top bg-primary-container" />
          </span>
          {CHAPTERS.map((c) => (
            <a
              key={c.n}
              href={c.target}
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget(c.target);
              }}
              className="ps-rail-item group flex items-center gap-space-sm font-label-md text-label-md text-foreground-muted transition-colors hover:text-primary data-[active]:text-primary-container"
            >
              <span className="lp-tnum">{c.n}</span>
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-500 group-hover:max-w-40 group-hover:opacity-100 group-data-[active]:max-w-40 group-data-[active]:opacity-100">{c.label}</span>
            </a>
          ))}
        </div>
      </nav>

      <main className="bg-background">
        {/* ─────────────── Hero ─────────────── */}
        <section ref={heroRef} aria-labelledby="ps-heading" className="ps-hero relative isolate flex min-h-[100svh] items-center overflow-hidden pt-16">
          {/* Wrapper always renders so the scroll timeline can target it before WebGL is detected */}
          <div className="ps-hero-canvas pointer-events-none absolute inset-0 -z-10" aria-hidden>
            {show3D && <PSCanvas progress={progress} active={inView} />}
          </div>

          <div className="mx-auto grid w-full max-w-[1280px] grid-cols-4 gap-gutter px-container-padding-mobile py-space-3xl md:grid-cols-8 lg:grid-cols-12 lg:px-container-padding-desktop">
            <div className="ps-hero-content col-span-4 flex flex-col gap-space-lg md:col-span-7 lg:col-span-6">
              <p className={`ps-hero-fade lp-hero-reveal flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
                <span className="h-px w-8 bg-primary-container" aria-hidden />
                Problem &amp; Solution
              </p>
              <h1 id="ps-heading" className="lp-hero-reveal font-display text-display-mobile text-secondary lg:text-display">
                Four apps that never talk. <span className="text-primary-container">One agent that does.</span>
              </h1>
              <p className="ps-hero-fade lp-hero-reveal max-w-[50ch] font-body-lg text-body-lg text-on-surface-variant">
                A semester lives in a notes app, a syllabus PDF, a calendar and a budget sheet. The student is the only thing connecting them. Here’s what we found, and what we built.
              </p>

              {/* Before → after readout, scrubbed with the 3D convergence */}
              <div className="ps-hero-fade lp-hero-reveal grid grid-cols-[auto_1fr_auto] items-center gap-space-md border-t border-border pt-space-lg">
                <div className="ps-state-a flex flex-col gap-space-xs">
                  <span className={`text-foreground-muted ${kicker}`}>Before</span>
                  <span className="lp-tnum font-headline-sm text-headline-sm text-secondary">4 apps</span>
                  <span className="font-label-md text-label-md text-foreground-muted">0 connections</span>
                </div>
                <span aria-hidden className="relative h-px bg-border">
                  <span className="ps-state-fill absolute inset-0 origin-left bg-primary-container" />
                  {/* Tip sits exactly on the line's end (a glyph's side bearing left it short) */}
                  <svg viewBox="0 0 6 10" className="absolute right-0 top-1/2 h-2.5 w-1.5 -translate-y-1/2 overflow-visible">
                    <path d="M 0.5 0.5 L 5.5 5 L 0.5 9.5" className="fill-none stroke-primary-container" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div className="ps-state-b flex flex-col gap-space-xs">
                  <span className={`text-foreground-muted ${kicker}`}>After</span>
                  <span className="lp-tnum font-headline-sm text-headline-sm text-primary-container">1 agent</span>
                  <span className="font-label-md text-label-md text-foreground-muted">every piece connected</span>
                </div>
              </div>

              <ol className="ps-hero-fade lp-hero-reveal grid grid-cols-2 gap-x-space-lg gap-y-space-sm sm:grid-cols-4">
                {CHAPTERS.map((c) => (
                  <li key={c.n}>
                    <a
                      href={c.target}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToTarget(c.target);
                      }}
                      className="group flex flex-col gap-space-xs border-t border-border pt-space-sm transition-colors hover:border-primary-container"
                    >
                      <span className="lp-tnum font-label-md text-label-md text-primary-container">{c.n}</span>
                      <span className="font-label-lg text-label-lg text-secondary transition-colors group-hover:text-primary">{c.label}</span>
                    </a>
                  </li>
                ))}
              </ol>

              <FragmentMark className="mx-auto mt-space-lg w-full max-w-[280px] lg:hidden" />
            </div>

            <div className={`${hydrated && !show3D ? "lg:flex" : "lg:motion-reduce:flex"} hidden items-center justify-center lg:col-span-5 lg:col-start-8`}>
              <FragmentMark className="w-full max-w-[420px]" />
            </div>
          </div>
        </section>

        {/* ─────────────── 01 · The problem ─────────────── */}
        <section id="problem" aria-labelledby="problem-heading" className="relative border-y border-border bg-surface-container-low">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop lg:py-[7rem]">
            <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <h2 id="problem-heading" className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-foreground-muted md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-primary-container">01</span> The problem
              </h2>
              <p className="ps-problem-text col-span-4 max-w-[34ch] font-headline-lg text-headline-lg-mobile text-secondary md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                Nothing a student uses talks to anything else. Deadlines hide in PDFs, notes scatter across apps, money lives in a sheet nobody opens.{" "}
                <span className="text-primary-container">So the student becomes the glue — and glue fails under pressure.</span>
              </p>
            </div>

            <div className="grid grid-cols-1 items-center gap-space-2xl lg:grid-cols-12 lg:gap-gutter">
              <div className="ps-scatter order-2 lg:order-1 lg:col-span-7">
                <div className={`${card} p-space-lg sm:p-space-xl`}>
                  <ScatterDiagram />
                </div>
              </div>
              <div className="order-1 flex flex-col gap-space-md lg:order-2 lg:col-span-5 lg:pl-space-xl">
                <p className={`text-foreground-muted ${kicker}`}>The hidden job</p>
                <p className="font-headline-sm text-headline-sm text-secondary">Every link between these apps is a chore the student does by hand.</p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Re-typing a due date into a calendar. Re-reading a syllabus to find the exam format. Remembering what was said in a lecture three weeks ago. Reconciling a bank app against a spreadsheet. None of it is studying — all of it competes with studying.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-space-lg">
              <p className={`text-foreground-muted ${kicker}`}>Who it hits hardest</p>
              <ul className="ps-personas grid grid-cols-1 gap-gutter md:grid-cols-3">
                {PERSONAS.map((p) => (
                  <li key={p.title} className="ps-persona relative flex flex-col gap-space-sm pt-space-lg">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-border">
                      <span className="ps-persona-line block h-full origin-left bg-primary-container" />
                    </span>
                    <span className="material-symbols-outlined text-[22px] text-primary-container">{p.icon}</span>
                    <h3 className="font-headline-sm text-headline-sm text-secondary">{p.title}</h3>
                    <p className="max-w-[40ch] font-body-md text-body-md text-on-surface-variant">{p.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ─────────────── 02 · Mini research ─────────────── */}
        <section id="research" aria-labelledby="research-heading" className="bg-inverse-surface text-inverse-on-surface">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop lg:py-[7rem]">
            <div className="ps-head grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-inverse-on-surface/60 md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-inverse-primary">02</span> Mini research
              </p>
              <h2 id="research-heading" className="col-span-4 max-w-[26ch] font-headline-lg text-headline-lg-mobile md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                This isn’t a hunch. It shows up in the data.
              </h2>
              <p className="col-span-4 max-w-[62ch] font-body-md text-body-md text-inverse-on-surface/75 md:col-span-8 lg:col-span-9 lg:col-start-4">
                We started from published research on how people handle money stress and constant switching, then mapped a typical student week across notes, syllabus, calendar and budget to find where the seams were. Three numbers kept coming back.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {STATS.map((s) => (
                <div key={s.label} className="ps-stat flex flex-col gap-space-md border-t border-inverse-on-surface/20 pt-space-lg">
                  <div className="flex items-center gap-space-md">
                    {s.viz === "ticks" ? <TickViz /> : <RingViz pct={s.pct} clock={s.viz === "clock"} />}
                    <span className="lp-tnum flex items-baseline font-display text-display-mobile text-inverse-primary lg:text-display">
                      <span className="ps-count" data-value={s.value}>
                        {s.value.toLocaleString("en-US")}
                      </span>
                      <span className="text-headline-md">{s.suffix}</span>
                    </span>
                  </div>
                  <p className="max-w-[36ch] font-body-md text-body-md text-inverse-on-surface/85">{s.label}</p>
                  <p className="mt-auto font-label-md text-label-md text-inverse-on-surface/50">{s.source}</p>
                </div>
              ))}
            </div>

            <figure className="ps-chart flex flex-col gap-space-lg rounded-[2px] border border-inverse-on-surface/15 p-space-lg sm:p-space-xl">
              <div className="flex flex-col gap-space-md sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-space-xs">
                  <p className={`text-inverse-on-surface/60 ${kicker}`}>What a switch costs</p>
                  <p className="font-headline-sm text-headline-sm">Focus across a two-hour study session</p>
                </div>
                <ul className="flex flex-wrap gap-space-lg font-label-md text-label-md text-inverse-on-surface/80">
                  <li className="flex items-center gap-space-sm">
                    <span aria-hidden className="h-px w-6 bg-inverse-on-surface/60" /> Four separate apps
                  </li>
                  <li className="flex items-center gap-space-sm">
                    <span aria-hidden className="h-0.5 w-6 bg-inverse-primary" /> One agent
                  </li>
                  <li className="flex items-center gap-space-sm">
                    <span aria-hidden className="h-3 w-4 bg-inverse-primary/15" /> Focus lost
                  </li>
                </ul>
              </div>
              <div className="overflow-x-auto">
                <FocusChart />
              </div>
              <figcaption className="font-label-md text-label-md text-inverse-on-surface/50">
                Illustrative model, not measured data: each switch drops focus, which takes ~23 minutes to recover (Mark, UC Irvine). Fewer switches, less lost time.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ─────────────── 03 · The solution ─────────────── */}
        <section id="solution" aria-labelledby="solution-heading" className="relative border-b border-border">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop lg:py-[7rem]">
            <div className="ps-head grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-foreground-muted md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-primary-container">03</span> The solution
              </p>
              <h2 id="solution-heading" className="col-span-4 max-w-[24ch] font-headline-lg text-headline-lg-mobile text-secondary md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                Stop being the glue. Let one agent do the routing.
              </h2>
              <p className="col-span-4 max-w-[62ch] font-body-md text-body-md text-on-surface-variant md:col-span-8 lg:col-span-9 lg:col-start-4">
                BaseCamp puts a single conversation in front of everything a semester touches. Record a lecture, mention a purchase, ask a question — a router agent reads the intent and hands it to Study, Calendar or Finance, each grounded in your own lectures, deadlines and spending.
              </p>
            </div>

            <div className={`${card} lp-shadow relative overflow-hidden p-space-lg sm:p-space-xl`}>
              <FlowDiagram vertical={false} />
              <FlowDiagram vertical />
            </div>

            <div className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-space-xs">
                <p className={`text-foreground-muted ${kicker}`}>Research → design decision</p>
                <h3 className="font-headline-md text-headline-md text-secondary">Every pain point, mapped to a fix.</h3>
              </div>
              <ul className="flex flex-col">
                {FIXES.map((f) => (
                  <li key={f.tag} className="ps-fix grid grid-cols-1 items-center gap-space-sm border-t border-border py-space-lg lg:grid-cols-[1fr_7rem_1fr] lg:gap-space-lg">
                    <p className="ps-fix-pain flex items-start gap-space-sm font-body-md text-body-md text-foreground-muted">
                      <span className="material-symbols-outlined mt-0.5 text-[18px] text-tertiary-container">close</span>
                      <span>{f.pain}</span>
                    </p>
                    <svg aria-hidden viewBox="0 0 112 16" className="hidden h-4 w-full overflow-visible lg:block">
                      <path d="M 2 8 L 106 8" className="ps-fix-arrow fill-none stroke-primary-container" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset="0" />
                      <path d="M 100 3 L 106 8 L 100 13" className="ps-fix-arrow fill-none stroke-primary-container" strokeWidth="1.5" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset="0" />
                    </svg>
                    <svg aria-hidden viewBox="0 0 16 28" className="ml-[3px] h-7 w-4 overflow-visible lg:hidden">
                      <path d="M 8 2 L 8 24" className="ps-fix-arrow fill-none stroke-primary-container" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset="0" />
                      <path d="M 3 19 L 8 24 L 13 19" className="ps-fix-arrow fill-none stroke-primary-container" strokeWidth="1.5" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset="0" />
                    </svg>
                    <p className="ps-fix-cure flex items-start gap-space-sm font-body-md text-body-md text-secondary">
                      <span className="inline-flex shrink-0 items-center gap-space-xs rounded-[2px] bg-primary-container px-space-sm py-0.5 font-label-md text-label-md text-surface-container-high">
                        <span className="material-symbols-outlined text-[14px]">{f.icon}</span>
                        {f.tag}
                      </span>
                      <span>{f.fix}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-space-lg">
              <p className={`text-foreground-muted ${kicker}`}>Try it — every piece is live</p>
              <ul className="ps-tries grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
                {TRY.map((t) => (
                  <li key={t.href} className="ps-try">
                    <Link href={t.href} className={`${card} ${cardHover} group flex h-full flex-col gap-space-sm p-space-lg`}>
                      <span className="flex items-center justify-between">
                        <span className="material-symbols-outlined text-[22px] text-primary-container">{t.icon}</span>
                        <span className="material-symbols-outlined text-[18px] text-foreground-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary">arrow_forward</span>
                      </span>
                      <span className="font-headline-sm text-headline-sm text-secondary">{t.title}</span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">{t.body}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ─────────────── 04 · Why it matters ─────────────── */}
        <section id="matters" aria-labelledby="matters-heading" className="relative isolate overflow-hidden bg-surface-container-low">
          <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1200 600" preserveAspectRatio="none">
            {Array.from({ length: COLS - 1 }, (_, i) => {
              const x = ((i + 1) * 1200) / COLS;
              return <line key={`v${i}`} className="ps-grid-line stroke-border" x1={x} y1="0" x2={x} y2="600" pathLength={1} strokeDasharray="1" strokeDashoffset="0" strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />;
            })}
            {Array.from({ length: ROWS - 1 }, (_, i) => {
              const y = ((i + 1) * 600) / ROWS;
              return <line key={`h${i}`} className="ps-grid-line stroke-border" x1="0" y1={y} x2="1200" y2={y} pathLength={1} strokeDasharray="1" strokeDashoffset="0" strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_0%,#fff2e2_78%)]" />

          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-[6rem] lg:px-container-padding-desktop lg:py-[8rem]">
            <div className="flex flex-col items-start gap-space-lg">
              <p className={`ps-matters-fade flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
                <span className="lp-tnum text-primary-container">04</span> Why it matters
              </p>
              <h2 id="matters-heading" className="max-w-[22ch] font-display text-display-mobile text-secondary lg:text-display">
                A missed deadline isn’t a productivity problem. It’s a <span className="text-primary-container">student outcome.</span>
              </h2>
              <p className="ps-matters-fade max-w-[62ch] font-body-lg text-body-lg text-on-surface-variant">
                Disorganization and money stress don’t stay inside one app. They follow a student into grades, sleep and whether they stay enrolled at all. Small slips compound:
              </p>
            </div>

            <ol className="ps-chain relative grid grid-cols-1 gap-space-lg pl-space-xl lg:grid-cols-5 lg:gap-gutter lg:pl-0 lg:pt-space-xl">
              <span aria-hidden className="absolute bottom-2 left-[5px] top-2 w-px bg-border lg:bottom-auto lg:left-0 lg:right-0 lg:top-[5px] lg:h-px lg:w-auto">
                <span className="ps-chain-fill block h-full w-full origin-top bg-primary-container lg:origin-left" />
              </span>
              {CHAIN.map((c, i) => (
                <li key={c} className="ps-chain-item relative flex flex-col gap-space-xs">
                  <span aria-hidden className="ps-chain-dot absolute -left-[calc(2rem-1px)] top-1 h-[11px] w-[11px] rounded-full border border-primary-container bg-surface-container-low lg:-top-[calc(2rem-1px)] lg:left-0" />
                  <span className="lp-tnum font-label-md text-label-md text-primary-container">0{i + 1}</span>
                  <span className="font-headline-sm text-headline-sm text-secondary">{c}</span>
                </li>
              ))}
            </ol>

            <p className="ps-matters-fade max-w-[62ch] font-body-lg text-body-lg text-on-surface-variant">
              BaseCamp breaks the chain at the first link. When deadlines, notes and money live in one grounded, always-available conversation, the time and attention go back to the coursework — not the overhead of managing it.
            </p>

            <div className="flex flex-col gap-space-lg">
              <p className={`ps-matters-fade text-foreground-muted ${kicker}`}>Designed for every student</p>
              <ul className="ps-incls grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
                {INCLUSIVE.map((x) => (
                  <li key={x.title} className={`ps-incl ${card} flex flex-col gap-space-sm p-space-lg`}>
                    <span className="material-symbols-outlined text-[22px] text-primary-container">{x.icon}</span>
                    <h3 className="font-label-lg text-label-lg text-secondary">{x.title}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{x.body}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ps-matters-fade flex flex-wrap items-center gap-space-md">
              <Magnetic>
                <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg} group`}>
                  Try BaseCamp
                  <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5">arrow_forward</span>
                </Link>
              </Magnetic>
              <Link href="/" className={`${btnSecondary} ${btnLg}`}>
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
