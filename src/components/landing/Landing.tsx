"use client";

import "./landing.css";
import { useEffect } from "react";
import { ScrollTrigger, scrollToTarget } from "./motion";
import { SmoothScroll } from "./SmoothScroll";
import { Nav } from "./Nav";
import { IslandTour } from "./island/IslandTour";
import { Footer } from "./Footer";

export function Landing() {
  // Arriving via /#plan etc. from another page: Next scrolls to the hash before fonts settle and
  // ScrollTrigger measures, so it can land short. Re-scroll once layout is final.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    let cancelled = false;
    document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (cancelled) return;
        ScrollTrigger.refresh();
        scrollToTarget(hash, true);
      })
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <SmoothScroll />
      <Nav />
      <main className="bg-background">
        <IslandTour />
      </main>
      <Footer />
    </>
  );
}
