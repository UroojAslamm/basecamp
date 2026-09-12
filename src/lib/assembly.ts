"use client";

const KEY = process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY;
const BASE = "https://api.assemblyai.com/v2";

type ProgressCb = (status: string, pct?: number) => void;

function assertKey(): string {
  if (!KEY) throw new Error("NEXT_PUBLIC_ASSEMBLYAI_API_KEY missing — set in .env.local");
  return KEY;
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
    body: JSON.stringify({ audio_url: audioUrl, language_code: opts?.language_code }),
  });
  if (!res.ok) throw new Error(`AssemblyAI transcript create failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { id: string };
  return j.id;
}

export async function pollTranscript(id: string, onProgress?: ProgressCb): Promise<string> {
  const key = assertKey();
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(`${BASE}/transcript/${id}`, { headers: { authorization: key } });
    if (!res.ok) throw new Error(`AssemblyAI poll failed: ${res.status}`);
    const j = (await res.json()) as { status: string; text?: string; error?: string };
    onProgress?.(j.status, Math.min(90, i * 3));
    if (j.status === "completed") return j.text ?? "";
    if (j.status === "error") throw new Error(j.error ?? "Transcription error");
  }
  throw new Error("Transcription timeout (120s)");
}

/** Main entry per AGENTS.md §2/5: transcribeAudio(file) */
export async function transcribeAudio(file: Blob, onProgress?: ProgressCb): Promise<string> {
  if (!KEY) {
    onProgress?.("mock", 50);
    await new Promise((r) => setTimeout(r, 600));
    return "[MOCK TRANSCRIPT] Set NEXT_PUBLIC_ASSEMBLYAI_API_KEY for live transcription. Placeholder: Raft lecture — leader election uses randomized timeouts 150-300ms to avoid split votes; majority replication required to commit.";
  }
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

// --- MediaRecorder helpers for /record (T5) but exposed here for reuse ---
export function createMediaRecorder(
  onData: (blob: Blob) => void,
  onError?: (e: unknown) => void
): { start: () => Promise<MediaRecorder>; stop: () => void; pause: () => void; resume: () => void } {
  let rec: MediaRecorder | null = null;
  let chunks: BlobPart[] = [];
  return {
    start: async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4" });
      chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => { onData(new Blob(chunks, { type: rec?.mimeType })); stream.getTracks().forEach((t) => t.stop()); };
      rec.onerror = (e) => onError?.(e);
      rec.start(250);
      return rec;
    },
    stop: () => rec?.state !== "inactive" && rec?.stop(),
    pause: () => rec?.state === "recording" && rec.pause(),
    resume: () => rec?.state === "paused" && rec.resume(),
  };
}
