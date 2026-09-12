"use client";

import { useCallback, useEffect, useState } from "react";
import { getDB, getSeedDB, type DB } from "./db";

/**
 * Shared localStorage-DB subscription hook.
 * Reads `basecamp:db` on mount, re-reads on every mutation via `refresh()`,
 * and stays in sync across tabs/windows via the native `storage` event.
 *
 * The initial state must match the server-rendered markup (which can't see
 * localStorage), so it starts from the raw seed and swaps in the real
 * persisted value inside the effect below, after hydration.
 */
export function useDB() {
  const [db, setDb] = useState<DB>(getSeedDB);

  const refresh = useCallback(() => {
    setDb(getDB());
  }, []);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "basecamp:db") refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  return { db, refresh };
}
