"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getDB, getSeedDB, subscribe } from "./db";

/**
 * Shared DB subscription. Every mutation through `update()` (UI or agent tool)
 * re-renders all subscribers, and the native `storage` event keeps tabs in sync.
 * SSR + the hydration render use the seed snapshot; the persisted value swaps in right after.
 */
export function useDB() {
  const db = useSyncExternalStore(subscribe, getDB, getSeedDB);
  // Kept for callers written against the old manual-refresh API; the store already re-renders.
  const refresh = useCallback(() => {}, []);
  return { db, refresh };
}

const noopSubscribe = () => () => {};
/** True only after hydration — gate anything that must not render on the server. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
