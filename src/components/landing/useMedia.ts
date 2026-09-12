"use client";

import { useSyncExternalStore } from "react";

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
