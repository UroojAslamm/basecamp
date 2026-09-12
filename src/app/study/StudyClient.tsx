"use client";
import { useState } from "react";
import Link from "next/link";
import { useDB } from "@/lib/useDB";
import { getLectures, upsertLecture } from "@/lib/db";
import { generate } from "@/lib/gemini";
import { useToast } from "@/components/basecamp/Toast";

type Question = { question: string; options?: string[]; answer: string };

export default function StudyClient() {
  const { db, refresh } = useDB();
  const push = useToast();
  const [openCourse, setOpenCourse] = useState<string>(db.courses[0]?.id ?? "");
  const [sel, setSel] = useState<string>(db.lectures[0]?.id ?? "");
  const [tab, setTab] = useState<"transcript" | "notes" | "questions">("questions");
  const [qa, setQa] = useState("");
  const [qaAns, setQaAns] = useState("");
  const [asking, setAsking] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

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
    <div className="grid grid-cols-10 gap-0 -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
      {/* Left Panel: Course File-Tree */}
      <aside className="col-span-3 bg-surface-container-high/60 border-r border-border p-5 flex flex-col justify-between">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">auto_stories</span>
              <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">My Courses</h2>
            </div>
            <Link
              href="/record"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline hover:bg-surface-variant/50 transition-all font-label-md text-label-md shadow-sm"
            >
              <span className="material-symbols-outlined text-[15px]">add</span>
              <span>Record Lecture</span>
            </Link>
          </div>

          <div className="flex flex-col gap-3 font-body-sm text-body-sm select-none">
            {db.courses.map((c) => {
              const lectures = getLectures(c.id);
              const isOpen = openCourse === c.id;
              return (
                <div key={c.id} className="flex flex-col rounded-lg bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
                  <button
                    onClick={() => setOpenCourse(isOpen ? "" : c.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-surface-variant/50 text-secondary hover:text-primary transition-colors"
                    type="button"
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
                      {lectures.length === 0 && (
                        <div className="text-xs text-foreground-muted p-2">
                          No lectures yet — <Link href="/record" className="text-primary underline">record one</Link>
                        </div>
                      )}
                      {lectures.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => { setSel(l.id); setTab("questions"); setQaAns(""); }}
                          className={`group flex items-center justify-between p-2 rounded-lg transition-colors text-left ${
                            sel === l.id ? "bg-surface-container text-primary font-medium border-l-2 border-primary" : "hover:bg-surface-variant/60"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${l.transcript ? "bg-primary" : "border border-border"}`} />
                            <span className="truncate text-secondary group-hover:text-primary font-body-sm text-body-sm">{l.title}</span>
                          </div>
                          <span className="material-symbols-outlined text-[15px] text-foreground-muted group-hover:text-primary">
                            {l.transcript ? "check_circle" : "radio_button_unchecked"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Panel: Lecture Viewer & Study Workspace */}
      <section className="col-span-7 p-6 flex flex-col gap-6 bg-background">
        {!lec ? (
          <div className="text-foreground-muted font-body-md text-body-md">Select a lecture to get started.</div>
        ) : (
          <>
            <div className="flex flex-col gap-2 border-b border-border pb-5">
              <div className="flex items-center justify-between gap-4 pt-1">
                <h1 className="font-headline-md text-headline-md text-secondary tracking-tight">{lec.title}</h1>
              </div>
              <div className="flex items-center gap-3 pt-3">
                {([
                  { id: "transcript", label: "Transcript", icon: "subtitles" },
                  { id: "notes", label: "Notes", icon: "edit_note" },
                  { id: "questions", label: "Practice Questions", icon: "quiz", count: questions.length },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    type="button"
                    className={
                      tab === t.id
                        ? "px-3.5 py-1.5 rounded-lg bg-primary-container text-surface-container-high font-label-lg text-label-lg font-medium shadow-sm flex items-center gap-1.5"
                        : "px-3.5 py-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-variant/40 font-label-lg text-label-lg transition-colors flex items-center gap-1.5"
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
                    <span>{t.label}</span>
                    {"count" in t && (
                      <span className="text-[10px] font-tabular-counter bg-surface-container-high/20 px-1.5 py-0.5 rounded">{t.count}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {tab === "transcript" && (
              <pre className="whitespace-pre-wrap bg-surface-container-lowest border border-border rounded-lg p-4 font-body-sm text-body-sm">
                {lec.transcript || "No transcript recorded yet."}
              </pre>
            )}

            {tab === "notes" && (
              <div className="bg-surface-container-lowest border border-border rounded-lg p-4 font-body-md text-body-md whitespace-pre-wrap">
                {lec.notes || "No notes generated yet."}
              </div>
            )}

            {tab === "questions" && (
              <div className="flex flex-col gap-6 max-w-4xl">
                {questions.length === 0 && (
                  <div className="text-foreground-muted font-body-sm text-body-sm">No practice questions yet — generate the first one below.</div>
                )}
                {questions.map((q, i) => (
                  <article key={i} className="bg-surface-container-lowest border border-border rounded-lg p-5 shadow-sm flex flex-col gap-5">
                    <div className="flex items-start justify-between gap-4">
                      <span className="font-tabular-counter text-tabular-counter font-semibold text-primary bg-primary-fixed px-2 py-0.5 rounded">
                        Question {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="text-on-surface font-headline-sm text-[18px] leading-relaxed">{q.question}</div>
                    {q.options && (
                      <div className="flex flex-col gap-2.5 pt-1">
                        {q.options.map((opt, oi) => (
                          <label key={oi} className="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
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
                  className="w-full py-3.5 px-6 rounded-lg bg-surface-container-lowest border border-dashed border-border hover:border-primary hover:bg-surface-container-low text-secondary hover:text-primary flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-60"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[20px] text-primary">auto_awesome</span>
                  <span className="font-label-lg text-label-lg font-semibold tracking-wide">
                    {genLoading ? "Generating…" : "Generate More Practice Questions"}
                  </span>
                </button>

                <div className="border border-border rounded-lg p-4 bg-surface-container-low flex flex-col gap-2">
                  <div className="font-label-md text-label-md text-secondary">Ask about this lecture</div>
                  <div className="flex gap-2">
                    <input
                      value={qa}
                      onChange={(e) => setQa(e.target.value)}
                      placeholder="e.g. How does Raft commit?"
                      className="flex-1 border border-border rounded px-3 py-2 bg-surface-container-lowest font-body-sm text-body-sm"
                    />
                    <button onClick={ask} disabled={asking} className="px-4 py-2 bg-primary-container text-surface-container-high rounded font-label-md text-label-md disabled:opacity-60" type="button">
                      {asking ? "…" : "Ask"}
                    </button>
                  </div>
                  {qaAns && <div className="bg-surface-container-lowest p-3 rounded font-body-sm text-body-sm whitespace-pre-wrap">{qaAns}</div>}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
