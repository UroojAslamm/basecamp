"use client";
// The landing page's WebGL scene (Agent core + orbiting Study / Finance / Calendar), reused in the app.
// `progress` pulls the specialists into the core (0–1): the app drives it from typing and mic level.

import { useRef, type RefObject } from "react";
import dynamic from "next/dynamic";
import { useWebGL } from "@/components/landing/useMedia";
import { OrbitMark } from "@/components/landing/OrbitMark";
import { useCanvasActive } from "./useCanvasActive";

const HeroCanvas = dynamic(() => import("@/components/landing/HeroCanvas"), { ssr: false, loading: () => null });

export function AgentScene({ progress, offset = 0, density = 1, className = "" }: { progress?: RefObject<number>; offset?: number; density?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const idle = useRef(0);
  const { active, reduced } = useCanvasActive(ref);
  const webgl = useWebGL();
  return (
    <div ref={ref} className={`relative ${className}`} aria-hidden>
      {webgl && !reduced ? (
        <HeroCanvas progress={progress ?? idle} active={active} offset={offset} density={density} />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <OrbitMark className="h-full max-h-[320px] w-auto" />
        </div>
      )}
    </div>
  );
}
