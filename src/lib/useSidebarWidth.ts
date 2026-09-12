"use client";
import { useEffect, useState, useCallback } from "react";

const KEY = "basecamp:sidebarWidth";
const DEFAULT = 320; // px
const MIN = 240;
const MAX = 420;

export function useSidebarWidth() {
  const [width, setWidth] = useState(DEFAULT);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    if (saved) {
      const n = parseInt(saved, 10);
      if (!isNaN(n)) setWidth(Math.min(MAX, Math.max(MIN, n)));
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        const n = parseInt(e.newValue, 10);
        if (!isNaN(n)) setWidth(Math.min(MAX, Math.max(MIN, n)));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setAndPersist = useCallback((v: number) => {
    const clamped = Math.min(MAX, Math.max(MIN, v));
    setWidth(clamped);
    localStorage.setItem(KEY, String(clamped));
    // notify other hooks in same tab
    window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: String(clamped) } as any));
  }, []);

  return { width, setWidth: setAndPersist, min: MIN, max: MAX } as const;
}
