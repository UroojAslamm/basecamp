"use client";
// The landing page's BaseCamp island, reused in the app as a slowly turning badge (Agent, Login).
// `routing` (0–1) lights the campfire → crystal → area threads; the Agent tab drives it from typing.
// The canvas itself is shared app-wide (IslandHost) and moved here, so it is only built once.

import { useRef, type RefObject } from "react";
import Image from "next/image";
import { useWebGL } from "@/components/landing/useMedia";
import { IslandSlot } from "@/components/landing/island/IslandHost";
import { useCanvasActive } from "./useCanvasActive";

export function IslandScene({ routing, className = "" }: { routing?: RefObject<number>; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { active, reduced } = useCanvasActive(ref);
  const webgl = useWebGL();
  return (
    <div ref={ref} className={`relative ${className}`} aria-hidden>
      {webgl ? (
        <IslandSlot mode={reduced ? "still" : "spin"} active={active} routing={routing} className="absolute inset-0" />
      ) : (
        <Image src="/landing/island-poster.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
      )}
    </div>
  );
}
