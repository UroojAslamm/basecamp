"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { update } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { fmtDate, fmtDuration, timeAgo } from "@/lib/date";
import { PIPELINE_STEPS } from "@/lib/lecture";
import { deleteAudio } from "@/lib/audioStore";
import { assemblyAvailable } from "@/lib/assembly";
import { llmAvailable } from "@/lib/gemini";
import { Button, EASE, EmptyState, Icon, Modal, Segmented, SOFT, stagger } from "@/components/basecamp/ui";
import { useRecorder } from "@/components/basecamp/recorder/RecorderProvider";
import { LiveWave, levelOf } from "@/components/basecamp/recorder/RecorderDock";
import { RecordingPlayer } from "@/components/basecamp/study/RecordingPlayer";
import { useToast } from "@/components/basecamp/Toast";
import { useShell } from "@/components/basecamp/shell/ShellProvider";

import { AgentScene } from "@/components/basecamp/three/AgentScene";

export default function RecordClient() {
  const { db } = useDB();
  const rec = useRecorder();
  const push = useToast();
  const { openSettings } = useShell();
  const [filter, setFilter] = useState<string>("all");
  const [deleting, setDeleting] = useState<string | null>(null);
  const live = rec.phase === "recording" || rec.phase === "paused";
  const list = db.recordings.filter((r) => filter === "all" || r.courseId === filter).sort((a, b) => b.createdAt - a.createdAt);
  const totalSec = db.recordings.reduce((n, r) => n + r.durationSec, 0);
  const course = db.courses.find((c) => c.id === rec.options?.courseId);
  // While recording, the specialists pulse toward the core with your voice.
  const pulse = useRef(0);
  const { getAnalyser, phase } = rec;
  useEffect(() => {
    if (phase !== "recording") {
      pulse.current = phase === "processing" ? 0.55 : 0;
      return;
    }
    let raf = 0;
    const buf = new Float32Array(512);
    const tick = () => {
      const an = getAnalyser();
      pulse.current = Math.min(0.75, levelOf(an, an && an.fftSize === 512 ? buf : undefined) * 9);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, getAnalyser]);

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="flex flex-col gap-8 max-w-6xl mx-auto">
      {/* Hero */}
      <motion.section variants={stagger.item} className="relative overflow-hidden rounded-[2px] border border-border bg-[radial-gradient(ellipse_at_75%_50%,#fff2e2_0%,#fbecd9_45%,#f5e6d3_100%)] shadow-sm">
        <div className="grid md:grid-cols-[1.1fr_1fr] items-center">
          <div className="relative z-10 p-6 sm:p-10 flex flex-col gap-5">
            <div>
              <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Lecture agent</span>
              <h1 className="font-headline-lg text-[32px] sm:text-headline-lg text-secondary tracking-tight mt-1">
                {live ? (rec.phase === "recording" ? "Listening…" : "Paused") : rec.phase === "processing" ? "Filing your lecture…" : "Record it once. Study it forever."}
              </h1>
              <p className="text-[14.5px] text-on-surface-variant mt-2 max-w-md leading-relaxed">
                {live
                  ? `${course ? `${course.code} · ${course.name}` : "Course will be auto-detected"}. Keep browsing — recording continues in the background.`
                  : "Transcribes, writes notes, files them into Course › Week › Chapter, adds mentioned deadlines to your calendar, and writes practice questions."}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {live ? (
                <motion.div key="live" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={SOFT} className="flex flex-col gap-4">
                  <LiveWave className="w-full max-w-sm h-12" bars={40} paused={rec.phase === "paused"} />
                  <div className="flex flex-wrap gap-2">
                    <Button icon={rec.phase === "recording" ? "pause" : "play_arrow"} onClick={rec.phase === "recording" ? rec.pause : rec.resume}>{rec.phase === "recording" ? "Pause" : "Resume"}</Button>
                    <Button variant="primary" icon="stop" onClick={rec.stop}>Finish &amp; process</Button>
                    <Button variant="ghost" icon="delete" onClick={rec.discard}>Discard</Button>
                  </div>
                </motion.div>
              ) : rec.phase === "processing" ? (
                <motion.ol key="proc" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={SOFT} className="flex flex-col gap-2 max-w-sm">
                  {PIPELINE_STEPS.map((s) => {
                    const st = rec.progress?.[s.id];
                    return (
                      <li key={s.id} className="flex items-center gap-2.5 text-[13px]">
                        <span className={`w-6 h-6 rounded-[2px] flex items-center justify-center shrink-0 transition-colors duration-300 ${st?.status === "done" ? "bg-primary-container text-surface-container-high" : st?.status === "running" ? "bg-surface-container-lowest text-primary-container ring-1 ring-primary-container/40" : "bg-surface-container-lowest/70 text-foreground-muted"}`}>
                          <Icon name={st?.status === "done" ? "check" : st?.status === "running" ? "progress_activity" : st?.status === "skipped" ? "remove" : s.icon} className={`text-[15px] ${st?.status === "running" ? "animate-spin" : ""}`} />
                        </span>
                        <span className={st?.status === "pending" ? "text-foreground-muted" : "text-secondary"}>{s.label}</span>
                        <span className="ml-auto text-[11.5px] text-foreground-muted truncate max-w-[50%]">{st?.detail}</span>
                      </li>
                    );
                  })}
                </motion.ol>
              ) : (
                <motion.div key="idle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={SOFT} className="flex flex-wrap gap-2">
                  <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} type="button" onClick={() => rec.openSetup()} className="h-11 px-5 rounded-[2px] bg-primary-container text-surface-container-high hover:bg-primary shadow-md flex items-center gap-2.5 text-[14px] font-semibold">
                    <span className="relative flex w-2.5 h-2.5"><span className="absolute inset-0 rounded-full bg-[#ff8a73] animate-ping opacity-70" /><span className="relative w-2.5 h-2.5 rounded-full bg-[#ffb4a4]" /></span>
                    Start recording
                  </motion.button>
                  <Button icon="upload_file" className="!h-11" onClick={() => rec.openSetup({ mode: "upload" })}>Upload audio</Button>
                  <Button icon="content_paste" variant="ghost" className="!h-11" onClick={() => rec.openSetup({ mode: "paste" })}>Paste transcript</Button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-wrap gap-2 text-[11px]">
              <button type="button" onClick={() => openSettings("ai")} className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-[2px] ${assemblyAvailable() ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-surface-container-lowest/80 text-foreground-muted"}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${assemblyAvailable() ? "bg-primary-container" : "bg-foreground-muted"}`} /> Transcription: {assemblyAvailable() ? "AssemblyAI" : "live captions / demo"}
              </button>
              <button type="button" onClick={() => openSettings("ai")} className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-[2px] ${llmAvailable() ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-surface-container-lowest/80 text-foreground-muted"}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${llmAvailable() ? "bg-primary-container" : "bg-foreground-muted"}`} /> Notes: {llmAvailable() ? "Gemini" : "local engine"}
              </button>
            </div>
          </div>
          <div className="relative h-[260px] md:h-[380px] -mt-6 md:mt-0">
            <AgentScene className="absolute inset-0" progress={pulse} density={0.65} />
          </div>
        </div>
      </motion.section>

      {/* Library */}
      <motion.section variants={stagger.item} className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">{db.recordings.length} recordings · {fmtDuration(totalSec)} of lectures</span>
            <h2 className="font-headline-md text-headline-md text-secondary tracking-tight">Chapter recordings</h2>
          </div>
          <div className="overflow-x-auto -mx-1 px-1">
            <Segmented layoutId="rec-filter" size="sm" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, ...db.courses.map((c) => ({ id: c.id, label: c.code, count: db.recordings.filter((r) => r.courseId === c.id).length }))]} />
          </div>
        </div>
        {list.length === 0 ? (
          <div className="rounded-[2px] border border-border bg-surface-container-lowest">
            <EmptyState icon="graphic_eq" title="No recordings here yet" body="Record or upload a lecture — it'll be linked to the notes the agent writes." action={<Button variant="primary" icon="mic" onClick={() => rec.openSetup({ courseId: filter === "all" ? undefined : filter })}>Record a lecture</Button>} />
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence initial={false}>
              {list.map((r) => {
                const c = db.courses.find((x) => x.id === r.courseId);
                const lec = db.lectures.find((l) => l.id === r.lectureId);
                const week = c?.weeks.find((w) => w.id === lec?.weekId);
                const ch = week?.chapters.find((x) => x.id === lec?.chapterId);
                return (
                  <motion.article key={r.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35, ease: EASE }} className="relative rounded-[2px] border border-border bg-surface-container-lowest p-4 shadow-sm flex flex-col gap-3 overflow-hidden">
                    <span className="absolute inset-y-0 left-0 w-1" style={{ background: c?.color }} />
                    <div className="flex items-start justify-between gap-3 pl-1">
                      <div className="min-w-0">
                        <p className="text-[10.5px] uppercase tracking-[0.16em] text-foreground-muted truncate">
                          {c?.code}{week ? ` › ${week.title.split(":")[0]}` : ""}{ch ? ` › ${ch.title}` : ""}
                        </p>
                        <h3 className="font-headline-sm text-[18px] text-secondary leading-6 truncate mt-0.5">{r.title}</h3>
                        <p className="text-[11.5px] text-foreground-muted mt-0.5">{fmtDate(new Date(r.createdAt).toISOString().slice(0, 10), { month: "short", day: "numeric" })} · {timeAgo(r.createdAt)}{r.size ? ` · ${(r.size / 1024 / 1024).toFixed(1)} MB` : ""}</p>
                      </div>
                      <span className={`shrink-0 inline-flex items-center gap-1 h-6 px-2 rounded-[2px] text-[11px] font-medium ${r.status === "ready" ? "bg-secondary-container/70 text-on-secondary-container" : r.status === "processing" ? "bg-primary-fixed text-primary-container" : "bg-error-container text-on-error-container"}`}>
                        <Icon name={r.status === "ready" ? "task_alt" : r.status === "processing" ? "progress_activity" : "error"} className={`text-[13px] ${r.status === "processing" ? "animate-spin" : ""}`} />
                        {r.status === "ready" ? "Filed" : r.status === "processing" ? "Processing" : "Failed"}
                      </span>
                    </div>
                    <RecordingPlayer rec={r} />
                    <div className="flex flex-wrap items-center gap-2 pl-1">
                      {lec && (
                        <>
                          <Link href={`/study?lecture=${lec.id}`} className="h-8 px-3 rounded-[2px] bg-primary-container text-surface-container-high text-[12px] font-semibold flex items-center gap-1.5 hover:bg-primary transition-colors">
                            <Icon name="edit_note" className="text-[16px]" /> Notes
                          </Link>
                          <Link href={`/study?lecture=${lec.id}&tab=questions`} className="h-8 px-3 rounded-[2px] border border-border text-secondary text-[12px] font-medium flex items-center gap-1.5 hover:border-outline hover:text-primary transition-colors">
                            <Icon name="quiz" className="text-[16px]" /> {lec.questions.length} questions
                          </Link>
                          <Link href={`/study?lecture=${lec.id}&tab=transcript`} className="h-8 px-3 rounded-[2px] border border-border text-secondary text-[12px] font-medium flex items-center gap-1.5 hover:border-outline hover:text-primary transition-colors">
                            <Icon name="subtitles" className="text-[16px]" /> Transcript
                          </Link>
                        </>
                      )}
                      {r.error && <span className="text-[12px] text-tertiary">{r.error}</span>}
                      <button type="button" onClick={() => setDeleting(r.id)} aria-label="Delete recording" className="ml-auto w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-tertiary hover:bg-surface-container">
                        <Icon name="delete" className="text-[17px]" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.section>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        size="sm"
        title="Delete this recording?"
        icon="delete"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                const id = deleting!;
                update((d) => {
                  d.recordings = d.recordings.filter((r) => r.id !== id);
                  for (const l of d.lectures) if (l.recordingId === id) l.recordingId = undefined;
                });
                void deleteAudio(id);
                setDeleting(null);
                push("Recording deleted — its notes were kept");
              }}
            >
              Delete audio
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-on-surface-variant">The audio is removed from this device. The lecture notes, transcript and questions stay in Study.</p>
      </Modal>
    </motion.div>
  );
}
