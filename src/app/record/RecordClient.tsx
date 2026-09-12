"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDB } from "@/lib/useDB";
import { getLectures } from "@/lib/db";
import { transcribeAudio, createMediaRecorder } from "@/lib/assembly";
import { executeTool } from "@/lib/tools";
import { useToast } from "@/components/basecamp/Toast";

const BAR_HEIGHTS = [6, 10, 4, 12, 8, 14, 7, 11, 5, 12, 9, 6, 10, 4];

function fmtElapsed(sec: number) {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function RecordClient() {
  const { db } = useDB();
  const push = useToast();
  const courses = db.courses;
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [openCourse, setOpenCourse] = useState(courses[0]?.id ?? "");
  const [transcript, setTranscript] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recRef = useRef<{ stop: () => void; pause: () => void; resume: () => void } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const addLog = (m: string) => setLog((l) => [...l, `${new Date().toLocaleTimeString()} — ${m}`]);
  const course = courses.find((c) => c.id === courseId);

  useEffect(() => {
    if (recording && !paused) {
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [recording, paused]);

  const runTranscriptPipeline = async (source: File | Blob, defaultTitle: string) => {
    setBusy(true);
    addLog("Uploading audio…");
    try {
      const t = await transcribeAudio(source, (s) => addLog(s));
      setTranscript(t);
      addLog("Transcript ready → agent deciding…");
      const saved: any = await executeTool("saveLecture", {
        courseId,
        title: defaultTitle,
        transcript: t,
        date: new Date().toISOString().slice(0, 10),
      });
      addLog(`Saved lecture "${saved.title}" to ${course?.code ?? courseId}`);
      if (/exam|test|midterm|deadline/i.test(t)) {
        await executeTool("createCalendarEvent", {
          title: `Review: ${saved.title}`,
          date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
          type: "exam",
        });
        addLog("Calendar event created from transcript");
      }
      push("Lecture saved to Study");
    } catch (e: any) {
      addLog(`Error: ${e.message}`);
      push("Something went wrong processing the audio", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (f: File) => runTranscriptPipeline(f, f.name.replace(/\.[^/.]+$/, ""));

  const startRecording = async () => {
    const h = createMediaRecorder(
      (blob) => runTranscriptPipeline(blob, `Lecture ${new Date().toLocaleDateString()}`),
      () => push("Microphone error — check permissions", "error")
    );
    try {
      await h.start();
      recRef.current = h;
      setRecording(true);
      setPaused(false);
      setElapsed(0);
      addLog("Recording started");
    } catch {
      push("Couldn't access the microphone", "error");
    }
  };

  const togglePause = () => {
    if (!recRef.current) return;
    if (paused) { recRef.current.resume(); addLog("Resumed"); } else { recRef.current.pause(); addLog("Paused"); }
    setPaused((p) => !p);
  };

  const stopAndProcess = () => {
    recRef.current?.stop();
    setRecording(false);
    setPaused(false);
    addLog("Recording stopped — processing");
  };

  return (
    <div className="grid grid-cols-10 gap-0 -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
      {/* Left Panel: Course Tree */}
      <aside className="col-span-3 bg-surface-container-high/60 border-r border-border p-5 flex flex-col gap-6">
        <div className="flex items-center gap-2 pb-4 border-b border-border/70">
          <span className="material-symbols-outlined text-primary text-[22px]">mic</span>
          <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">Record Lecture</h2>
        </div>
        <div className="flex flex-col gap-3 font-body-sm text-body-sm select-none">
          {courses.map((c) => {
            const lectures = getLectures(c.id);
            const isOpen = openCourse === c.id;
            const isSelected = courseId === c.id;
            return (
              <div key={c.id} className={`flex flex-col rounded-[2px] border overflow-hidden shadow-sm ${isSelected ? "border-primary bg-surface-container-lowest" : "border-border/70 bg-surface-container-lowest/70"}`}>
                <button
                  type="button"
                  onClick={() => { setCourseId(c.id); setOpenCourse(isOpen ? "" : c.id); }}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-surface-variant/50 text-secondary hover:text-primary transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`material-symbols-outlined text-[16px] text-primary transition-transform ${isOpen ? "rotate-90" : ""}`}>
                      {isOpen ? "expand_more" : "chevron_right"}
                    </span>
                    <span className="font-label-lg text-label-lg font-semibold truncate text-secondary">{c.code}: {c.name}</span>
                  </div>
                  <span className="font-tabular-counter text-[11px] text-foreground-muted">{lectures.length} lec</span>
                </button>
                {isOpen && (
                  <div className="flex flex-col pl-4 pr-2.5 py-2 space-y-1 border-t border-border/50 bg-surface-container-lowest">
                    {lectures.length === 0 && <div className="text-xs text-foreground-muted p-2">No lectures yet</div>}
                    {lectures.map((l) => (
                      <div key={l.id} className="flex items-center gap-2.5 p-2 rounded-[2px]">
                        <span className={`w-2.5 h-2.5 rounded-[2px] flex-shrink-0 ${l.transcript ? "bg-primary" : "border border-border"}`} />
                        <span className="truncate text-secondary font-body-sm text-body-sm">{l.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Panel */}
      <section className="col-span-7 p-6 flex flex-col gap-6 bg-background">
        <div className="flex flex-col gap-2 border-b border-border pb-5">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted tracking-widest">{course ? `${course.code}: ${course.name}` : "Select a course"}</span>
          <h1 className="font-headline-md text-headline-md text-secondary tracking-tight">New Recording</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={startRecording}
            disabled={recording || busy || !courseId}
            className="flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-primary-container hover:bg-primary text-surface-container-high font-label-lg text-label-lg shadow-sm transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">fiber_manual_record</span>
            <span>Start Recording</span>
          </button>
          <label className={`flex items-center gap-2 px-5 py-2.5 rounded-[2px] border border-border bg-surface-container-lowest text-secondary font-label-lg text-label-lg shadow-sm transition-all cursor-pointer ${busy || recording ? "opacity-50 pointer-events-none" : "hover:text-primary hover:border-outline"}`}>
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            <span>Upload Audio</span>
            <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </label>
        </div>

        {transcript && (
          <div className="bg-surface-container-lowest border border-border rounded-[2px] p-4">
            <p className="font-label-kicker text-label-kicker uppercase text-foreground-muted mb-2">Transcript</p>
            <p className="font-body-md text-body-md whitespace-pre-wrap">{transcript}</p>
          </div>
        )}

        <div className="bg-surface-container-low rounded-[2px] p-4 font-tabular-counter text-body-sm flex flex-col gap-1">
          <p className="font-label-kicker text-label-kicker uppercase text-foreground-muted mb-1">Agent Action Log</p>
          {log.length ? log.map((l, i) => <div key={i} className="text-secondary">{l}</div>) : <span className="text-foreground-muted">No actions yet</span>}
        </div>

        <Link href="/study" className="font-label-md text-label-md text-primary hover:underline self-start">
          ← Back to Study
        </Link>
      </section>

      {/* Recording overlay modal */}
      {recording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E5266]/45 backdrop-blur-sm">
          <div className="w-full max-w-[480px] bg-surface-container-lowest border border-border rounded-[2px] shadow-2xl p-8 flex flex-col items-center text-center gap-6">
            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-[2px] bg-error-container/60 border border-error/20">
                <span className={`w-2.5 h-2.5 rounded-[2px] bg-error ${paused ? "" : "animate-pulse"}`} />
                <span className="font-tabular-counter text-[14px] font-semibold text-error tracking-tight">
                  {paused ? "Paused" : "Recording"} — {fmtElapsed(elapsed)}
                </span>
              </div>
              <p className="font-label-md text-label-md text-secondary font-medium tracking-tight mt-1">
                {course ? `${course.code} // ${course.name}` : "Untitled Course"}
              </p>
            </div>

            <div className="w-full flex items-center justify-center gap-1.5 h-16 py-2 px-4 rounded-[2px] bg-surface-container-high/30">
              {BAR_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-[2px] ${i % 2 === 0 ? "bg-primary-container" : "bg-[#E8846F]"} ${paused ? "" : "animate-pulse"}`}
                  style={{ height: `${h * 4}px` }}
                />
              ))}
            </div>

            <div className="p-3.5 rounded-[2px] bg-surface-container-low border border-border/70 w-full text-left">
              <div className="flex items-center gap-1.5 mb-1 text-foreground-muted font-label-kicker text-[10px] uppercase tracking-wider">
                <span className="material-symbols-outlined text-[13px]">hearing</span>
                <span>Live Transcription Preview</span>
              </div>
              <p className="font-body-sm text-body-sm italic text-foreground-muted leading-relaxed">
                {paused ? "Paused — resume to continue capturing audio." : "Listening for lecture audio…"}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 w-full pt-1">
              <button
                type="button"
                onClick={togglePause}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors font-label-md text-label-md font-medium shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">{paused ? "play_arrow" : "pause"}</span>
                <span>{paused ? "Resume" : "Pause"}</span>
              </button>
              <button
                type="button"
                onClick={stopAndProcess}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[2px] bg-primary-container hover:bg-primary text-surface-container-high transition-colors font-label-md text-label-md font-medium shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">stop_circle</span>
                <span>Stop &amp; Process</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
