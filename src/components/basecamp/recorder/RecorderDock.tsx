"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { PIPELINE_STEPS } from "@/lib/lecture";
import { fmtDuration } from "@/lib/date";
import { useDB } from "@/lib/useDB";
import { EASE, Icon, SPRING } from "../ui";
import { useRecorder } from "./RecorderProvider";

export function levelOf(an: AnalyserNode | null, buf?: Float32Array<ArrayBuffer>) {
  if (!an) return 0;
  const b = buf ?? new Float32Array(an.fftSize);
  an.getFloatTimeDomainData(b);
  let s = 0;
  for (const v of b) s += v * v;
  return Math.sqrt(s / b.length);
}

/** Live mirrored bar waveform from the analyser. */
export function LiveWave({ className = "", bars = 28, paused = false }: { className?: string; bars?: number; paused?: boolean }) {
  const { getAnalyser } = useRecorder();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hist = useRef<number[]>(Array(bars).fill(0.05));
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const buf = new Float32Array(512);
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      const c = canvas.current;
      if (!c) return;
      if (t - last > 70) {
        last = t;
        const an = getAnalyser();
        const lvl = paused ? 0.03 : Math.min(1, levelOf(an, an && an.fftSize === 512 ? buf : undefined) * 7 + 0.04);
        hist.current = [...hist.current.slice(1), lvl];
      }
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const gap = 2;
      const bw = (w - gap * (bars - 1)) / bars;
      hist.current.forEach((v, i) => {
        const bh = Math.max(2, v * h);
        ctx.fillStyle = i > bars - 5 ? "#8B4513" : i % 3 === 0 ? "#E8846F" : "#C7A48D";
        ctx.globalAlpha = 0.35 + (i / bars) * 0.65;
        ctx.fillRect(i * (bw + gap), (h - bh) / 2, bw, bh);
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [getAnalyser, bars, paused]);
  return <canvas ref={canvas} className={className} aria-hidden />;
}

function Timer() {
  const { getElapsed } = useRecorder();
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT(getElapsed()), 250);
    return () => clearInterval(id);
  }, [getElapsed]);
  return <span className="tabular-nums">{fmtDuration(t)}</span>;
}

function Captions() {
  const { caption } = useRecorder();
  const c = useSyncExternalStore(caption.subscribe, caption.get, caption.get);
  const tail = c.final.slice(-260);
  return (
    <p className="text-[12.5px] leading-relaxed text-on-surface-variant min-h-[40px] max-h-[88px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_30%)] flex flex-col justify-end">
      <span>
        {tail || (!c.interim && <span className="italic text-foreground-muted">Listening for speech…</span>)} <span className="italic text-foreground-muted">{c.interim}</span>
      </span>
    </p>
  );
}

export function RecorderDock() {
  const rec = useRecorder();
  const { db } = useDB();
  const [expanded, setExpanded] = useState(false);
  const bounds = useRef<HTMLDivElement>(null);
  const course = db.courses.find((c) => c.id === rec.options?.courseId);
  const live = rec.phase === "recording" || rec.phase === "paused";
  const visible = rec.phase !== "idle";
  const doneCount = rec.progress ? PIPELINE_STEPS.filter((s) => ["done", "skipped"].includes(rec.progress![s.id].status)).length : 0;
  const current = rec.progress ? PIPELINE_STEPS.find((s) => rec.progress![s.id].status === "running") : undefined;

  const [prevPhase, setPrevPhase] = useState(rec.phase);
  if (rec.phase !== prevPhase) {
    setPrevPhase(rec.phase);
    if (rec.phase === "processing") setExpanded(true);
  }

  return (
    <div ref={bounds} className="fixed inset-x-3 top-20 bottom-[calc(var(--app-bottom,0px)+0.75rem)] sm:inset-5 sm:top-20 z-[70] pointer-events-none">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="dock"
            drag
            dragMomentum={false}
            dragConstraints={bounds}
            dragElastic={0.08}
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={SPRING}
            className="pointer-events-auto absolute bottom-0 left-0 w-full sm:w-[400px] bg-surface-container-lowest/95 backdrop-blur-xl border border-border rounded-[2px] shadow-[0_18px_50px_-12px_rgba(46,82,102,0.4)] overflow-hidden touch-none"
            role="region"
            aria-label="Lecture recorder"
          >
            {/* Header row */}
            <div className="flex items-center gap-3 px-3.5 py-2.5">
              {live && (
                <>
                  <span className="relative flex w-3 h-3 shrink-0">
                    {rec.phase === "recording" && <span className="absolute inset-0 rounded-full bg-[#c0392b] animate-ping opacity-60" />}
                    <span className={`relative w-3 h-3 rounded-full ${rec.phase === "recording" ? "bg-[#c0392b]" : "bg-foreground-muted"}`} />
                  </span>
                  <div className="flex flex-col leading-tight min-w-[64px]">
                    <span className="text-[10px] tracking-[0.2em] uppercase text-foreground-muted">{rec.phase === "recording" ? "Recording" : "Paused"}</span>
                    <span className="text-[15px] font-semibold text-secondary">
                      <Timer />
                    </span>
                  </div>
                  <LiveWave className="flex-1 h-8 min-w-0" paused={rec.phase === "paused"} />
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={rec.phase === "recording" ? rec.pause : rec.resume} aria-label={rec.phase === "recording" ? "Pause" : "Resume"} className="w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline flex items-center justify-center transition-colors">
                      <Icon name={rec.phase === "recording" ? "pause" : "play_arrow"} className="text-[18px]" filled />
                    </button>
                    <motion.button whileTap={{ scale: 0.94 }} type="button" onClick={rec.stop} aria-label="Stop and process" className="h-8 px-2.5 rounded-[2px] bg-primary-container text-surface-container-high hover:bg-primary flex items-center gap-1.5 text-[12px] font-semibold transition-colors">
                      <Icon name="stop" className="text-[16px]" filled />
                      <span className="hidden min-[400px]:inline">Finish</span>
                    </motion.button>
                  </div>
                </>
              )}
              {rec.phase === "processing" && (
                <>
                  <span className="relative w-8 h-8 shrink-0 rounded-[2px] bg-primary-fixed flex items-center justify-center">
                    <motion.span className="absolute inset-0 rounded-[2px] border-2 border-primary-container/70 border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }} />
                    <Icon name={current?.icon ?? "graphic_eq"} className="text-[16px] text-primary-container" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-secondary truncate">{current?.label ?? "Processing"}…</p>
                    <p className="text-[11.5px] text-foreground-muted truncate">{(current && rec.progress?.[current.id].detail) || "Lecture agent is working"}</p>
                  </div>
                </>
              )}
              {rec.phase === "done" && rec.result && (
                <>
                  <motion.span initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 15 }} className="w-8 h-8 shrink-0 rounded-[2px] bg-primary-container text-surface-container-high flex items-center justify-center">
                    <Icon name="check" className="text-[18px]" />
                  </motion.span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-secondary truncate">{rec.result.lecture.title}</p>
                    <p className="text-[11.5px] text-foreground-muted truncate">{rec.result.location}</p>
                  </div>
                </>
              )}
              {rec.phase === "error" && (
                <>
                  <span className="w-8 h-8 shrink-0 rounded-[2px] bg-error-container text-on-error-container flex items-center justify-center">
                    <Icon name="error" className="text-[18px]" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-secondary">Processing failed</p>
                    <p className="text-[11.5px] text-foreground-muted truncate">{rec.error}</p>
                  </div>
                </>
              )}
              {!live && (
                <button type="button" onClick={() => (rec.phase === "processing" ? setExpanded((e) => !e) : rec.reset())} aria-label={rec.phase === "processing" ? "Toggle details" : "Dismiss"} className="w-7 h-7 rounded-[2px] text-foreground-muted hover:text-secondary hover:bg-surface-container flex items-center justify-center">
                  <Icon name={rec.phase === "processing" ? (expanded ? "expand_more" : "expand_less") : "close"} className="text-[18px]" />
                </button>
              )}
              {live && (
                <button type="button" onClick={() => setExpanded((e) => !e)} aria-label="Toggle details" className="w-7 h-7 -ml-1 rounded-[2px] text-foreground-muted hover:text-secondary hover:bg-surface-container flex items-center justify-center">
                  <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex">
                    <Icon name="expand_less" className="text-[18px]" />
                  </motion.span>
                </button>
              )}
            </div>

            {rec.phase === "processing" && (
              <div className="h-[2px] bg-surface-container">
                <motion.div className="h-full bg-primary-container" animate={{ width: `${(doneCount / PIPELINE_STEPS.length) * 100}%` }} transition={{ duration: 0.5, ease: EASE }} />
              </div>
            )}

            <AnimatePresence initial={false}>
              {expanded && rec.phase !== "done" && rec.phase !== "error" && (
                <motion.div key="more" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="overflow-hidden border-t border-border/70">
                  {live ? (
                    <div className="px-3.5 py-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted truncate">
                          {course ? `${course.code} · ${course.name}` : "Course auto-detected"}
                        </span>
                        {rec.options?.liveCaptions && <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-surface-container text-secondary">CC</span>}
                      </div>
                      {rec.options?.liveCaptions ? <Captions /> : <p className="text-[12.5px] italic text-foreground-muted">Audio is being captured. It&apos;ll be transcribed when you finish.</p>}
                      <div className="flex justify-between items-center pt-1">
                        <button type="button" onClick={rec.discard} className="text-[12px] text-tertiary hover:underline flex items-center gap-1">
                          <Icon name="delete" className="text-[15px]" /> Discard
                        </button>
                        <span className="text-[11px] text-foreground-muted">Drag me anywhere</span>
                      </div>
                    </div>
                  ) : (
                    <ol className="px-3.5 py-2.5 flex flex-col gap-1.5">
                      {PIPELINE_STEPS.map((s, i) => {
                        const st = rec.progress?.[s.id];
                        return (
                          <motion.li key={s.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }} className="flex items-center gap-2.5 text-[12.5px]">
                            <span className={`w-5 h-5 rounded-[2px] flex items-center justify-center shrink-0 transition-colors duration-300 ${st?.status === "done" ? "bg-primary-container text-surface-container-high" : st?.status === "running" ? "bg-primary-fixed text-primary-container" : st?.status === "error" ? "bg-error-container text-on-error-container" : "bg-surface-container text-foreground-muted"}`}>
                              {st?.status === "running" ? (
                                <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="flex">
                                  <Icon name="progress_activity" className="text-[14px]" />
                                </motion.span>
                              ) : (
                                <Icon name={st?.status === "done" ? "check" : st?.status === "skipped" ? "remove" : st?.status === "error" ? "close" : s.icon} className="text-[14px]" />
                              )}
                            </span>
                            <span className={st?.status === "pending" ? "text-foreground-muted" : "text-secondary"}>{s.label}</span>
                            <span className="ml-auto text-[11px] text-foreground-muted truncate max-w-[55%] text-right">{st?.detail}</span>
                          </motion.li>
                        );
                      })}
                    </ol>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {rec.phase === "done" && rec.result && (
              <div className="px-3.5 pb-3 flex flex-wrap gap-2">
                <Link href={`/study?lecture=${rec.result.lecture.id}`} onClick={rec.reset} className="h-8 px-3 rounded-[2px] bg-primary-container text-surface-container-high text-[12px] font-semibold flex items-center gap-1.5 hover:bg-primary transition-colors">
                  <Icon name="menu_book" className="text-[16px]" /> Open notes
                </Link>
                {rec.result.lecture.questions.length > 0 && (
                  <Link href={`/study?lecture=${rec.result.lecture.id}&tab=questions`} onClick={rec.reset} className="h-8 px-3 rounded-[2px] border border-border text-secondary text-[12px] font-medium flex items-center gap-1.5 hover:border-outline hover:text-primary transition-colors">
                    <Icon name="quiz" className="text-[16px]" /> {rec.result.lecture.questions.length} questions
                  </Link>
                )}
                {rec.result.eventIds.length > 0 && (
                  <Link href="/calendar" onClick={rec.reset} className="h-8 px-3 rounded-[2px] border border-border text-secondary text-[12px] font-medium flex items-center gap-1.5 hover:border-outline hover:text-primary transition-colors">
                    <Icon name="event" className="text-[16px]" /> {rec.result.eventIds.length} event{rec.result.eventIds.length === 1 ? "" : "s"}
                  </Link>
                )}
              </div>
            )}
            {rec.phase === "error" && (
              <div className="px-3.5 pb-3">
                <Link href="/record" onClick={rec.reset} className="text-[12px] text-primary-container hover:underline">Open recordings →</Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
