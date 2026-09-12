"use client";
import { useEffect, useState, type RefObject } from "react";

/** True while the element is on-screen, the tab is visible and motion isn't reduced — drives R3F's frameloop. */
export function useCanvasActive(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    const vis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rm = () => setReduced(mq.matches);
    rm();
    mq.addEventListener("change", rm);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      mq.removeEventListener("change", rm);
    };
  }, [ref]);
  return { active: inView && visible && !reduced, reduced };
}
