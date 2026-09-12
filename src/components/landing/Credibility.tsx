"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ, EASE, type MQConditions } from "./motion";
import { kicker } from "./ui";

const STACK = [
  { name: "Google Gemini API", role: "Reasoning, routing and function calling" },
  { name: "Google Cloud", role: "Model hosting and API infrastructure" },
  { name: "AssemblyAI", role: "Lecture-grade speech-to-text" },
];

const STATS = [
  { value: 3, label: "specialist agents behind one router" },
  { value: 8, label: "shared tools the agents can call" },
  { value: 1, label: "thread for everything" },
];

export function Credibility() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MQ, (ctx) => {
        const { reduce } = ctx.conditions as MQConditions;
        if (reduce) return;
        const q = gsap.utils.selector(root);

        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top 70%" }, defaults: { ease: EASE } })
          .from(q(".lp-cred-head > *"), { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.9 })
          .from(q(".lp-cred-rule"), { scaleX: 0, duration: 1.2, ease: "power2.inOut" }, "-=0.6")
          .from(q(".lp-cred-item"), { autoAlpha: 0, y: 16, stagger: 0.1, duration: 0.8 }, "-=0.9");

        // Count-ups run once, when the stats row arrives.
        const counters = q<HTMLElement>(".lp-count");
        counters.forEach((el) => {
          const target = Number(el.dataset.value);
          const o = { v: 0 };
          gsap.to(o, {
            v: target,
            duration: 1.4,
            ease: "power2.out",
            onUpdate: () => (el.textContent = String(Math.round(o.v))),
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
          el.textContent = "0";
        });
        return () => counters.forEach((el) => (el.textContent = el.dataset.value ?? ""));
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="built-on" aria-labelledby="built-heading" className="bg-inverse-surface text-inverse-on-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-space-2xl px-container-padding-mobile py-space-3xl lg:px-container-padding-desktop lg:py-[6rem]">
        <div className="lp-cred-head grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
          <p className={`col-span-4 flex items-center gap-space-sm self-start pt-3 text-inverse-on-surface/60 md:col-span-8 lg:col-span-3 ${kicker}`}>
            <span className="lp-tnum text-inverse-primary">04</span> Built on
          </p>
          <h2 id="built-heading" className="col-span-4 max-w-[22ch] font-headline-lg text-headline-lg-mobile md:col-span-8 lg:col-span-9 lg:text-headline-lg">
            Serious infrastructure under a friendly thread.
          </h2>
        </div>

        <div className="grid grid-cols-4 gap-gutter md:grid-cols-8 lg:grid-cols-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-9 lg:col-start-4">
            <span aria-hidden className="lp-cred-rule block h-px origin-left bg-inverse-on-surface/20" />
            <ul className="grid grid-cols-1 sm:grid-cols-3">
              {STACK.map((s) => (
                <li key={s.name} className="lp-cred-item flex flex-col gap-space-xs border-b border-inverse-on-surface/15 py-space-lg sm:border-b-0 sm:border-r sm:px-space-lg sm:first:pl-0 sm:last:border-r-0">
                  <span className="font-headline-sm text-headline-sm">{s.name}</span>
                  <span className="font-body-sm text-body-sm text-inverse-on-surface/60">{s.role}</span>
                </li>
              ))}
            </ul>
            <span aria-hidden className="lp-cred-rule block h-px origin-left bg-inverse-on-surface/20" />

            <ul className="mt-space-2xl grid grid-cols-1 gap-space-lg sm:grid-cols-3">
              {STATS.map((s) => (
                <li key={s.label} className="lp-cred-item flex flex-col gap-space-xs">
                  <span className="lp-count lp-tnum font-display text-display-mobile text-inverse-primary lg:text-display" data-value={s.value}>
                    {s.value}
                  </span>
                  <span className="font-label-md text-label-md text-inverse-on-surface/70">{s.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
