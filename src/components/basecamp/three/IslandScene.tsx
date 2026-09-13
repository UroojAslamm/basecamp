"use client";
// The landing page's BaseCamp island, reused in the app as a slowly turning badge (Agent, Login).
// `routing` (0–1) lights the campfire → crystal → area threads; the Agent tab drives it from typing.

import { useRef, type RefObject } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useMediaQuery, useWebGL } from "@/components/landing/useMedia";
import { useCanvasActive } from "./useCanvasActive";

const IslandCanvas = dynamic(() => import("@/components/landing/island/IslandCanvas"), { ssr: false, loading: () => null });

export function IslandScene({ routing, className = "" }: { routing?: RefObject<number>; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { active, reduced } = useCanvasActive(ref);
  const webgl = useWebGL();
  const lite = useMediaQuery("(max-width: 1023px), (pointer: coarse)");
  return (
    <div ref={ref} className={`relative ${className}`} aria-hidden>
      {webgl ? (
        <IslandCanvas active={active} lite={lite} spin={!reduced} still={reduced} routing={routing} />
      ) : (
        <Image src="/landing/island-poster.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
      )}
    </div>
  );
}
