"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** matchMedia as an external store; `false` on the server and during hydration. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

export function useWebGL() {
  return useSyncExternalStore(noopSubscribe, hasWebGL, () => false);
}

export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * `true` once the browser is idle after first paint. Heavy WebGL mounts wait for this so
 * text, buttons and entrance animations become interactive before three.js parses and compiles.
 */
export function useIdle(minDelay = 0, timeout = 1500) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let id = 0;
    // Wait out `minDelay` (e.g. an entrance animation), then for the first idle slot.
    const t = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") id = window.requestIdleCallback(() => setIdle(true), { timeout });
      else setIdle(true);
    }, minDelay);
    return () => {
      window.clearTimeout(t);
      if (id) window.cancelIdleCallback(id);
    };
  }, [minDelay, timeout]);
  return idle;
}
