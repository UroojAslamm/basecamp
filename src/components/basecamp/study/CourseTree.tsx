"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Course, DB, Lecture } from "@/lib/db";
import { executeTool } from "@/lib/tools";
import { fmtDate, fmtDuration, timeAgo } from "@/lib/date";
import { Button, EASE, Field, Icon, Modal, Segmented, inputCls } from "../ui";
import { useRecorder } from "../recorder/RecorderProvider";
import { useToast } from "../Toast";
import { Waveform } from "./RecordingPlayer";

function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.34, ease: EASE }} className="overflow-hidden">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function LectureRow({ l, active, onSelect, db }: { l: Lecture; active: boolean; onSelect: () => void; db: DB }) {
  const stat = db.quizStats[l.id];
  const rec = l.recordingId ? db.recordings.find((r) => r.id === l.recordingId) : undefined;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full flex items-center justify-between gap-2 pl-2.5 pr-2 py-2 rounded-[2px] transition-colors text-left ${active ? "bg-surface-container text-primary" : "hover:bg-surface-variant/60"}`}
    >
      {active && <motion.span layoutId="lecture-active" className="absolute left-0 top-1 bottom-1 w-[2px] bg-primary-container" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
      <span className="flex items-center gap-2.5 min-w-0">
        <span className={`w-2.5 h-2.5 rounded-[2px] shrink-0 ${stat ? "bg-primary" : "border border-primary-container/60"}`} title={stat ? `${stat.correct}/${stat.attempts} correct` : "Not practised yet"} />
        <span className={`truncate text-[13px] ${active ? "text-primary font-medium" : "text-secondary group-hover:text-primary"}`}>{l.title}</span>
      </span>
      <span className="flex items-center gap-1 shrink-0 text-foreground-muted">
        {rec && <Icon name={rec.status === "processing" ? "progress_activity" : "graphic_eq"} className={`text-[14px] ${rec.status === "processing" ? "animate-spin" : ""}`} />}
        <span className="text-[10.5px] tabular-nums">{fmtDate(l.date, { month: "short", day: "numeric" })}</span>
      </span>
    </button>
  );
}

function CourseFolder({ c, db, sel, onSelect, query, forceOpen }: { c: Course; db: DB; sel: string; onSelect: (id: string) => void; query: string; forceOpen: boolean }) {
  const lectures = db.lectures.filter((l) => l.courseId === c.id);
  const containsSel = lectures.some((l) => l.id === sel);
  const [open, setOpen] = useState(containsSel || c.id === db.courses[0]?.id);
  const [closedWeeks, setClosedWeeks] = useState<Set<string>>(new Set());
  const q = query.toLowerCase();
  const matches = (l: Lecture) => !q || `${l.title} ${l.notes}`.toLowerCase().includes(q);
  const visible = lectures.filter(matches);
  if (q && !visible.length) return null;
  const isOpen = open || forceOpen || (!!q && visible.length > 0);
  const weeks = [...c.weeks].sort((a, b) => a.index - b.index);
  const unfiled = visible.filter((l) => !c.weeks.some((w) => w.id === l.weekId));

  return (
    <div className="flex flex-col rounded-[2px] bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
      <button onClick={() => setOpen(!isOpen)} className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-surface-variant/50 text-secondary hover:text-primary transition-colors" type="button" aria-expanded={isOpen}>
        <span className="flex items-center gap-2 min-w-0">
          <motion.span animate={{ rotate: isOpen ? 90 : 0 }} transition={{ duration: 0.25, ease: EASE }} className="flex">
            <Icon name="chevron_right" className="text-[16px] text-primary" />
          </motion.span>
          <span className="w-1.5 h-4 rounded-[1px] shrink-0" style={{ background: c.color }} />
          <span className="font-label-lg text-label-lg font-semibold truncate text-secondary">{c.code}: {c.name}</span>
        </span>
        <span className="font-tabular-counter text-[11px] text-foreground-muted shrink-0">{lectures.length} lec</span>
      </button>
      <Collapse open={isOpen}>
        <div className="border-t border-border/50 bg-surface-container-lowest py-1.5 px-1.5">
          {weeks.length === 0 && !unfiled.length && <p className="text-[12px] text-foreground-muted px-2 py-2">No lectures yet — record one and it will be filed here.</p>}
          {weeks.map((w) => {
            const wl = visible.filter((l) => l.weekId === w.id);
            if (q && !wl.length) return null;
            const wOpen = !closedWeeks.has(w.id) || !!q;
            return (
              <div key={w.id} className="mb-0.5">
                <button
                  type="button"
                  onClick={() => setClosedWeeks((s) => {
                    const n = new Set(s);
                    if (n.has(w.id)) n.delete(w.id);
                    else n.add(w.id);
                    return n;
                  })}
                  className="w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded-[2px] text-left hover:bg-surface-variant/40"
                >
                  <Icon name={wOpen ? "folder_open" : "folder"} className="text-[16px] text-primary-container/80" />
                  <span className="text-[12px] font-medium text-secondary truncate">{w.title}</span>
                  <span className="ml-auto text-[10.5px] text-foreground-muted tabular-nums">{wl.length}</span>
                </button>
                <Collapse open={wOpen}>
                  <div className="ml-3 pl-2 border-l border-border/70">
                    {w.chapters.map((ch) => {
                      const cl = wl.filter((l) => l.chapterId === ch.id);
                      if (!cl.length && q) return null;
                      return (
                        <div key={ch.id} className="py-0.5">
                          <p className="flex items-center gap-1.5 px-1.5 pt-1 pb-0.5 text-[11px] text-foreground-muted">
                            <Icon name="description" className="text-[13px]" />
                            <span className="truncate">{ch.title}</span>
                          </p>
                          {cl.length ? cl.sort((a, b) => a.date.localeCompare(b.date)).map((l) => <LectureRow key={l.id} l={l} db={db} active={sel === l.id} onSelect={() => onSelect(l.id)} />) : <p className="px-2 pb-1 text-[11px] text-foreground-muted/70 italic">Empty chapter</p>}
                        </div>
                      );
                    })}
                    {wl.filter((l) => !w.chapters.some((ch) => ch.id === l.chapterId)).map((l) => (
                      <LectureRow key={l.id} l={l} db={db} active={sel === l.id} onSelect={() => onSelect(l.id)} />
                    ))}
                  </div>
                </Collapse>
              </div>
            );
          })}
          {unfiled.map((l) => (
            <LectureRow key={l.id} l={l} db={db} active={sel === l.id} onSelect={() => onSelect(l.id)} />
          ))}
        </div>
      </Collapse>
    </div>
  );
}

function RecordingsList({ db, sel, onSelect, query }: { db: DB; sel: string; onSelect: (id: string) => void; query: string }) {
  const list = db.recordings.filter((r) => !query || r.title.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt);
  const rec = useRecorder();
  if (!list.length)
    return (
      <div className="text-center py-10 px-4 flex flex-col items-center gap-2">
        <Icon name="graphic_eq" className="text-[28px] text-foreground-muted" />
        <p className="text-[13px] text-secondary font-medium">No recordings yet</p>
        <p className="text-[12px] text-foreground-muted">Every lecture you record or upload lands here, linked to its notes.</p>
        <Button size="sm" variant="primary" icon="mic" onClick={() => rec.openSetup()}>Record a lecture</Button>
      </div>
    );
  return (
    <ul className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {list.map((r) => {
          const c = db.courses.find((x) => x.id === r.courseId);
          const active = r.lectureId === sel;
          return (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
              <button
                type="button"
                disabled={!r.lectureId}
                onClick={() => r.lectureId && onSelect(r.lectureId)}
                className={`w-full text-left rounded-[2px] border p-2.5 transition-colors ${active ? "border-primary-container bg-surface-container-lowest" : "border-border/70 bg-surface-container-lowest/70 hover:border-border hover:bg-surface-container-lowest"}`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-1.5 h-3.5 rounded-[1px]" style={{ background: c?.color }} />
                  <span className="text-[10.5px] uppercase tracking-[0.16em] text-foreground-muted">{c?.code}</span>
                  <span className="ml-auto text-[10.5px] text-foreground-muted">{timeAgo(r.createdAt)}</span>
                </div>
                <p className="text-[13px] text-secondary font-medium truncate">{r.title}</p>
                <Waveform peaks={r.peaks} bars={40} className="h-6 mt-1.5" dim={!r.hasAudio} />
                <div className="flex items-center justify-between mt-1.5 text-[11px] text-foreground-muted">
                  <span className="tabular-nums">{fmtDuration(r.durationSec)}</span>
                  {r.status === "processing" ? (
                    <span className="flex items-center gap-1 text-primary-container"><Icon name="progress_activity" className="text-[13px] animate-spin" /> Processing</span>
                  ) : r.status === "error" ? (
                    <span className="text-tertiary">Failed</span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Icon name="link" className="text-[13px]" /> {r.transcriptSource === "assemblyai" ? "AssemblyAI" : r.transcriptSource === "live" ? "Live captions" : r.transcriptSource === "demo" ? "Demo transcript" : "Notes linked"}
                    </span>
                  )}
                </div>
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

export function CourseTree({ db, sel, onSelect, activeCourse }: { db: DB; sel: string; onSelect: (id: string) => void; activeCourse?: string }) {
  const rec = useRecorder();
  const push = useToast();
  const [view, setView] = useState<"folders" | "recordings">("folders");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ code: "", name: "" });
  const totalQ = useMemo(() => db.lectures.reduce((n, l) => n + l.questions.length, 0), [db.lectures]);
  const live = rec.phase === "recording" || rec.phase === "paused";

  return (
    <div className="flex flex-col h-full p-5 gap-4 overflow-hidden">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
        <div className="flex items-center gap-2">
          <Icon name="auto_stories" className="text-primary text-[22px]" />
          <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">My Courses</h2>
        </div>
        <button type="button" aria-label="Add course" title="Add course" onClick={() => setAdding(true)} className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:bg-primary-container hover:text-surface-container-high hover:border-primary-container transition-colors shadow-sm">
          <Icon name="create_new_folder" className="text-[18px]" />
        </button>
      </div>

      <div className="flex gap-2">
        <motion.button
          whileTap={{ scale: 0.97 }}
          whileHover={{ y: -1 }}
          type="button"
          onClick={() => !live && rec.openSetup({ courseId: activeCourse })}
          className={`relative flex-1 h-10 rounded-[2px] flex items-center justify-center gap-2 text-[13px] font-semibold shadow-sm overflow-hidden ${live ? "bg-[#c0392b]/10 text-[#9b2c1c] border border-[#c0392b]/30" : "bg-primary-container text-surface-container-high hover:bg-primary"}`}
        >
          <span className="relative flex w-2.5 h-2.5">
            <span className={`absolute inset-0 rounded-full ${live ? "bg-[#c0392b] animate-ping opacity-60" : "bg-[#ff8a73]/60 animate-ping"}`} />
            <span className={`relative w-2.5 h-2.5 rounded-full ${live ? "bg-[#c0392b]" : "bg-[#ffb4a4]"}`} />
          </span>
          {live ? "Recording in progress" : "Record lecture"}
        </motion.button>
        <button type="button" title="Upload audio" aria-label="Upload audio" onClick={() => rec.openSetup({ courseId: activeCourse, mode: "upload" })} className="w-10 h-10 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline flex items-center justify-center shadow-sm">
          <Icon name="upload_file" className="text-[19px]" />
        </button>
      </div>

      <div className="relative">
        <Icon name="search" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[17px] text-foreground-muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={view === "folders" ? "Search lectures & notes" : "Search recordings"} className={`${inputCls} !pl-8 !py-1.5 !text-[13px]`} aria-label="Search" />
      </div>

      <Segmented layoutId="study-panel-view" size="sm" stretch value={view} onChange={setView} options={[{ id: "folders", label: "Folders", icon: "folder_copy" }, { id: "recordings", label: "Recordings", icon: "graphic_eq", count: db.recordings.length }]} />

      <div className="flex-1 min-h-0 overflow-y-auto bc-scroll -mr-2 pr-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} initial={{ opacity: 0, x: view === "folders" ? -10 : 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: EASE }} className="flex flex-col gap-3">
            {view === "folders" ? db.courses.map((c) => <CourseFolder key={c.id} c={c} db={db} sel={sel} onSelect={onSelect} query={query} forceOpen={false} />) : <RecordingsList db={db} sel={sel} onSelect={onSelect} query={query} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="pt-3 border-t border-border/70 flex items-center justify-between text-[11px] text-foreground-muted tabular-nums">
        <span>{db.lectures.length} lectures · {totalQ} questions</span>
        <span>{db.recordings.length} recordings</span>
      </div>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a course"
        icon="create_new_folder"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!draft.code.trim() || !draft.name.trim()}
              onClick={async () => {
                const r = await executeTool("addCourse", draft);
                push(r.summary, r.ok ? "success" : "error");
                if (r.ok) {
                  setAdding(false);
                  setDraft({ code: "", name: "" });
                }
              }}
            >
              Create
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Course code">
            <input value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="e.g. MATH221" className={inputCls} />
          </Field>
          <Field label="Course name" hint="Lectures you record for it are filed into Week › Chapter folders automatically.">
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Linear Algebra" className={inputCls} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
