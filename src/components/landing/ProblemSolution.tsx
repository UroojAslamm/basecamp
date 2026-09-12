"use client";

import Link from "next/link";
import { useRef } from "react";
import { SmoothScroll } from "./SmoothScroll";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { gsap, SplitText, useGSAP, MQ, EASE, type MQConditions } from "./motion";
import { Magnetic } from "./Magnetic";
import { btnLg, btnPrimary, btnSecondary, card, cardHover, kicker } from "./ui";
import "./landing.css";

const FRAGMENTS = [
  { icon: "description", label: "Notes app" },
  { icon: "picture_as_pdf", label: "syllabus.pdf" },
  { icon: "table_chart", label: "budget.xlsx" },
  { icon: "calendar_today", label: "calendar app" },
];

const STATS = [
  {
    value: 70,
    suffix: "%",
    label: "of college students say they feel stressed about their personal finances",
    source: "Ohio State University, National Student Financial Wellness Study",
  },
  {
    value: 23,
    suffix: " min",
    label: "average time to fully refocus after a single interruption or app switch",
    source: "Gloria Mark, UC Irvine — “The Cost of Interrupted Work”",
  },
  {
    value: 74,
    suffix: "%",
    label: "of students already lean on separate digital tools just to keep academic life on track — and still miss things",
    source: "BestColleges, 2023 student technology survey",
  },
] as const;

const SOLUTION = [
  {
    key: "study",
    icon: "menu_book",
    iconCls: "bg-primary-container text-on-primary",
    title: "Study",
    body: "Record a lecture once. BaseCamp transcribes it, writes structured notes, and answers questions grounded in your own material — not a generic search.",
  },
  {
    key: "calendar",
    icon: "calendar_today",
    iconCls: "bg-tertiary-fixed text-on-tertiary-fixed",
    title: "Calendar",
    body: "A test or deadline mentioned mid-lecture lands on your calendar automatically. No re-reading a syllabus PDF to catch it.",
  },
  {
    key: "finance",
    icon: "pie_chart",
    iconCls: "bg-secondary-container text-on-secondary-container",
    title: "Finance",
    body: "Log spending in plain language and see where a stipend actually goes, before the last week of the month arrives.",
  },
] as const;

export function ProblemSolution() {
  const problemRef = useRef<HTMLElement>(null);
  const researchRef = useRef<HTMLElement>(null);
  const solutionRef = useRef<HTMLElement>(null);
  const mattersRef = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ, (ctx) => {
      const { reduce } = ctx.conditions as MQConditions;
      if (reduce) return;

      // 01 — The problem: scattered fragments strike through and merge, same language as the homepage.
      if (problemRef.current) {
        const q = gsap.utils.selector(problemRef);
        const split = SplitText.create(q(".ps-problem-text"), { type: "words" });
        gsap
          .timeline({ scrollTrigger: { trigger: problemRef.current, start: "top 70%" }, defaults: { ease: "none" } })
          .from(split.words, { opacity: 0.14, stagger: 0.03, duration: 0.6 })
          .from(q(".ps-strike"), { scaleX: 0, stagger: 0.15, duration: 0.6, ease: "power2.inOut" }, ">-0.1")
          .from(q(".ps-frag"), { opacity: 1, stagger: 0.15, duration: 0.6 }, "<");
      }

      // 02 — Mini research: count-up stats, same mechanic as the homepage's Credibility section.
      if (researchRef.current) {
        const q = gsap.utils.selector(researchRef);
        gsap
          .timeline({ scrollTrigger: { trigger: researchRef.current, start: "top 70%" }, defaults: { ease: EASE } })
          .from(q(".ps-research-head > *"), { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.9 })
          .from(q(".ps-stat"), { autoAlpha: 0, y: 24, stagger: 0.12, duration: 0.8 }, "-=0.5");

        const counters = q<HTMLElement>(".ps-count");
        counters.forEach((el) => {
          const target = Number(el.dataset.value);
          const o = { v: 0 };
          gsap.to(o, {
            v: target,
            duration: 1.3,
            ease: "power2.out",
            onUpdate: () => (el.textContent = String(Math.round(o.v))),
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
          el.textContent = "0";
        });
      }

      // 03 — The solution: cards rise in, same recipe as the homepage's specialist cards.
      if (solutionRef.current) {
        const q = gsap.utils.selector(solutionRef);
        gsap
          .timeline({ scrollTrigger: { trigger: solutionRef.current, start: "top 70%" }, defaults: { ease: EASE } })
          .from(q(".ps-sol-head > *"), { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.9 })
          .from(q(".ps-sol-card"), { autoAlpha: 0, y: 32, stagger: 0.12, duration: 0.8 }, "-=0.5");
      }

      // 04 — Why it matters: split-line headline, same mechanic as the homepage's FinalCTA.
      if (mattersRef.current) {
        const q = gsap.utils.selector(mattersRef);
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
        gsap.from(q(".ps-matters-fade"), {
          autoAlpha: 0,
          y: 16,
          stagger: 0.08,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: h2, start: "top 75%" },
        });
        return () => split.revert();
      }
    });
  }, []);

  return (
    <>
      <SmoothScroll />
      <Nav />
      <main className="bg-background">
        {/* Page intro */}
        <section aria-labelledby="ps-heading" className="relative isolate flex min-h-[60svh] items-center overflow-hidden border-b border-border pt-16">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-lg px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop">
            <p className={`flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
              <span className="h-px w-8 bg-primary-container" aria-hidden />
              Why BaseCamp exists
            </p>
            <h1 id="ps-heading" className="max-w-[24ch] font-display text-display-mobile text-secondary lg:text-display">
              Problem &amp; Solution
            </h1>
            <p className="max-w-[52ch] font-body-lg text-body-lg text-on-surface-variant">
              What we found when we looked closely at how students actually keep a semester together — and what we built because of it.
            </p>
          </div>
        </section>

        {/* 01 — The problem */}
        <section ref={problemRef} id="problem" aria-labelledby="problem-heading" className="relative border-b border-border bg-surface-container-low">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop">
            <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p id="problem-heading" className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-foreground-muted md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-primary-container">01</span> The problem
              </p>
              <p className="ps-problem-text col-span-4 max-w-[42ch] font-headline-lg text-headline-lg-mobile text-secondary md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                A student's semester lives across four disconnected places: a notes app, a syllabus PDF, a calendar, and a budget spreadsheet nobody reopens after week two.{" "}
                <span className="text-primary-container">Nothing talks to anything else, so the student has to.</span>
              </p>
            </div>

            <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <div className="col-span-4 flex flex-wrap items-center gap-space-md md:col-span-8 lg:col-span-9 lg:col-start-4">
                {FRAGMENTS.map((f) => (
                  <span
                    key={f.label}
                    className="ps-frag relative inline-flex h-9 items-center gap-space-sm rounded-[2px] border border-border bg-surface-container-lowest px-space-md font-label-md text-label-md text-foreground-muted opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">{f.icon}</span>
                    {f.label}
                    <span aria-hidden className="ps-strike absolute inset-x-2 top-1/2 h-px origin-left bg-primary-container" />
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p className="col-span-4 max-w-[60ch] font-body-md text-body-md text-on-surface-variant md:col-span-8 lg:col-span-9 lg:col-start-4">
                It hits hardest for the students with the least slack to lose: those juggling coursework alongside a job or a tight budget, first-generation students without an inherited playbook for "how college works," and anyone managing a learning difference where re-finding scattered information is its own tax on attention. When a deadline hides in a PDF nobody reopened, or a bill gets missed because the spreadsheet went stale, the cost isn't a UI inconvenience — it's a missed exam, a fee, or a night lost to catching up.
              </p>
            </div>
          </div>
        </section>

        {/* 02 — Mini research */}
        <section ref={researchRef} id="research" aria-labelledby="research-heading" className="bg-inverse-surface text-inverse-on-surface">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop lg:py-[6rem]">
            <div className="ps-research-head grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-inverse-on-surface/60 md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-inverse-primary">02</span> Mini research
              </p>
              <h2 id="research-heading" className="col-span-4 max-w-[26ch] font-headline-lg text-headline-lg-mobile md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                This isn't a hunch. It shows up in the data.
              </h2>
            </div>

            <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              {STATS.map((s) => (
                <div key={s.label} className="ps-stat col-span-4 flex flex-col gap-space-sm border-t border-inverse-on-surface/20 pt-space-lg md:col-span-8 lg:col-span-4">
                  <span className="lp-tnum flex items-baseline font-display text-display-mobile text-inverse-primary lg:text-display">
                    <span className="ps-count" data-value={s.value}>
                      {s.value}
                    </span>
                    {s.suffix}
                  </span>
                  <p className="max-w-[36ch] font-body-md text-body-md text-inverse-on-surface/85">{s.label}</p>
                  <p className="font-label-md text-label-md text-inverse-on-surface/50">{s.source}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 03 — The solution */}
        <section ref={solutionRef} id="solution" aria-labelledby="solution-heading" className="border-b border-border">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop">
            <div className="ps-sol-head grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
              <p className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-foreground-muted md:col-span-8 lg:col-span-3 ${kicker}`}>
                <span className="lp-tnum text-primary-container">03</span> The solution
              </p>
              <h2 id="solution-heading" className="col-span-4 max-w-[24ch] font-headline-lg text-headline-lg-mobile text-secondary md:col-span-8 lg:col-span-9 lg:text-headline-lg">
                One agent, routed to the specialist that actually helps.
              </h2>
              <p className="col-span-4 max-w-[60ch] font-body-md text-body-md text-on-surface-variant md:col-span-8 lg:col-span-9 lg:col-start-4">
                BaseCamp puts a single conversation in front of everything a semester touches. A router agent reads intent and hands off to Study, Calendar, or Finance — each grounded in the student's own lectures, deadlines, and spending, so nothing needs re-typing into a second app.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-gutter lg:grid-cols-3">
              {SOLUTION.map((s) => (
                <article key={s.key} className={`ps-sol-card ${card} ${cardHover} flex h-full flex-col gap-space-md p-space-lg`}>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-[2px] ${s.iconCls}`}>
                    <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
                  </span>
                  <h3 className="font-headline-sm text-headline-sm text-secondary">{s.title}</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{s.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 04 — Why it matters */}
        <section ref={mattersRef} aria-labelledby="matters-heading" className="relative isolate overflow-hidden border-b border-border bg-surface-container-low">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-space-lg px-container-padding-mobile py-[6rem] lg:px-container-padding-desktop">
            <p className={`ps-matters-fade flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
              <span className="lp-tnum text-primary-container">04</span> Why it matters
            </p>
            <h2 id="matters-heading" className="max-w-[26ch] font-headline-lg text-headline-lg-mobile text-secondary lg:text-headline-lg">
              A missed deadline or an empty account isn't a productivity problem — it's a <span className="text-primary-container">student outcome</span>.
            </h2>
            <p className="ps-matters-fade max-w-[60ch] font-body-lg text-body-lg text-on-surface-variant">
              Financial stress and disorganization don't stay contained to one app; they follow a student into grades, sleep, and whether they stay enrolled at all. Keeping notes, deadlines, and money in one grounded, always-available conversation gives that time and attention back — to the actual coursework, not the overhead of managing it.
            </p>
            <div className="ps-matters-fade flex flex-wrap items-center gap-space-md pt-space-sm">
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
    </>
  );
}
