"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import type Lenis from "lenis";

// Registered once, only from landing-route modules — keeps GSAP out of the app shell.
gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Shared gsap.matchMedia conditions. Every scroll effect branches on these. */
export const MQ = {
  desktop: "(min-width: 1024px)",
  // Pinned sections only pin when the viewport can actually hold them.
  tall: "(min-height: 700px)",
  reduce: "(prefers-reduced-motion: reduce)",
} as const;

export type MQConditions = { desktop: boolean; tall: boolean; reduce: boolean };

/** Ease used across the page — same curve as the app's page transitions. */
export const EASE = "power3.out";

// Lenis instance is owned by <SmoothScroll>; sections just ask to scroll somewhere.
let lenisRef: Lenis | null = null;
export function setLenis(l: Lenis | null) {
  lenisRef = l;
}

export function scrollToTarget(target: string, immediate = false) {
  const el = document.querySelector<HTMLElement>(target);
  if (!el) return;
  if (lenisRef) {
    lenisRef.scrollTo(el, { offset: 0, duration: 1.4, immediate, force: true });
  } else {
    const reduce = window.matchMedia(MQ.reduce).matches;
    el.scrollIntoView({ behavior: reduce || immediate ? "auto" : "smooth", block: "start" });
  }
}
