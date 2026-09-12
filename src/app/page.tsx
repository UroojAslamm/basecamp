import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "BaseCamp — Your AI study partner, always in session",
  description: "One conversation, routed to Study, Finance and Calendar specialists. Built on Google Gemini.",
};

export default function Home() {
  return (
    <>
      {/* Hero copy is pre-hidden for its entrance animation; without JS, show it. */}
      <noscript>
        <style>{`.lp-hero-reveal{visibility:visible!important}`}</style>
      </noscript>
      <Landing />
    </>
  );
}
