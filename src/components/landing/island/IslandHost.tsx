"use client";

/**
 * One island for the whole app.
 *
 * The WebGL canvas is created once (on the first page that asks for it) and then *moved* between
 * pages instead of being torn down and rebuilt: pages render an <IslandSlot/>, and the host
 * re-parents a single portal container into whichever slot is current. The WebGL context,
 * compiled shaders, uploaded geometry and textures all survive navigation, so after the first
 * load the island appears instantly on Landing, Login and Agent.
 *
 * Mounted in AppProviders. It renders nothing (and never loads three.js) until a slot registers.
 */

import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useHydrated, useMediaQuery } from "../useMedia";
import { IslandLoader } from "./IslandLoader";

const IslandCanvas = dynamic(() => import("./IslandCanvas"), { ssr: false, loading: () => null });

export type IslandMode = "tour" | "spin" | "still";

type Slot = {
  id: string;
  el: HTMLElement;
  mode: IslandMode;
  active: boolean;
  routing?: RefObject<number>;
  /** Delay before the very first WebGL mount (e.g. let a hero entrance finish). */
  minDelay: number;
};

// ── Tiny external store ────────────────────────────────────────────────────────────────
let slot: Slot | null = null;
let slotCount = 0; // useId can repeat across pages; slot identity must not.
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSlot = () => slot;
const getReady = () => ready;
const getServer = () => null;
const getServerReady = () => false;

// The portal container is created once and lives for the whole session; it is what moves.
let portal: HTMLDivElement | null = null;
function getPortal() {
  if (!portal) {
    portal = document.createElement("div");
    portal.setAttribute("aria-hidden", "true");
    portal.style.cssText = "position:absolute;inset:0;opacity:0;transition:opacity 1.2s cubic-bezier(0.22,1,0.36,1);pointer-events:none;";
  }
  return portal;
}

function setSlot(next: Slot | null) {
  slot = next;
  emit();
}
function markReady() {
  if (ready) return;
  ready = true;
  emit();
}

// ── Host ───────────────────────────────────────────────────────────────────────────────
export function IslandHost() {
  const current = useSyncExternalStore(subscribe, getSlot, getServer);
  const isReady = useSyncExternalStore(subscribe, getReady, getServerReady);
  const lite = useMediaQuery("(max-width: 1023px), (pointer: coarse)");
  const hydrated = useHydrated();
  const [wanted, setWanted] = useState(false);

  // First slot decides when WebGL first loads (after its delay, in an idle slot); after that the
  // canvas is never unmounted.
  const firstDelay = current && !wanted ? current.minDelay : null;
  useEffect(() => {
    if (firstDelay === null) return;
    let idleId = 0;
    const t = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(() => setWanted(true), { timeout: 1500 });
      else setWanted(true);
    }, firstDelay);
    return () => {
      window.clearTimeout(t);
      if (idleId) window.cancelIdleCallback(idleId);
    };
  }, [firstDelay]);

  // Move the container into the current slot (or park it off-DOM when no page wants the island).
  useEffect(() => {
    const el = getPortal();
    if (current) current.el.appendChild(el);
    else el.remove();
  }, [current]);

  useEffect(() => {
    getPortal().style.opacity = isReady ? "1" : "0";
  }, [isReady]);

  if (!hydrated || !wanted) return null;
  return createPortal(
    <IslandCanvas
      active={!!current?.active}
      lite={lite}
      still={current?.mode === "still"}
      spin={current?.mode === "spin"}
      routing={current?.routing}
      slotKey={current?.id ?? ""}
      onReady={markReady}
    />,
    getPortal()
  );
}

// ── Slot ───────────────────────────────────────────────────────────────────────────────
export function IslandSlot({
  mode,
  active = true,
  routing,
  minDelay = 0,
  className = "",
  loaderClassName = "",
}: {
  mode: IslandMode;
  active?: boolean;
  routing?: RefObject<number>;
  minDelay?: number;
  className?: string;
  loaderClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [id] = useState(() => `island-slot-${++slotCount}`);
  const isReady = useSyncExternalStore(subscribe, getReady, getServerReady);

  // Claim the island while mounted; release only if nobody else has claimed it since.
  useEffect(() => {
    setSlot({ id, el: ref.current!, mode, active, routing, minDelay });
  }, [id, mode, active, routing, minDelay]);
  useEffect(
    () => () => {
      if (slot?.id === id) setSlot(null);
    },
    [id]
  );

  return (
    // `className` must position the slot (e.g. "absolute inset-0" or "relative h-80").
    <div ref={ref} className={className || "relative"} aria-hidden>
      <IslandLoader done={isReady} className={loaderClassName} />
    </div>
  );
}
