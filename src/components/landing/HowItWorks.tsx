"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ, EASE, ScrollTrigger, type MQConditions } from "./motion";
import { card, cardHover, kicker } from "./ui";

// Deterministic bar heights (no Math.random → no hydration mismatch)
const BARS = Array.from({ length: 44 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45)));

const LOG = [
  { tool: "transcribeAudio", result: "42 min · 6,380 words", t: "00:00:04" },
  { tool: "saveLecture", result: "CS301 · Lecture 7 — Raft", t: "00:00:09" },
  { tool: "generateNotes", result: "12 notes · 8 practice questions", t: "00:00:15" },
  { tool: "createCalendarEvent", result: "CS301 Midterm · Oct 14", t: "00:00:16" },
];

function RecordVisual() {
  return (
    <div className={`${card} ${cardHover} flex flex-col gap-space-md p-space-lg`}>
      <div className="flex items-center gap-space-sm">
        <span className="h-2 w-2 rounded-full bg-primary-container" aria-hidden />
        <span className={`text-secondary ${kicker}`}>Recording</span>
        <span className="lp-tnum ml-auto font-tabular-counter text-tabular-counter text-foreground-muted">00:42:18</span>
      </div>
      <div className="lp-wave flex h-16 items-center gap-[3px]" aria-hidden>
        {BARS.map((h, i) => (
          <span key={i} className="w-[3px] flex-1 rounded-[2px] bg-primary-container/80" style={{ height: `${(h * 100).toFixed(1)}%`, animationDelay: `${((i % 11) * -0.14).toFixed(2)}s` }} />
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-space-md">
        <span className="inline-flex items-center gap-space-xs font-label-md text-label-md text-secondary">
          <span className="material-symbols-outlined text-[16px]">school</span> CS301 · Distributed Systems
        </span>
        <span className="font-label-md text-label-md text-foreground-muted">or upload audio</span>
      </div>
    </div>
  );
}

function AgentVisual() {
  return (
    <div className={`${card} ${cardHover} flex flex-col p-space-lg`}>
      <div className="flex items-center gap-space-sm pb-space-md">
        <span className="material-symbols-outlined text-[18px] text-primary-container">hub</span>
        <span className={`text-secondary ${kicker}`}>Agent decision log</span>
      </div>
      <ul className="flex flex-col">
        {LOG.map((l) => (
          <li key={l.tool} className="lp-log flex items-center gap-space-sm border-t border-border py-space-sm">
            <span className="material-symbols-outlined text-[16px] text-primary-container">check_circle</span>
            <span className="font-label-md text-label-md text-secondary">{l.tool}</span>
            <span className="hidden truncate font-body-sm text-body-sm text-foreground-muted sm:inline">→ {l.result}</span>
            <span className="lp-tnum ml-auto font-tabular-counter text-tabular-counter text-foreground-muted">{l.t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SavedVisual() {
  return (
    <div className="flex flex-col gap-space-md">
      <div className={`${card} ${cardHover} flex flex-col gap-space-sm p-space-lg`}>
        <div className="flex items-center justify-between">
          <span className={`text-foreground-muted ${kicker}`}>Study · CS301</span>
          <span className="material-symbols-outlined text-[18px] text-primary-container">menu_book</span>
        </div>
        <p className="font-headline-sm text-headline-sm text-secondary">Lecture 7 — Raft consensus</p>
        <ul className="flex flex-col gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
          <li>· Leader election via randomized timeouts</li>
          <li>· Log replication and the commit index</li>
          <li>· Safety: the election restriction</li>
        </ul>
      </div>
      <div className={`${card} ${cardHover} flex items-center gap-space-md p-space-md`}>
        <span className="flex h-10 w-10 flex-col items-center justify-center rounded-[2px] bg-tertiary-fixed text-on-tertiary-fixed">
          <span className="font-label-kicker text-label-kicker uppercase leading-none">Oct</span>
          <span className="lp-tnum font-label-lg text-label-lg leading-none">14</span>
        </span>
        <div className="flex flex-col">
          <span className="font-label-lg text-label-lg text-secondary">CS301 Midterm</span>
          <span className="font-body-sm text-body-sm text-foreground-muted">Added from Lecture 7 · 10:00</span>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { n: "01", title: "Record or upload", body: "Pick the course, hit record in the lecture hall or drop in audio afterwards. AssemblyAI turns it into a clean transcript.", Visual: RecordVisual },
  { n: "02", title: "The agent decides", body: "Gemini reads the transcript and chooses what to do — write notes, draft practice questions, or put the midterm the professor mentioned on your calendar.", Visual: AgentVisual },
  { n: "03", title: "It’s already filed", body: "Notes land in Study under the right course and date; deadlines land in Calendar. Ask about any of it later, in the same thread.", Visual: SavedVisual },
];

export function HowItWorks() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { desktop, tall, reduce } = ctx.conditions as MQConditions;
        if (reduce) return;
        const q = gsap.utils.selector(root);
        const panels = q<HTMLElement>(".lp-panel");
        const reveal = (panel: HTMLElement, st: ScrollTrigger.Vars) =>
          gsap.from(panel.querySelectorAll(".lp-panel-reveal, .lp-log"), {
            autoAlpha: 0,
            y: 24,
            stagger: 0.07,
            duration: 0.8,
            ease: EASE,
            scrollTrigger: { toggleActions: "play none none reverse", ...st },
          });

        gsap.from(q(".lp-how-head > *"), {
          autoAlpha: 0,
          y: 20,
          stagger: 0.08,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: root.current, start: "top 75%" },
        });

        if (desktop && tall) {
          // Horizontal mode: the CSS switches layout off this attribute, so it only exists while pinned.
          const el = root.current!;
          el.setAttribute("data-horizontal", "");
          const track = q<HTMLElement>(".lp-track")[0];
          const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: () => `+=${dist()}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          });
          tl.to(track, { x: () => -dist() }, 0).fromTo(".lp-rail-fill", { scaleX: 0 }, { scaleX: 1 }, 0);

          reveal(panels[0], { trigger: el, start: "top 60%" });
          panels.slice(1).forEach((p) => reveal(p, { trigger: p, containerAnimation: tl, start: "left 75%" }));

          return () => el.removeAttribute("data-horizontal");
        }

        panels.forEach((p) => reveal(p, { trigger: p, start: "top 80%" }));
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="how" aria-labelledby="how-heading" className="group relative overflow-hidden border-t border-border bg-surface-container-low">
      <div className="flex min-h-[100svh] flex-col justify-center py-space-3xl group-data-[horizontal]:pt-[calc(4rem+2rem)] group-data-[horizontal]:pb-space-2xl">
        <div className="lp-how-head mx-auto flex w-full max-w-[1280px] flex-col gap-space-md px-container-padding-mobile lg:flex-row lg:items-end lg:justify-between lg:px-container-padding-desktop">
          <div className="flex flex-col gap-space-md">
            <p className={`flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
              <span className="lp-tnum text-primary-container">03</span> How it works
            </p>
            <h2 id="how-heading" className="max-w-[20ch] font-headline-lg text-headline-lg-mobile text-secondary lg:text-headline-lg">
              From lecture hall to filed, in three steps.
            </h2>
          </div>
          <div className="hidden w-64 items-center gap-space-sm group-data-[horizontal]:flex" aria-hidden>
            <span className="lp-tnum font-tabular-counter text-tabular-counter text-foreground-muted">01</span>
            <span className="h-px flex-1 bg-border">
              <span className="lp-rail-fill block h-full origin-left bg-primary-container" />
            </span>
            <span className="lp-tnum font-tabular-counter text-tabular-counter text-foreground-muted">03</span>
          </div>
        </div>

        <div className="mx-auto mt-space-2xl w-full max-w-[1280px] px-container-padding-mobile lg:px-container-padding-desktop group-data-[horizontal]:mx-0 group-data-[horizontal]:max-w-none group-data-[horizontal]:px-0">
          <ol className="lp-track grid grid-cols-1 gap-space-2xl lg:grid-cols-3 lg:gap-gutter group-data-[horizontal]:flex group-data-[horizontal]:w-max group-data-[horizontal]:gap-space-3xl group-data-[horizontal]:px-[max(2.5rem,calc((100vw_-_1280px)/2_+_2.5rem))]">
            {STEPS.map(({ n, title, body, Visual }) => (
              <li key={n} className="lp-panel flex flex-col gap-space-lg group-data-[horizontal]:w-[min(760px,56vw)] group-data-[horizontal]:flex-row group-data-[horizontal]:items-start group-data-[horizontal]:gap-space-xl">
                <div className="flex flex-col gap-space-md group-data-[horizontal]:w-[40%] group-data-[horizontal]:shrink-0">
                  <span className="lp-panel-reveal lp-tnum font-display text-display-mobile text-primary-container lg:text-display">{n}</span>
                  <h3 className="lp-panel-reveal font-headline-md text-headline-md text-secondary">{title}</h3>
                  <p className="lp-panel-reveal font-body-md text-body-md text-on-surface-variant">{body}</p>
                </div>
                <div className="lp-panel-reveal min-w-0 flex-1">
                  <Visual />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
