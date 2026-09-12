"use client";

// Recording audio lives in IndexedDB (localStorage caps out around 5 MB);
// the DB only keeps metadata + a peaks array for waveform thumbnails.

const DB_NAME = "basecamp-audio";
const STORE = "recordings";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  });
}

export function putAudio(id: string, blob: Blob) {
  return tx("readwrite", (s) => s.put(blob, id));
}

export async function getAudio(id: string): Promise<Blob | undefined> {
  try {
    return (await tx<Blob | undefined>("readonly", (s) => s.get(id))) ?? undefined;
  } catch {
    return undefined;
  }
}

export function deleteAudio(id: string) {
  return tx("readwrite", (s) => s.delete(id)).catch(() => undefined);
}

export function clearAudio() {
  return tx("readwrite", (s) => s.clear()).catch(() => undefined);
}

/** Downsample a recording into `buckets` normalized peaks for a static waveform. */
export async function computePeaks(blob: Blob, buckets = 64): Promise<number[]> {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const data = buf.getChannelData(0);
    const size = Math.max(1, Math.floor(data.length / buckets));
    const peaks: number[] = [];
    for (let i = 0; i < buckets; i++) {
      let max = 0;
      for (let j = i * size; j < (i + 1) * size && j < data.length; j += 16) max = Math.max(max, Math.abs(data[j]));
      peaks.push(max);
    }
    ctx.close();
    const top = Math.max(0.01, ...peaks);
    return peaks.map((p) => Math.max(0.06, p / top));
  } catch {
    return Array.from({ length: buckets }, (_, i) => 0.3 + 0.4 * Math.abs(Math.sin(i * 0.7)));
  }
}
