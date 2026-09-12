"use client";

import "./landing.css";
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
