"use client";
import { useCallback, useEffect, useState } from "react";

const KEY = "basecamp:sidebarWidth";
const DEFAULT = 320; // px
const MIN = 240;
const MAX = 420;
const clamp = (n: number) => Math.min(MAX, Math.max(MIN, n));

function read() {
  if (typeof window === "undefined") return DEFAULT;
  const n = parseInt(localStorage.getItem(KEY) ?? "", 10);
  return isNaN(n) ? DEFAULT : clamp(n);
}

/** Left-panel width shared by Agent and Study (persisted, synced across tabs and hooks). */
export function useSidebarWidth() {
  // Only rendered after hydration (pages are gated), so reading storage in the initializer is safe.
  const [width, setWidth] = useState(read);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        const n = parseInt(e.newValue, 10);
        if (!isNaN(n)) setWidth(clamp(n));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setAndPersist = useCallback((v: number) => {
    const clamped = clamp(v);
    setWidth(clamped);
    localStorage.setItem(KEY, String(clamped));
    // notify other hooks in same tab
    window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: String(clamped) }));
  }, []);

  return { width, setWidth: setAndPersist, min: MIN, max: MAX } as const;
}
