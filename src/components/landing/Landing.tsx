"use client";

import "./landing.css";
import { useEffect } from "react";
import { ScrollTrigger, scrollToTarget } from "./motion";
import { SmoothScroll } from "./SmoothScroll";
import { Nav } from "./Nav";
import { Hero } from "./Hero";
import { Problem } from "./Problem";
import { Features } from "./Features";
import { HowItWorks } from "./HowItWorks";
import { Credibility } from "./Credibility";
import { FinalCTA } from "./FinalCTA";
import { Footer } from "./Footer";

export function Landing() {
  // Arriving via /#features etc. from another page: Next scrolls to the hash before the pinned sections
  // add their spacers, so it lands short. Re-scroll once pins exist and fonts have settled the layout.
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
        <Hero />
        <Problem />
        <Features />
        <HowItWorks />
        <Credibility />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
