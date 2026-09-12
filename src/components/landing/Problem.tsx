"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, MQ, type MQConditions } from "./motion";
import { kicker } from "./ui";

const FRAGMENTS = [
  { icon: "description", label: "Notes app" },
  { icon: "picture_as_pdf", label: "syllabus.pdf" },
  { icon: "table_chart", label: "budget.xlsx" },
];

export function Problem() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { desktop, reduce } = ctx.conditions as MQConditions;
        if (reduce) return;

        const split = SplitText.create(".lp-problem-text", { type: "words" });

        // Markup is the finished state; everything below animates *from* the scattered state.
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: desktop
            ? { trigger: root.current, start: "top top", end: "+=140%", pin: true, scrub: 0.6 }
            : { trigger: root.current, start: "top 75%", end: "bottom 70%", scrub: 0.6 },
        });

        tl.from(split.words, { opacity: 0.14, stagger: 0.12, duration: 1 })
          .from(".lp-strike", { scaleX: 0, stagger: 0.25, duration: 0.8, ease: "power2.inOut" }, ">-0.2")
          .from(".lp-frag", { opacity: 1, stagger: 0.25, duration: 0.8 }, "<")
          .from(".lp-arrow", { scaleX: 0, duration: 0.6, ease: "power2.out" }, ">-0.2")
          .from(".lp-merged", { autoAlpha: 0, x: -12, duration: 0.8, ease: "power3.out" }, ">-0.2")
          .to({}, { duration: 0.6 }); // hold the finished frame before unpinning

        return () => split.revert();
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="problem" aria-labelledby="problem-heading" className="relative border-y border-border bg-surface-container-low">
      <div className="mx-auto flex min-h-[100svh] w-full max-w-[1280px] flex-col justify-center gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop">
        <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
          <p id="problem-heading" className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-foreground-muted md:col-span-8 lg:col-span-3 ${kicker}`}>
            <span className="lp-tnum text-primary-container">01</span> The problem
          </p>
          <p className="lp-problem-text col-span-4 max-w-[30ch] font-headline-lg text-headline-lg-mobile text-secondary md:col-span-8 lg:col-span-9 lg:text-headline-lg">
            Your lecture notes live in one app. Deadlines hide in a syllabus PDF. Your budget is a spreadsheet you stopped opening in week two.{" "}
            <span className="text-primary-container">BaseCamp puts one agent in front of all of it.</span>
          </p>
        </div>

        <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
          <div className="col-span-4 flex flex-wrap items-center gap-space-md md:col-span-8 lg:col-span-9 lg:col-start-4">
            {FRAGMENTS.map((f) => (
              <span
                key={f.label}
                className="lp-frag relative inline-flex h-9 items-center gap-space-sm rounded-[2px] border border-border bg-surface-container-lowest px-space-md font-label-md text-label-md text-foreground-muted opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">{f.icon}</span>
                {f.label}
                <span aria-hidden className="lp-strike absolute inset-x-2 top-1/2 h-px origin-left bg-primary-container" />
              </span>
            ))}
            <span aria-hidden className="lp-arrow hidden h-px w-12 origin-left bg-primary-container sm:block" />
            <span className="lp-merged inline-flex h-9 items-center gap-space-sm rounded-[2px] bg-primary-container px-space-md font-label-md text-label-md text-surface-container-high">
              <span className="material-symbols-outlined text-[16px]">forum</span>
              One BaseCamp thread
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
