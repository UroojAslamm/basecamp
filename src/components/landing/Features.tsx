"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP, MQ, EASE, type MQConditions } from "./motion";
import { card, cardHover, kicker } from "./ui";

const SPECIALISTS = [
  {
    key: "study",
    title: "Study",
    icon: "menu_book",
    iconCls: "bg-primary-container text-on-primary",
    body: "Record a lecture and get a transcript, structured notes and practice questions — then ask anything, answered from your own notes.",
    points: ["Lecture transcription", "Notes & practice questions", "Chapter-grounded Q&A"],
    meta: "CS301 · Lecture 7 · 12 notes",
    query: "Summarize Tuesday’s Raft lecture.",
  },
  {
    key: "finance",
    title: "Finance",
    icon: "pie_chart",
    iconCls: "bg-secondary-container text-on-secondary-container",
    body: "Log spending in plain language and see exactly where your stipend goes, before the month runs out.",
    points: ["Natural-language logging", "Category breakdowns", "Budget check-ins"],
    meta: "Food · $184.20 this month",
    query: "How much have I spent on food this month?",
  },
  {
    key: "calendar",
    title: "Calendar",
    icon: "calendar_today",
    iconCls: "bg-tertiary-fixed text-on-tertiary-fixed",
    body: "Tests and deadlines mentioned in a lecture land on your calendar automatically — no syllabus digging.",
    points: ["Auto-created from lectures", "Exam & deadline reminders", "“What’s due this week?”"],
    meta: "ECON210 Midterm · Oct 14",
    query: "When is my ECON midterm?",
  },
] as const;

type Geom = { paths: string[]; ends: [number, number][]; start: [number, number] };

export function Features() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const router = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const [geom, setGeom] = useState<Geom | null>(null);

  // Route geometry from layout offsets (immune to GSAP transforms). Tree on desktop, left rail when stacked.
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const measure = () => {
      const r = router.current;
      // ResizeObserver can fire after unmount / during Fast Refresh — refs may be null.
      if (!r) return;
      const stacked = window.innerWidth < 1024;
      const paths: string[] = [];
      const ends: [number, number][] = [];
      let start: [number, number];
      if (!stacked) {
        const x0 = r.offsetLeft + r.offsetWidth / 2;
        const y0 = r.offsetTop + r.offsetHeight;
        start = [x0, y0];
        for (const c of cards.current) {
          if (!c) continue;
          const x1 = c.offsetLeft + c.offsetWidth / 2;
          const y1 = c.offsetTop;
          const my = (y0 + y1) / 2;
          paths.push(`M ${x0} ${y0} C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`);
          ends.push([x1, y1]);
        }
      } else {
        const rail = 12;
        const inset = r.offsetLeft;
        const y0 = r.offsetTop + 40;
        start = [inset, y0];
        for (const c of cards.current) {
          if (!c) continue;
          const yi = c.offsetTop + 40;
          paths.push(`M ${inset} ${y0} L ${rail} ${y0} L ${rail} ${yi} L ${c.offsetLeft} ${yi}`);
          ends.push([c.offsetLeft, yi]);
        }
      }
      setGeom({ paths, ends, start });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(s);
    return () => ro.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { desktop, tall, reduce } = ctx.conditions as MQConditions;
        if (reduce) return;
        const pin = desktop && tall;
        const q = gsap.utils.selector(root);
        const routes = q<SVGPathElement>(".lp-route");
        const dots = q<SVGCircleElement>(".lp-dot");
        const nodes = q(".lp-node");
        const queries = q(".lp-query");
        const chips = q(".lp-chip");
        const segs = q(".lp-seg");

        gsap.from(q(".lp-feat-head > *"), {
          autoAlpha: 0,
          y: 20,
          stagger: 0.08,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: root.current, start: "top 75%" },
        });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: pin
            ? { trigger: root.current, start: "top top", end: "+=220%", pin: true, scrub: 0.8 }
            : { trigger: stage.current, start: "top 70%", end: "bottom 85%", scrub: 0.8 },
        });

        tl.from(router.current, { autoAlpha: 0, y: 24, duration: 0.8, ease: "power2.out" })
          .from(".lp-start-node", { scale: 0, transformOrigin: "50% 50%", duration: 0.3 }, "<0.4");

        SPECIALISTS.forEach((_, i) => {
          const at = `b${i}`;
          tl.addLabel(at, i === 0 ? ">" : ">0.3");
          if (i > 0) {
            tl.to(queries[i - 1], { autoAlpha: 0, y: -8, duration: 0.3 }, at)
              .to(chips[i - 1], { autoAlpha: 0, duration: 0.3 }, at)
              .fromTo(queries[i], { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3 }, `${at}+=0.2`);
          }
          tl.fromTo(chips[i], { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.3 }, `${at}+=0.3`);

          // Draw the route; the request "packet" rides the leading edge.
          const path = routes[i];
          const dot = dots[i];
          tl.fromTo(
            path,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 1,
              ease: "power1.inOut",
              onUpdate() {
                const p = this.progress();
                const len = path.getTotalLength();
                if (!len) return;
                const pt = path.getPointAtLength(p * len);
                dot.setAttribute("cx", String(pt.x));
                dot.setAttribute("cy", String(pt.y));
                dot.style.opacity = p > 0 && p < 1 ? "1" : "0";
              },
            },
            `${at}+=0.4`
          )
            .from(nodes[i], { scale: 0, transformOrigin: "50% 50%", duration: 0.25, ease: "back.out(2)" }, ">-0.05")
            .from(cards.current[i], { autoAlpha: 0, y: 36, duration: 0.7, ease: "power2.out" }, "<")
            .from(segs[i], { scaleX: 0, duration: 0.5 }, "<");
        });
        tl.to({}, { duration: 0.5 });
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="features" aria-labelledby="features-heading" className="relative">
      <div className="mx-auto flex min-h-[100svh] w-full max-w-[1280px] flex-col justify-center px-container-padding-mobile pb-space-2xl pt-[calc(4rem+2rem)] lg:px-container-padding-desktop">
        <div ref={stage} className="relative pl-8 lg:pl-0">
          {/* Routes (animated SVG) */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            {SPECIALISTS.map((s, i) => {
              const d = geom?.paths[i] ?? "";
              const end = geom?.ends[i] ?? [0, 0];
              return (
                <g key={s.key}>
                  <path d={d} className="fill-none stroke-border" strokeWidth="1" strokeDasharray="2 5" />
                  <path d={d} pathLength={1} className="lp-route fill-none stroke-primary-container" strokeWidth="1.5" strokeDasharray="1" strokeDashoffset="0" strokeLinecap="round" />
                  <circle className="lp-node fill-surface-container-lowest stroke-primary-container" strokeWidth="1.5" cx={end[0]} cy={end[1]} r="4" />
                  <circle className="lp-dot fill-primary-container" r="3.5" cx="0" cy="0" style={{ opacity: 0 }} />
                </g>
              );
            })}
            <circle className="lp-start-node fill-primary-container" cx={geom?.start[0] ?? 0} cy={geom?.start[1] ?? 0} r="4" opacity={geom ? 1 : 0} />
          </svg>

          {/* Row 1: heading · router · aside. Rows stay unpositioned so offsets resolve against the stage. */}
          <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12 lg:items-end">
            <div className="lp-feat-head col-span-4 -ml-8 flex flex-col gap-space-md pb-space-lg md:col-span-8 lg:col-span-4 lg:ml-0 lg:pb-0">
              <p className={`flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
                <span className="lp-tnum text-primary-container">02</span> Features
              </p>
              <h2 id="features-heading" className="font-headline-lg text-headline-lg-mobile text-secondary lg:text-headline-lg">
                One conversation. Three specialists.
              </h2>
            </div>

            <div ref={router} className="relative z-10 col-span-4 md:col-span-6 lg:col-span-4">
              <div className={`${card} ${cardHover} lp-shadow flex flex-col gap-space-md p-space-lg`}>
                <div className="flex items-center gap-space-sm">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-primary-container text-surface-container-high">
                    <span className="material-symbols-outlined text-[18px]">hub</span>
                  </span>
                  <span className={`text-foreground-muted ${kicker}`}>Router agent</span>
                  <span className="ml-auto flex items-center gap-space-xs font-label-md text-label-md text-secondary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-container" aria-hidden /> Live
                  </span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-secondary">BaseCamp Agent</h3>
                <div className="relative h-12 rounded-[2px] border border-border bg-surface-container-low">
                  {SPECIALISTS.map((s, i) => (
                    <p
                      key={s.key}
                      className={`lp-query absolute inset-0 flex items-center px-space-md font-body-md text-body-md text-on-surface ${i === 0 ? "" : "invisible opacity-0"}`}
                    >
                      <span className="truncate">“{s.query}”</span>
                    </p>
                  ))}
                </div>
                <div className="relative flex h-6 items-center gap-space-sm font-label-md text-label-md text-foreground-muted">
                  Routing to
                  <span className="relative inline-block h-6 w-28">
                    {SPECIALISTS.map((s, i) => (
                      <span
                        key={s.key}
                        className={`lp-chip absolute inset-y-0 left-0 inline-flex items-center gap-space-xs rounded-[2px] border border-border bg-surface-container-lowest px-space-sm text-secondary ${i === 0 ? "" : "invisible opacity-0"}`}
                      >
                        <span className="material-symbols-outlined text-[14px]">{s.icon}</span>
                        {s.title}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            </div>

            <div className="lp-feat-head col-span-4 hidden flex-col gap-space-md md:col-span-8 lg:col-span-4 lg:flex">
              <p className="max-w-[38ch] font-body-md text-body-md text-on-surface-variant">
                Every message goes to one agent. It reads intent, picks the specialist and the tools it needs, then answers in the same thread.
              </p>
              <div className="flex gap-space-xs" aria-hidden>
                {SPECIALISTS.map((s) => (
                  <span key={s.key} className="h-0.5 flex-1 overflow-hidden bg-border">
                    <span className="lp-seg block h-full origin-left bg-primary-container" />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: specialists */}
          <div className="mt-space-2xl grid grid-cols-1 gap-gutter lg:mt-space-3xl lg:grid-cols-3">
            {SPECIALISTS.map((s, i) => (
              <div
                key={s.key}
                className="relative z-10"
                ref={(el) => {
                  cards.current[i] = el;
                }}
              >
                <article className={`${card} ${cardHover} flex h-full flex-col gap-space-md p-space-lg`}>
                  <div className="flex items-center justify-between">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-[2px] ${s.iconCls}`}>
                      <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
                    </span>
                    <span className={`text-foreground-muted ${kicker}`}>Specialist</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-secondary">{s.title}</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{s.body}</p>
                  <ul className="flex flex-col gap-space-xs">
                    {s.points.map((p) => (
                      <li key={p} className="flex items-center gap-space-sm font-label-md text-label-md text-secondary">
                        <span className="material-symbols-outlined text-[16px] text-primary-container">check</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                  <p className="lp-tnum mt-auto border-t border-border pt-space-md font-tabular-counter text-tabular-counter text-foreground-muted">{s.meta}</p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
