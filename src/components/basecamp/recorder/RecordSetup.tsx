"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useDB } from "@/lib/useDB";
import { assemblyAvailable } from "@/lib/assembly";
import { llmAvailable } from "@/lib/gemini";
import { Button, EASE, Field, Icon, Modal, Segmented, Select, Toggle, inputCls } from "../ui";
import { speechSupported, useRecorder } from "./RecorderProvider";

import { AgentScene } from "../three/AgentScene";

type Mode = "record" | "upload" | "paste";

export function RecordSetup({ liveCaptionsDefault }: { liveCaptionsDefault: boolean }) {
  const rec = useRecorder();
  const { db } = useDB();
  const [mode, setMode] = useState<Mode>("record");
  const [courseId, setCourseId] = useState<string>("auto");
  const [title, setTitle] = useState("");
  const [autoCalendar, setAutoCalendar] = useState(true);
  const [makeQuestions, setMakeQuestions] = useState(true);
  const [makePlan, setMakePlan] = useState(true);
  const [captions, setCaptions] = useState(liveCaptionsDefault);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [starting, setStarting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const canCaption = speechSupported();

  // Reset the form each time the dialog opens (render-time sync).
  const [wasOpen, setWasOpen] = useState(false);
  if (rec.setupOpen !== wasOpen) {
    setWasOpen(rec.setupOpen);
    if (rec.setupOpen) {
      setMode(rec.prefill?.mode ?? "record");
      if (rec.prefill?.courseId) setCourseId(rec.prefill.courseId);
      setFile(null);
      setText("");
      setTitle("");
    }
  }
  useEffect(() => {
    if (!rec.setupOpen) return;
    navigator.mediaDevices?.enumerateDevices?.().then((d) => setDevices(d.filter((x) => x.kind === "audioinput"))).catch(() => undefined);
  }, [rec.setupOpen]);

  const opts = { courseId, title: title.trim() || undefined, autoCalendar, makeQuestions, makePlan };

  const go = async () => {
    setStarting(true);
    try {
      if (mode === "record") await rec.start({ ...opts, liveCaptions: captions && canCaption, deviceId: deviceId || undefined });
      else if (mode === "upload" && file) void rec.processFile(file, opts);
      else if (mode === "paste" && text.trim()) void rec.processText(text, opts);
    } catch {
      /* toast already shown */
    } finally {
      setStarting(false);
    }
  };

  const engine = assemblyAvailable() ? "AssemblyAI" : mode === "record" && captions && canCaption ? "live browser captions" : "demo transcript (add an AssemblyAI key in Settings)";
  const courseOpts = [
    { value: "auto", label: "Auto-detect from content", icon: "auto_awesome" },
    ...db.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}`, color: c.color })),
  ];

  return (
    <Modal
      open={rec.setupOpen}
      onClose={rec.closeSetup}
      size="lg"
      footer={
        <div className="w-full flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[12px] text-foreground-muted flex items-center gap-1.5">
            <Icon name="info" className="text-[15px]" />
            {mode === "record" ? "Keeps recording in the background while you use BaseCamp." : "Processing runs in the background — you'll get a notification."}
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={rec.closeSetup}>Cancel</Button>
            <Button variant="primary" onClick={go} disabled={starting || (mode === "upload" && !file) || (mode === "paste" && text.trim().split(/\s+/).length < 15)} icon={mode === "record" ? "fiber_manual_record" : "auto_awesome"} className={mode === "record" ? "!bg-[#9b2c1c] hover:!bg-[#7d2215]" : ""}>
              {mode === "record" ? (starting ? "Starting…" : "Start recording") : "Process lecture"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="-mx-6 -mt-5 mb-5 relative h-[190px] sm:h-[210px] overflow-hidden border-b border-border/70 bg-[radial-gradient(ellipse_at_center,#fff2e2_0%,#fbecd9_55%,#f5e6d3_100%)]">
        <AgentScene className="absolute inset-0" offset={0.2} density={0.5} />
        <div className="absolute left-6 top-5">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Lecture agent</span>
          <h2 className="font-headline-md text-[26px] leading-8 text-secondary mt-1">New lecture</h2>
        </div>
        <button type="button" onClick={rec.closeSetup} aria-label="Close" className="absolute right-4 top-4 w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container-lowest/70 transition-colors">
          <Icon name="close" className="text-[20px]" />
        </button>
        <div className="absolute left-6 right-6 bottom-4 flex flex-wrap gap-1.5">
          {["Transcribe", "Notes", "File to folder", "Calendar", "Quiz", "Study plan"].map((s, i) => (
            <motion.span key={s} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05, duration: 0.4, ease: EASE }} className="px-2 py-0.5 rounded-[2px] bg-surface-container-lowest/80 backdrop-blur border border-border/70 text-[11px] text-secondary">
              {s}
            </motion.span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <Segmented
          layoutId="rec-mode"
          stretch
          value={mode}
          onChange={setMode}
          options={[
            { id: "record", label: "Record", icon: "mic" },
            { id: "upload", label: "Upload audio", icon: "upload_file" },
            { id: "paste", label: "Paste transcript", icon: "content_paste" },
          ]}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Course">
            <Select value={courseId} onChange={setCourseId} options={courseOpts} label="Course" />
          </Field>
          <Field label="Lecture title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Auto — named from content" className={inputCls} />
          </Field>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={mode} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }}>
            {mode === "record" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Microphone">
                  <Select
                    value={deviceId}
                    onChange={setDeviceId}
                    label="Microphone"
                    options={[{ value: "", label: "System default", icon: "mic" }, ...devices.filter((d) => d.deviceId && d.deviceId !== "default").map((d, i) => ({ value: d.deviceId, label: d.label || `Microphone ${i + 1}` }))]}
                  />
                </Field>
                <div className="flex items-center justify-between gap-3 border border-border rounded-[2px] px-3 py-2 bg-surface-container-low/60 self-end h-[38px]">
                  <span className="text-[13px] text-secondary flex items-center gap-2">
                    <Icon name="closed_caption" className="text-[18px] text-foreground-muted" />
                    Live captions
                    {!canCaption && <span className="text-[11px] text-foreground-muted">(not in this browser)</span>}
                  </span>
                  <Toggle checked={captions && canCaption} onChange={setCaptions} disabled={!canCaption} label="Live captions" />
                </div>
              </div>
            )}
            {mode === "upload" && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f && f.type.startsWith("audio")) setFile(f);
                }}
                onClick={() => fileInput.current?.click()}
                className={`cursor-pointer rounded-[2px] border border-dashed px-4 py-7 flex flex-col items-center gap-2 text-center transition-colors ${dragOver ? "border-primary-container bg-primary-fixed/40" : "border-border hover:border-outline bg-surface-container-low/50"}`}
              >
                <Icon name={file ? "audio_file" : "cloud_upload"} className="text-[28px] text-primary-container" />
                <p className="text-[14px] text-secondary font-medium">{file ? file.name : "Drop an audio file or click to browse"}</p>
                <p className="text-[12px] text-foreground-muted">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · ready` : "MP3, M4A, WAV, WEBM · up to 500 MB"}</p>
                <input ref={fileInput} type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
              </div>
            )}
            {mode === "paste" && (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                placeholder="Paste a lecture transcript (or your own rough notes). The lecture agent will turn it into notes, file it and pull out deadlines."
                className={`${inputCls} resize-y leading-relaxed`}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="rounded-[2px] border border-border bg-surface-container-low/50">
          <div className="px-3.5 py-2.5 border-b border-border/70 flex items-center gap-2">
            <Icon name="smart_toy" className="text-[16px] text-primary-container" />
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">When it&apos;s done, the agent will</span>
          </div>
          {[
            { label: "Add mentioned exams & deadlines to Calendar", v: autoCalendar, set: setAutoCalendar, icon: "event_upcoming" },
            { label: "Write practice questions from the notes", v: makeQuestions, set: setMakeQuestions, icon: "quiz" },
            { label: "Build a study plan for upcoming exams", v: makePlan, set: setMakePlan, icon: "local_library" },
          ].map((o) => (
            <label key={o.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-b last:border-b-0 border-border/50 cursor-pointer hover:bg-surface-container-lowest/60 transition-colors">
              <span className="flex items-center gap-2.5 text-[13px] text-secondary">
                <Icon name={o.icon} className="text-[18px] text-foreground-muted" />
                {o.label}
              </span>
              <Toggle checked={o.v} onChange={o.set} label={o.label} />
            </label>
          ))}
        </div>
        <p className="text-[11.5px] text-foreground-muted -mt-2">
          Transcription: <span className="text-secondary">{mode === "paste" ? "not needed" : engine}</span> · Notes: <span className="text-secondary">{llmAvailable() ? "Gemini" : "local engine"}</span>
        </p>
      </div>
    </Modal>
  );
}
