"use client";
// Global lecture recorder. Lives in the root layout so a recording keeps running while the
// student moves between pages; a floating dock shows the timer, waveform, captions and controls.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { runLecturePipeline, PIPELINE_STEPS, type LectureOptions, type PipelineProgress, type PipelineResult } from "@/lib/lecture";
import { computePeaks } from "@/lib/audioStore";
import { useToast } from "@/components/basecamp/Toast";
import { getDB } from "@/lib/db";
import { RecordSetup } from "./RecordSetup";
import { RecorderDock } from "./RecorderDock";

export type RecorderPhase = "idle" | "recording" | "paused" | "processing" | "done" | "error";

type SpeechRec = {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechCtor = new () => SpeechRec;
export function speechSupported() {
  return typeof window !== "undefined" && !!((window as unknown as { SpeechRecognition?: SpeechCtor }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition);
}

export type StartOptions = LectureOptions & { deviceId?: string; liveCaptions: boolean };

type Ctx = {
  phase: RecorderPhase;
  options: StartOptions | null;
  progress: PipelineProgress | null;
  result: PipelineResult | null;
  error: string | null;
  setupOpen: boolean;
  openSetup: (prefill?: Partial<StartOptions> & { mode?: "record" | "upload" | "paste" }) => void;
  closeSetup: () => void;
  start: (o: StartOptions) => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  discard: () => void;
  processFile: (file: File, o: LectureOptions) => Promise<void>;
  processText: (text: string, o: LectureOptions) => Promise<void>;
  reset: () => void;
  // High-frequency data is read imperatively so the whole tree doesn't re-render every frame.
  getElapsed: () => number;
  getAnalyser: () => AnalyserNode | null;
  caption: { subscribe: (fn: () => void) => () => void; get: () => { final: string; interim: string } };
  prefill: (Partial<StartOptions> & { mode?: "record" | "upload" | "paste" }) | null;
};

const RecorderCtx = createContext<Ctx | null>(null);
export function useRecorder() {
  const c = useContext(RecorderCtx);
  if (!c) throw new Error("useRecorder outside RecorderProvider");
  return c;
}

function pickMime() {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
}

function downsample(levels: number[], n = 64) {
  if (!levels.length) return Array.from({ length: n }, () => 0.1);
  const out: number[] = [];
  const size = levels.length / n;
  for (let i = 0; i < n; i++) {
    const slice = levels.slice(Math.floor(i * size), Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)));
    out.push(slice.length ? Math.max(...slice) : 0);
  }
  const top = Math.max(0.02, ...out);
  return out.map((v) => Math.max(0.06, v / top));
}

export function RecorderProvider({ children }: { children: ReactNode }) {
  const push = useToast();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [options, setOptions] = useState<StartOptions | null>(null);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [prefill, setPrefill] = useState<Ctx["prefill"]>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const levelsRef = useRef<number[]>([]);
  const levelTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechRef = useRef<SpeechRec | null>(null);
  const clock = useRef({ startedAt: 0, pausedAt: 0, pausedTotal: 0 });
  const phaseRef = useRef<RecorderPhase>("idle");
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  const discardRef = useRef(false);

  const captionState = useRef({ final: "", interim: "" });
  const captionListeners = useRef(new Set<() => void>());
  const caption = useMemo(
    () => ({
      subscribe: (fn: () => void) => {
        captionListeners.current.add(fn);
        return () => void captionListeners.current.delete(fn);
      },
      get: () => captionState.current,
    }),
    []
  );
  const setCaption = (next: { final: string; interim: string }) => {
    captionState.current = next;
    captionListeners.current.forEach((f) => f());
  };

  const getElapsed = useCallback(() => {
    const c = clock.current;
    if (!c.startedAt) return 0;
    const now = phaseRef.current === "paused" ? c.pausedAt : Date.now();
    return Math.max(0, (now - c.startedAt - c.pausedTotal) / 1000);
  }, []);

  const cleanup = useCallback(() => {
    if (levelTimer.current) clearInterval(levelTimer.current);
    levelTimer.current = null;
    speechRef.current?.abort();
    speechRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
    analyserRef.current = null;
  }, []);

  const finish = useCallback(
    (res: PipelineResult) => {
      setResult(res);
      setPhase("done");
      push(`${res.location}${res.eventIds.length ? ` · ${res.eventIds.length} deadline${res.eventIds.length === 1 ? "" : "s"} added` : ""}`, "success", {
        title: `“${res.lecture.title}” is ready`,
        icon: "task_alt",
        action: { label: "Open notes", onClick: () => router.push(`/study?lecture=${res.lecture.id}`) },
        duration: 8000,
      });
    },
    [push, router]
  );

  const runPipeline = useCallback(
    async (input: Parameters<typeof runLecturePipeline>[0]) => {
      setPhase("processing");
      setError(null);
      setResult(null);
      setProgress(Object.fromEntries(PIPELINE_STEPS.map((s) => [s.id, { status: "pending" }])) as PipelineProgress);
      try {
        const res = await runLecturePipeline(input, setProgress);
        finish(res);
      } catch (e) {
        setError((e as Error).message);
        setPhase("error");
        push("Couldn't process that lecture — the recording is saved in Recordings", "error");
      }
    },
    [finish, push]
  );

  const startSpeech = useCallback(() => {
    const Ctor = (window as unknown as { SpeechRecognition?: SpeechCtor }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition;
    if (!Ctor) return;
    const sr = new Ctor();
    sr.continuous = true;
    sr.interimResults = true;
    sr.lang = navigator.language || "en-US";
    sr.onresult = (e) => {
      let interim = "";
      let final = captionState.current.final;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const text = r[0].transcript.trim();
        if (!text) continue;
        if (r.isFinal) {
          const sentence = text.charAt(0).toUpperCase() + text.slice(1);
          final = `${final}${final ? " " : ""}${/[.?!]$/.test(sentence) ? sentence : sentence + "."}`;
        } else interim += `${text} `;
      }
      setCaption({ final, interim: interim.trim() });
    };
    // Chrome ends recognition after silences — restart while we're still recording.
    sr.onend = () => {
      if (speechRef.current === sr && phaseRef.current === "recording") {
        try {
          sr.start();
        } catch {
          /* already started */
        }
      }
    };
    sr.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") speechRef.current = null;
    };
    speechRef.current = sr;
    try {
      sr.start();
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(
    async (o: StartOptions) => {
      if (phaseRef.current === "recording" || phaseRef.current === "paused") return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: o.deviceId ? { deviceId: { exact: o.deviceId }, echoCancellation: true, noiseSuppression: true } : { echoCancellation: true, noiseSuppression: true },
        });
        streamRef.current = stream;
        const mime = pickMime();
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        chunksRef.current = [];
        levelsRef.current = [];
        discardRef.current = false;
        rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
        rec.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || mime || "audio/webm" });
          const durationSec = getElapsed();
          const peaks = downsample(levelsRef.current);
          const live = captionState.current.final;
          cleanup();
          clock.current = { startedAt: 0, pausedAt: 0, pausedTotal: 0 };
          if (discardRef.current) {
            setPhase("idle");
            return;
          }
          await runPipeline({ blob, liveTranscript: live, durationSec, peaks, source: "recording", options: o });
        };
        rec.start(1000);
        recRef.current = rec;

        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new AC();
        const src = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 512;
        an.smoothingTimeConstant = 0.8;
        src.connect(an);
        ctxRef.current = ac;
        analyserRef.current = an;
        const buf = new Float32Array(an.fftSize);
        levelTimer.current = setInterval(() => {
          if (phaseRef.current !== "recording") return;
          an.getFloatTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += v * v;
          levelsRef.current.push(Math.sqrt(sum / buf.length));
        }, 250);

        setCaption({ final: "", interim: "" });
        if (o.liveCaptions) startSpeech();
        clock.current = { startedAt: Date.now(), pausedAt: 0, pausedTotal: 0 };
        setOptions(o);
        setResult(null);
        setProgress(null);
        setError(null);
        setPhase("recording");
        setSetupOpen(false);
      } catch (e) {
        cleanup();
        const msg = (e as Error).name === "NotAllowedError" ? "Microphone access was blocked — allow it in your browser's site settings" : `Couldn't start recording: ${(e as Error).message}`;
        push(msg, "error");
        throw e;
      }
    },
    [cleanup, getElapsed, push, runPipeline, startSpeech]
  );

  const pause = useCallback(() => {
    if (recRef.current?.state !== "recording") return;
    recRef.current.pause();
    speechRef.current?.stop();
    clock.current.pausedAt = Date.now();
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    if (recRef.current?.state !== "paused") return;
    recRef.current.resume();
    clock.current.pausedTotal += Date.now() - clock.current.pausedAt;
    clock.current.pausedAt = 0;
    phaseRef.current = "recording";
    setPhase("recording");
    if (options?.liveCaptions && speechRef.current) {
      try {
        speechRef.current.start();
      } catch {
        /* ignore */
      }
    }
  }, [options]);

  const stop = useCallback(() => {
    if (!recRef.current || recRef.current.state === "inactive") return;
    if (recRef.current.state === "paused") {
      clock.current.pausedTotal += Date.now() - clock.current.pausedAt;
      clock.current.pausedAt = 0;
    }
    phaseRef.current = "processing";
    recRef.current.stop();
    recRef.current = null;
  }, []);

  const discard = useCallback(() => {
    discardRef.current = true;
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
    else cleanup();
    recRef.current = null;
    setPhase("idle");
    push("Recording discarded", "info", { icon: "delete" });
  }, [cleanup, push]);

  const processFile = useCallback(
    async (file: File, o: LectureOptions) => {
      setSetupOpen(false);
      setOptions({ ...o, liveCaptions: false });
      const durationSec = await new Promise<number>((res) => {
        const a = document.createElement("audio");
        a.preload = "metadata";
        a.onloadedmetadata = () => res(Number.isFinite(a.duration) ? a.duration : 0);
        a.onerror = () => res(0);
        a.src = URL.createObjectURL(file);
      });
      const peaks = await computePeaks(file);
      await runPipeline({ blob: file, durationSec, peaks, source: "upload", fileName: file.name.replace(/\.[^.]+$/, ""), options: { ...o, title: o.title || undefined } });
    },
    [runPipeline]
  );

  const processText = useCallback(
    async (text: string, o: LectureOptions) => {
      setSetupOpen(false);
      setOptions({ ...o, liveCaptions: false });
      await runPipeline({ manualTranscript: text, durationSec: 0, peaks: [], source: "upload", options: o });
    },
    [runPipeline]
  );

  const reset = useCallback(() => {
    setPhase("idle");
    setResult(null);
    setProgress(null);
    setError(null);
  }, []);

  // Warn before closing the tab mid-recording.
  useEffect(() => {
    if (phase !== "recording" && phase !== "paused" && phase !== "processing") return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  // Done card fades back to idle on its own.
  useEffect(() => {
    if (phase !== "done") return;
    const t = setTimeout(reset, 12000);
    return () => clearTimeout(t);
  }, [phase, reset]);

  const openSetup = useCallback((p?: Ctx["prefill"]) => {
    if (phaseRef.current === "recording" || phaseRef.current === "paused") return;
    setPrefill(p ?? null);
    setSetupOpen(true);
  }, []);

  const value: Ctx = {
    phase, options, progress, result, error, setupOpen, prefill,
    openSetup, closeSetup: () => setSetupOpen(false),
    start, pause, resume, stop, discard, processFile, processText, reset,
    getElapsed, getAnalyser: () => analyserRef.current, caption,
  };

  const isMarketing = pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/problem-solution");
  const defaults = getDB().settings;
  return (
    <RecorderCtx.Provider value={value}>
      {children}
      {!isMarketing && (
        <>
          <RecordSetup liveCaptionsDefault={defaults.liveCaptions} />
          <RecorderDock />
        </>
      )}
    </RecorderCtx.Provider>
  );
}
