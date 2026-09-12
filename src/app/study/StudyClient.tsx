"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useDB } from "@/lib/useDB";
import { getLectures, upsertLecture } from "@/lib/db";
import { generate } from "@/lib/gemini";
import { useToast } from "@/components/basecamp/Toast";
import { useSidebarWidth } from "@/lib/useSidebarWidth";

type Question = { question: string; options?: string[]; answer: string };

export default function StudyClient() {
  const { db, refresh } = useDB();
  const push = useToast();
  const [openCourse, setOpenCourse] = useState<string>(db.courses[0]?.id ?? "");
  const [sel, setSel] = useState<string>(db.lectures[0]?.id ?? "");
  type StudyTab = "notes" | "questions" | "transcript";
  const [tab, setTab] = useState<StudyTab>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("basecamp:studyTab") as StudyTab | null;
      if (saved === "notes" || saved === "questions" || saved === "transcript") return saved;
    }
    return "notes";
  });
  const [qa, setQa] = useState("");
  const [qaAns, setQaAns] = useState("");
  const [asking, setAsking] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("basecamp:studyTab", tab);
  }, [tab]);

  const { width: sidebarWidth, setWidth: setSidebarWidth } = useSidebarWidth();
  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: MouseEvent) => setSidebarWidth(startW + ev.clientX - startX);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const lec = db.lectures.find((l) => l.id === sel);
  const questions = (lec?.questions ?? []) as Question[];

  const ask = async () => {
    if (!qa || !lec) return;
    setAsking(true);
    try {
      const ans = await generate(`Context: ${lec.notes}\nQuestion: ${qa}\nAnswer concisely grounded in context.`);
      setQaAns(ans);
    } finally {
      setAsking(false);
    }
  };

  const genMore = async () => {
    if (!lec) return;
    setGenLoading(true);
    try {
      const raw = await generate(
        `From these notes, write exactly one new multiple-choice question not already covered.\nNotes: ${lec.notes}\nRespond with ONLY JSON: {"question": string, "options": [string,string,string,string], "answer": string}`
      );
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON in response");
      const q = JSON.parse(match[0]) as Question;
      const updated = { ...lec, questions: [...questions, q] };
      upsertLecture(updated);
      refresh();
      push("Added a new practice question", "success");
    } catch {
      push("Couldn't generate a question — try again", "error");
    } finally {
      setGenLoading(false);
    }
  };

  return (
    <div className="flex -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
      {/* Left Panel: Course File-Tree — width synced with Agent */}
      <aside style={{ width: sidebarWidth }} className="shrink-0 bg-surface-container-high/60 border-r border-border p-5 flex flex-col justify-between overflow-hidden">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">auto_stories</span>
              <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">My Courses</h2>
            </div>
            <Link
              href="/record"
              aria-label="Record Lecture"
              title="Record Lecture"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:bg-primary-container hover:text-surface-container-high hover:border-primary-container transition-colors shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
            </Link>
          </div>

          <div className="flex flex-col gap-3 font-body-sm text-body-sm select-none">
            {db.courses.map((c) => {
              const lectures = getLectures(c.id);
              const isOpen = openCourse === c.id;
              return (
                <div key={c.id} className="flex flex-col rounded-[2px] bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
                  <button
                    onClick={() => setOpenCourse(isOpen ? "" : c.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-surface-variant/50 text-secondary hover:text-primary transition-colors"
                    type="button"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                       <span className={`material-symbols-outlined text-[16px] text-primary transition-transform duration-200 ${isOpen ? "rotate-90" : "rotate-0"}`}>
                        chevron_right
                      </span>
                      <span className="font-label-lg text-label-lg font-semibold truncate text-secondary">{c.code}: {c.name}</span>
                    </div>
                    <span className="font-tabular-counter text-[11px] text-foreground-muted">{lectures.length} lec</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-border/50 bg-surface-container-lowest will-change-[height,opacity]"
                      >
                        <motion.div
                          initial={{ y: -6, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -6, opacity: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: 0.06 }}
                          className="flex flex-col pl-4 pr-2.5 py-2 space-y-1"
                        >
                          {lectures.length === 0 && (
                            <div className="text-xs text-foreground-muted p-2">
                              No lectures yet — <Link href="/record" className="text-primary underline">record one</Link>
                            </div>
                          )}
                          {lectures.map((l) => (
                            <button
                              key={l.id}
                              onClick={() => { setSel(l.id); setQaAns(""); }}
                              className={`group flex items-center justify-between p-2 rounded-[2px] transition-colors text-left ${
                                sel === l.id ? "bg-surface-container text-primary font-medium border-l-2 border-primary" : "hover:bg-surface-variant/60"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-2.5 h-2.5 rounded-[2px] flex-shrink-0 ${l.transcript ? "bg-primary" : "border border-border"}`} />
                                <span className="truncate text-secondary group-hover:text-primary font-body-sm text-body-sm">{l.title}</span>
                              </div>
                              <span className="material-symbols-outlined text-[15px] text-foreground-muted group-hover:text-primary">
                                {l.transcript ? "check_circle" : "radio_button_unchecked"}
                              </span>
                            </button>
                          ))}
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
      <div onMouseDown={startDrag} role="separator" aria-orientation="vertical" title="Drag to resize" className="w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-primary/15 active:bg-primary/20 transition-colors border-r border-border/50" />

      {/* Right Panel: Lecture Viewer & Study Workspace */}
      <section className="flex-1 min-w-0 p-6 flex flex-col gap-6 bg-background overflow-hidden">
        {!lec ? (
          <div className="text-foreground-muted font-body-md text-body-md">Select a lecture to get started.</div>
        ) : (
          <>
            <div className="flex flex-col gap-2 border-b border-border pb-5">
              <div className="flex items-center justify-between gap-4 pt-1 min-h-[36px]">
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={sel}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="font-headline-md text-headline-md text-secondary tracking-tight"
                  >
                    {lec.title}
                  </motion.h1>
                </AnimatePresence>
              </div>
              <div className="flex items-center pt-3">
                <div className="relative flex items-center gap-1 p-1 rounded-[2px] bg-surface-container border border-border shadow-sm">
                  {([
                    { id: "notes", label: "Notes", icon: "edit_note" },
                    { id: "questions", label: "Practice Questions", icon: "quiz", count: questions.length },
                    { id: "transcript", label: "Transcript", icon: "subtitles" },
                  ] as const).map((t) => {
                    const isActive = tab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        type="button"
                        className="relative flex items-center justify-center rounded-[2px] isolate"
                      >
                        {isActive && (
                          <motion.div
                            layoutId="study-tab-highlight"
                            className="absolute inset-0 rounded-[2px] bg-primary-container shadow-sm"
                            transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }}
                          />
                        )}
                        <motion.span
                          animate={{ color: isActive ? "#f5e6d3" : "#3f6377" }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          className={
                            isActive
                              ? "relative z-10 flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] font-label-lg text-label-lg font-medium whitespace-nowrap"
                              : "relative z-10 flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] font-label-lg text-label-lg whitespace-nowrap"
                          }
                        >
                          <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
                          <span>{t.label}</span>
                          {"count" in t && (
                            <motion.span
                              animate={{
                                backgroundColor: isActive ? "rgba(255,255,255,0.18)" : "#efe0cd",
                                color: isActive ? "#f5e6d3" : "#71838E",
                              }}
                              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                              className="text-[10px] font-tabular-counter px-1.5 py-0.5 rounded-[2px] inline-flex items-center justify-center min-w-[18px] overflow-hidden"
                            >
                              <AnimatePresence mode="popLayout" initial={false}>
                                <motion.span
                                  key={t.count}
                                  initial={{ y: 6, opacity: 0, scale: 0.9 }}
                                  animate={{ y: 0, opacity: 1, scale: 1 }}
                                  exit={{ y: -6, opacity: 0, scale: 0.9 }}
                                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                  className="inline-block"
                                >
                                  {t.count}
                                </motion.span>
                              </AnimatePresence>
                            </motion.span>
                          )}
                        </motion.span>
                        {!isActive && <span className="absolute inset-0 rounded-[2px] hover:bg-surface-container-lowest transition-colors duration-200 -z-0" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {tab === "transcript" && (
                <motion.pre
                  key={`${sel}-transcript`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="whitespace-pre-wrap bg-surface-container-lowest border border-border rounded-[2px] p-4 font-body-sm text-body-sm"
                >
                  {lec.transcript || "No transcript recorded yet."}
                </motion.pre>
              )}

              {tab === "notes" && (
                <motion.div
                  key={`${sel}-notes`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-surface-container-lowest border border-border rounded-[2px] p-4 font-body-md text-body-md whitespace-pre-wrap"
                >
                  {lec.notes || "No notes generated yet."}
                </motion.div>
              )}

              {tab === "questions" && (
                <motion.div
                  key={`${sel}-questions`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-6 max-w-4xl"
                >
                {questions.length === 0 && (
                  <div className="text-foreground-muted font-body-sm text-body-sm">No practice questions yet — generate the first one below.</div>
                )}
                {questions.map((q, i) => (
                  <article key={i} className="bg-surface-container-lowest border border-border rounded-[2px] p-5 shadow-sm flex flex-col gap-5">
                    <div className="flex items-start justify-between gap-4">
                      <span className="font-tabular-counter text-tabular-counter font-semibold text-primary bg-primary-fixed px-2 py-0.5 rounded-[2px]">
                        Question {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="text-on-surface font-headline-sm text-[18px] leading-relaxed">{q.question}</div>
                    {q.options && (
                      <div className="flex flex-col gap-2.5 pt-1">
                        {q.options.map((opt, oi) => (
                          <label key={oi} className="group flex items-start gap-3 p-3 rounded-[2px] border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
                            <input className="mt-1 accent-primary h-4 w-4" name={`q${i}`} type="radio" value={opt} />
                            <div className="flex gap-2 text-secondary group-hover:text-on-surface">
                              <span className="font-tabular-counter font-semibold text-primary">{String.fromCharCode(65 + oi)}.</span>
                              <span className="font-body-md text-body-md">{opt}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-border/60">
                      <span className="font-tabular-counter text-tabular-counter text-foreground-muted">Answer: {q.answer}</span>
                    </div>
                  </article>
                ))}
                <button
                  onClick={genMore}
                  disabled={genLoading}
                  className="w-full py-3.5 px-6 rounded-[2px] bg-surface-container-lowest border border-dashed border-border hover:border-primary hover:bg-surface-container-low text-secondary hover:text-primary flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-60"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[20px] text-primary">auto_awesome</span>
                  <span className="font-label-lg text-label-lg font-semibold tracking-wide">
                    {genLoading ? "Generating…" : "Generate More Practice Questions"}
                  </span>
                </button>

                <div className="border border-border rounded-[2px] p-4 bg-surface-container-low flex flex-col gap-2">
                  <div className="font-label-md text-label-md text-secondary">Ask about this lecture</div>
                  <div className="flex gap-2">
                    <input
                      value={qa}
                      onChange={(e) => setQa(e.target.value)}
                      placeholder="e.g. How does Raft commit?"
                      className="flex-1 border border-border rounded-[2px] px-3 py-2 bg-surface-container-lowest font-body-sm text-body-sm"
                    />
                    <button onClick={ask} disabled={asking} className="px-4 py-2 bg-primary-container text-surface-container-high rounded-[2px] font-label-md text-label-md disabled:opacity-60" type="button">
                      {asking ? "…" : "Ask"}
                    </button>
                  </div>
                  {qaAns && <div className="bg-surface-container-lowest p-3 rounded-[2px] font-body-sm text-body-sm whitespace-pre-wrap">{qaAns}</div>}
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </section>
    </div>
  );
}
