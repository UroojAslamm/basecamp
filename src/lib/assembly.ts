"use client";

import { getDB } from "./db";

const ENV_KEY = process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY ?? "";
const BASE = "https://api.assemblyai.com/v2";

type ProgressCb = (status: string, pct?: number) => void;

export function assemblyKey(): string {
  try {
    return getDB().settings.assemblyKey || ENV_KEY;
  } catch {
    return ENV_KEY;
  }
}
export function assemblyAvailable() {
  return !!assemblyKey();
}

function assertKey(): string {
  const k = assemblyKey();
  if (!k) throw new Error("No AssemblyAI key — add one in Settings");
  return k;
}

export async function uploadAudio(file: Blob): Promise<string> {
  const key = assertKey();
  const res = await fetch(`${BASE}/upload`, { method: "POST", headers: { authorization: key }, body: file });
  if (!res.ok) throw new Error(`AssemblyAI upload failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { upload_url: string };
  if (!j.upload_url) throw new Error("AssemblyAI upload: no upload_url");
  return j.upload_url;
}

export async function createTranscript(audioUrl: string, opts?: { language_code?: string }): Promise<string> {
  const key = assertKey();
  const res = await fetch(`${BASE}/transcript`, {
    method: "POST",
    headers: { authorization: key, "content-type": "application/json" },
    body: JSON.stringify({ audio_url: audioUrl, language_code: opts?.language_code, punctuate: true, format_text: true }),
  });
  if (!res.ok) throw new Error(`AssemblyAI transcript create failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { id: string };
  return j.id;
}

export async function pollTranscript(id: string, onProgress?: ProgressCb): Promise<string> {
  const key = assertKey();
  // Lectures are long — allow up to ~10 minutes of server processing.
  for (let i = 0; i < 200; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch(`${BASE}/transcript/${id}`, { headers: { authorization: key } });
    if (!res.ok) throw new Error(`AssemblyAI poll failed: ${res.status}`);
    const j = (await res.json()) as { status: string; text?: string; error?: string };
    onProgress?.(j.status, Math.min(90, 40 + i * 2));
    if (j.status === "completed") return j.text ?? "";
    if (j.status === "error") throw new Error(j.error ?? "Transcription error");
  }
  throw new Error("Transcription timed out");
}

export async function transcribeAudio(file: Blob, onProgress?: ProgressCb): Promise<string> {
  if (file.size === 0) throw new Error("Empty audio file");
  if (file.size > 500 * 1024 * 1024) throw new Error("File too large (>500MB)");
  onProgress?.("uploading", 10);
  const url = await uploadAudio(file);
  onProgress?.("queued", 30);
  const id = await createTranscript(url);
  onProgress?.("processing", 40);
  const text = await pollTranscript(id, onProgress);
  onProgress?.("completed", 100);
  return text;
}

