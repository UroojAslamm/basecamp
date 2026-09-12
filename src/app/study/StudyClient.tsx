"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { update, type DB, type Lecture } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { daysBetween, fmtDate, fmtTime, greeting, isoDate, relativeDay } from "@/lib/date";
import { generate, llmAvailable } from "@/lib/gemini";
import { createStudyPlanFor, generateQuestionsFor, stripMd } from "@/lib/tools";
import { sentences, STOP } from "@/lib/nlp";
import { bestTerm } from "@/lib/agents";
import { deleteAudio } from "@/lib/audioStore";
import { Markdown } from "@/components/basecamp/Markdown";
import { SplitLayout, PanelToggle } from "@/components/basecamp/SplitLayout";
import { CourseTree } from "@/components/basecamp/study/CourseTree";
import { RecordingPlayer, Waveform } from "@/components/basecamp/study/RecordingPlayer";
import { Flashcards } from "@/components/basecamp/study/Flashcards";
import { Quiz } from "@/components/basecamp/study/Quiz";
import { Button, EASE, EmptyState, Icon, Modal, Segmented, SOFT, stagger } from "@/components/basecamp/ui";
import { useToast } from "@/components/basecamp/Toast";
import { useRecorder } from "@/components/basecamp/recorder/RecorderProvider";

type Tab = "notes" | "questions" | "cards" | "transcript";
const SOURCE_LABEL: Record<string, { label: string; icon: string }> = {
  assemblyai: { label: "AssemblyAI transcript", icon: "graphic_eq" },
  live: { label: "Live captions", icon: "closed_caption" },
  demo: { label: "Demo transcript", icon: "science" },
  manual: { label: "Provided transcript", icon: "description" },
};

/** Stable per question-set shuffle (seeded by the ids, so it is pure across renders). */
function seededShuffle<T>(items: T[], key: string): T[] {
  let seed = [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 17);
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  return items.map((q) => ({ q, r: rnd() })).sort((a, b) => a.r - b.r).map((x) => x.q);
}

async function answerFromLecture(lec: Lecture, q: string): Promise<string> {
  if (llmAvailable()) {
    try {
      return await generate(`You are a patient study tutor. Answer the student's question using ONLY these lecture notes and transcript. If they don't cover it, say so briefly and suggest what to review. Use markdown, ≤120 words.\n\nLecture: ${lec.title}\nNotes:\n${lec.notes}\n\nTranscript:\n${lec.transcript.slice(0, 6000)}\n\nQuestion: ${q}`, { temperature: 0.3 });
    } catch {
      /* fall through */
    }
  }
  const qw = q.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !STOP.has(w));
  const def = bestTerm(lec.keyTerms ?? [], qw);
  const pool = [...stripMd(lec.notes).split("\n"), ...sentences(lec.transcript)].map((s) => s.trim()).filter((s) => s.length > 30 && !/^(summary|key points|key terms|mentioned deadlines|why it matters)$/i.test(s));
  const top = pool.map((s) => ({ s, n: qw.filter((w) => s.toLowerCase().includes(w)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.s);
  if (!top.length && !def) return "This lecture doesn't seem to cover that. Try rephrasing with a term from the notes.";
  return `${def ? `**${def.term}** — ${def.definition}\n\n` : ""}${[...new Set(top)].map((s) => `- ${s}`).join("\n")}`;
}

function Overview({ db, onOpen }: { db: DB; onOpen: (id: string, tab?: Tab) => void }) {
  const rec = useRecorder();
  const push = useToast();
  const today = isoDate();
  const week = Math.floor(daysBetween(db.settings.termStart, today) / 7) + 1;
  const upcoming = db.calendarEvents.filter((e) => (e.type === "exam" || e.type === "deadline") && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const latest = [...db.lectures].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))[0];
  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="flex flex-col gap-6 max-w-5xl">
      <motion.div variants={stagger.item} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Week {String(week).padStart(2, "0")} of term</span>
          <h1 className="font-headline-lg text-[30px] sm:text-headline-lg text-secondary tracking-tight">{greeting()}, {db.user.name.split(" ")[0]}</h1>
          <p className="text-[14px] text-foreground-muted mt-1">Your study desk — notes, recordings and practice, filed by course, week and chapter.</p>
        </div>
        {latest && (
          <Button variant="primary" icon="play_arrow" onClick={() => onOpen(latest.id)}>
            Continue: {latest.title}
          </Button>
        )}
      </motion.div>

      {upcoming.length > 0 && (
        <motion.section variants={stagger.item} className="flex flex-col gap-3">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Coming up</span>
          <div className="grid gap-3 sm:grid-cols-3">
            {upcoming.map((e) => {
              const c = db.courses.find((x) => x.id === e.courseId);
              const plan = db.studyPlans.find((p) => p.examEventId === e.id);
              const n = daysBetween(today, e.date);
              return (
                <motion.div key={e.id} whileHover={{ y: -3 }} transition={SOFT} className="relative rounded-[2px] border border-border bg-surface-container-lowest p-4 shadow-sm overflow-hidden">
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: c?.color }} />
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10.5px] uppercase tracking-[0.18em] text-foreground-muted">{e.type} · {c?.code}</span>
                    <span className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-[2px] ${n <= 3 ? "bg-tertiary-fixed text-tertiary" : "bg-surface-container text-secondary"}`}>{n === 0 ? "Today" : `${n}d`}</span>
                  </div>
                  <p className="font-headline-sm text-[18px] text-secondary mt-1.5 leading-6">{e.title.replace(/^\w+\d+\s/, "")}</p>
                  <p className="text-[12px] text-foreground-muted mt-0.5">{fmtDate(e.date, { weekday: "short", month: "short", day: "numeric" })}{e.start ? ` · ${fmtTime(e.start)}` : ""}</p>
                  {e.type === "exam" && (
                    <div className="mt-3">
                      {plan ? (
                        <span className="inline-flex items-center gap-1 text-[12px] text-primary-container font-medium"><Icon name="check_circle" className="text-[15px]" filled /> {plan.sessions.length}-session plan on calendar</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const p = createStudyPlanFor(e.id);
                            push(p ? `${p.sessions.length} study sessions scheduled` : "Too close to plan", p ? "success" : "error");
                          }}
                          className="h-7 px-2.5 rounded-[2px] bg-primary-container text-surface-container-high text-[12px] font-semibold hover:bg-primary"
                        >
                          Build study plan
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.section>
      )}

      <motion.section variants={stagger.item} className="flex flex-col gap-3">
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Courses</span>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {db.courses.map((c) => {
            const lecs = db.lectures.filter((l) => l.courseId === c.id).sort((a, b) => b.date.localeCompare(a.date));
            const stats = lecs.map((l) => db.quizStats[l.id]).filter(Boolean);
            const att = stats.reduce((n, s) => n + s.attempts, 0);
            const acc = att ? stats.reduce((n, s) => n + s.correct, 0) / att : 0;
            const practised = lecs.filter((l) => db.quizStats[l.id]).length;
            return (
              <motion.button key={c.id} type="button" whileHover={{ y: -3 }} transition={SOFT} onClick={() => lecs[0] && onOpen(lecs[0].id)} className="group text-left rounded-[2px] border border-border bg-surface-container-lowest p-4 shadow-sm hover:shadow-md hover:border-outline-variant transition-shadow">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-[1px]" style={{ background: c.color }} />
                  <span className="text-[11px] uppercase tracking-[0.18em] text-foreground-muted">{c.code}</span>
                  <Icon name="arrow_outward" className="ml-auto text-[16px] text-foreground-muted group-hover:text-primary transition-colors" />
                </div>
                <p className="font-headline-sm text-[19px] text-secondary mt-1">{c.name}</p>
                <p className="text-[12px] text-foreground-muted mt-0.5">{lecs.length} lectures · {c.weeks.length} weeks · {lecs.reduce((n, l) => n + l.questions.length, 0)} questions</p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-[1px] bg-surface-container overflow-hidden">
                    <motion.div className="h-full" style={{ background: c.color }} initial={{ width: 0 }} animate={{ width: `${lecs.length ? (practised / lecs.length) * 100 : 0}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 }} />
                  </div>
                  <span className="text-[11px] tabular-nums text-foreground-muted">{practised}/{lecs.length} practised{att ? ` · ${Math.round(acc * 100)}%` : ""}</span>
                </div>
                {lecs[0] && <p className="text-[12px] text-secondary mt-2.5 truncate"><span className="text-foreground-muted">Latest:</span> {lecs[0].title}</p>}
              </motion.button>
            );
          })}
          <motion.button type="button" whileHover={{ y: -3 }} transition={SOFT} onClick={() => rec.openSetup()} className="rounded-[2px] border border-dashed border-border hover:border-primary-container bg-surface-container-low/40 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[150px] group">
            <span className="w-10 h-10 rounded-full bg-primary-container text-surface-container-high flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <Icon name="mic" className="text-[20px]" />
            </span>
            <span className="text-[13px] text-secondary font-medium">Record a lecture</span>
            <span className="text-[11.5px] text-foreground-muted">Notes, deadlines and questions — filed automatically</span>
          </motion.button>
        </div>
      </motion.section>

      {db.recordings.length > 0 && (
        <motion.section variants={stagger.item} className="flex flex-col gap-3">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Recent recordings</span>
          <div className="grid gap-3 sm:grid-cols-2">
            {db.recordings.slice(0, 4).map((r) => (
              <button key={r.id} type="button" disabled={!r.lectureId} onClick={() => r.lectureId && onOpen(r.lectureId)} className="text-left rounded-[2px] border border-border bg-surface-container-lowest p-3 hover:border-outline-variant transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-secondary truncate">{r.title}</p>
                  <span className="text-[11px] text-foreground-muted">{db.courses.find((c) => c.id === r.courseId)?.code}</span>
                </div>
                <Waveform peaks={r.peaks} bars={48} className="h-7 mt-2" dim={!r.hasAudio} />
              </button>
            ))}
          </div>
        </motion.section>
      )}
    </motion.div>
  );
}

function LectureView({ lec, db, tab, setTab, onBack }: { lec: Lecture; db: DB; tab: Tab; setTab: (t: Tab) => void; onBack: () => void }) {
  const push = useToast();
  const course = db.courses.find((c) => c.id === lec.courseId);
  const week = course?.weeks.find((w) => w.id === lec.weekId);
  const chapter = week?.chapters.find((ch) => ch.id === lec.chapterId);
  const recording = lec.recordingId ? db.recordings.find((r) => r.id === lec.recordingId) : undefined;
  const related = db.calendarEvents.filter((e) => e.sourceLectureId === lec.id).sort((a, b) => a.date.localeCompare(b.date));
  const stat = db.quizStats[lec.id];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(lec.notes);
  const [genLoading, setGenLoading] = useState(false);
  const [ask, setAsk] = useState("");
  const [answer, setAnswer] = useState<{ q: string; a: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tq, setTq] = useState("");
  const quizKey = useMemo(() => lec.questions.map((q) => q.id).join(), [lec.questions]);
  const quizQs = useMemo(() => seededShuffle(lec.questions, quizKey), [quizKey, lec.questions]);

  const genMore = async () => {
    setGenLoading(true);
    try {
      const more = await generateQuestionsFor(lec, 3);
      if (!more.length) throw new Error("none");
      update((d) => void d.lectures.find((l) => l.id === lec.id)?.questions.push(...more));
      push(`Added ${more.length} new practice question${more.length === 1 ? "" : "s"}`);
    } catch {
      push("Couldn't write new questions from these notes", "error");
    } finally {
      setGenLoading(false);
    }
  };

  const doAsk = async () => {
    if (!ask.trim()) return;
    setAsking(true);
    const q = ask.trim();
    setAsk("");
    setAnswer({ q, a: "" });
    setAnswer({ q, a: await answerFromLecture(lec, q) });
    setAsking(false);
  };

  const src = SOURCE_LABEL[lec.transcriptSource ?? "manual"] ?? SOURCE_LABEL.manual;
  const transcriptParas = useMemo(() => {
    const ss = sentences(lec.transcript);
    const out: string[] = [];
    for (let i = 0; i < ss.length; i += 4) out.push(ss.slice(i, i + 4).join(" "));
    return out.length ? out : [lec.transcript];
  }, [lec.transcript]);

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <div className="flex flex-col gap-2 border-b border-border pb-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[11.5px] text-foreground-muted flex-wrap">
          <button type="button" onClick={onBack} className="hover:text-primary transition-colors">Study desk</button>
          <Icon name="chevron_right" className="text-[14px]" />
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-3 rounded-[1px]" style={{ background: course?.color }} />{course?.code}</span>
          {week && (<><Icon name="chevron_right" className="text-[14px]" /><span>{week.title.split(":")[0]}</span></>)}
          {chapter && (<><Icon name="chevron_right" className="text-[14px]" /><span className="truncate max-w-[220px]">{chapter.title}</span></>)}
        </nav>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <AnimatePresence mode="wait">
            <motion.h1 key={lec.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }} className="font-headline-md text-[26px] sm:text-headline-md text-secondary tracking-tight">
              {lec.title}
            </motion.h1>
          </AnimatePresence>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" icon="quiz" onClick={() => setTab("questions")}>Quiz me</Button>
            <Button size="sm" icon="style" onClick={() => setTab("cards")}>Flashcards</Button>
            <button type="button" aria-label="Delete lecture" title="Delete lecture" onClick={() => setConfirmDelete(true)} className="w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-tertiary hover:bg-surface-container transition-colors">
              <Icon name="delete" className="text-[18px]" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className="inline-flex items-center gap-1 h-6 px-2 rounded-[2px] bg-surface-container text-secondary"><Icon name="event" className="text-[13px]" />{fmtDate(lec.date, { weekday: "short", month: "short", day: "numeric" })}</span>
          <span className="inline-flex items-center gap-1 h-6 px-2 rounded-[2px] bg-surface-container text-secondary"><Icon name={src.icon} className="text-[13px]" />{src.label}</span>
          {lec.source !== "seed" && <span className="inline-flex items-center gap-1 h-6 px-2 rounded-[2px] bg-primary-fixed text-on-primary-fixed-variant"><Icon name="smart_toy" className="text-[13px]" />Notes by lecture agent</span>}
          {stat && <span className="inline-flex items-center gap-1 h-6 px-2 rounded-[2px] bg-secondary-container/70 text-on-secondary-container tabular-nums"><Icon name="target" className="text-[13px]" />{Math.round((stat.correct / stat.attempts) * 100)}% over {stat.attempts} answers</span>}
        </div>
        {recording && (
          <div className="pt-2">
            <RecordingPlayer key={recording.id} rec={recording} />
          </div>
        )}
        <div className="pt-2 overflow-x-auto -mx-1 px-1">
          <Segmented
            layoutId="study-tab-highlight"
            value={tab}
            onChange={setTab}
            options={[
              { id: "notes", label: "Notes", icon: "edit_note" },
              { id: "questions", label: "Practice", icon: "quiz", count: lec.questions.length },
              { id: "cards", label: "Flashcards", icon: "style", count: lec.keyTerms?.length ?? 0 },
              { id: "transcript", label: "Transcript", icon: "subtitles" },
            ]}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={`${lec.id}-${tab}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }}>
          {tab === "notes" && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <article className="relative bg-surface-container-lowest border border-border rounded-[2px] shadow-sm">
                <div className="flex items-center justify-between px-5 sm:px-7 pt-4 pb-3 border-b border-border/60">
                  <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Study notes</span>
                  {editing ? (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => (setEditing(false), setDraft(lec.notes))}>Cancel</Button>
                      <Button size="sm" variant="primary" icon="check" onClick={() => {
                        update((d) => void Object.assign(d.lectures.find((l) => l.id === lec.id)!, { notes: draft }));
                        setEditing(false);
                        push("Notes saved");
                      }}>Save</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" icon="edit" onClick={() => setEditing(true)}>Edit</Button>
                  )}
                </div>
                <div className="px-5 sm:px-7 py-5 sm:py-6">
                  {editing ? (
                    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={18} className="w-full font-mono text-[13px] leading-relaxed bg-surface-container-low/50 border border-border rounded-[2px] p-3 focus:outline-none focus:border-primary-container resize-y" aria-label="Edit notes (markdown)" />
                  ) : lec.notes ? (
                    <Markdown>{lec.notes}</Markdown>
                  ) : (
                    <p className="text-foreground-muted">No notes generated yet.</p>
                  )}
                </div>
              </article>

              <aside className="flex flex-col gap-4">
                {lec.keyTerms && lec.keyTerms.length > 0 && (
                  <div className="rounded-[2px] border border-border bg-surface-container-lowest">
                    <div className="px-4 py-2.5 border-b border-border/70 flex items-center justify-between">
                      <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Key terms</span>
                      <button type="button" onClick={() => setTab("cards")} className="text-[11.5px] text-primary-container hover:underline">Drill →</button>
                    </div>
                    <ul className="divide-y divide-border/60">
                      {lec.keyTerms.map((k) => (
                        <li key={k.term} className="px-4 py-2.5">
                          <p className="text-[13px] font-semibold text-secondary">{k.term}</p>
                          <p className="text-[12px] text-on-surface-variant leading-snug mt-0.5">{k.definition}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {related.length > 0 && (
                  <div className="rounded-[2px] border border-border bg-surface-container-lowest">
                    <div className="px-4 py-2.5 border-b border-border/70 flex items-center gap-1.5">
                      <Icon name="smart_toy" className="text-[14px] text-primary-container" />
                      <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Added to calendar</span>
                    </div>
                    <ul className="divide-y divide-border/60">
                      {related.map((e) => (
                        <li key={e.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <span className="text-[13px] text-secondary truncate">{e.title}</span>
                          <span className="text-[11px] text-foreground-muted whitespace-nowrap">{relativeDay(e.date)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="rounded-[2px] border border-border bg-surface-container-low p-4 flex flex-col gap-2.5">
                  <span className="flex items-center gap-1.5 font-label-kicker text-label-kicker uppercase text-foreground-muted"><Icon name="forum" className="text-[14px]" />Ask about this lecture</span>
                  <form onSubmit={(e) => (e.preventDefault(), doAsk())} className="flex gap-2">
                    <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={lec.keyTerms?.[0] ? `e.g. What is ${lec.keyTerms[0].term.toLowerCase()}?` : "Ask a question"} className="flex-1 min-w-0 border border-border rounded-[2px] px-3 py-2 bg-surface-container-lowest text-[13px] focus:outline-none focus:border-primary-container" />
                    <Button type="submit" variant="primary" size="sm" disabled={asking || !ask.trim()} icon={asking ? "progress_activity" : "send"} className={asking ? "[&_.material-symbols-outlined]:animate-spin" : ""} />
                  </form>
                  <AnimatePresence>
                    {answer && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                        <div className="bg-surface-container-lowest rounded-[2px] border border-border/70 p-3">
                          <p className="text-[11.5px] text-foreground-muted mb-1.5">“{answer.q}”</p>
                          {answer.a ? <Markdown compact>{answer.a}</Markdown> : <div className="flex flex-col gap-1.5"><div className="bc-skeleton h-3 w-full" /><div className="bc-skeleton h-3 w-4/5" /></div>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </aside>
            </div>
          )}

          {tab === "questions" && (
            <div className="flex flex-col gap-4 max-w-3xl">
              {lec.questions.length ? (
                <Quiz key={quizKey} lectureId={lec.id} questions={quizQs} onMore={genMore} moreLoading={genLoading} />
              ) : (
                <EmptyState icon="quiz" title="No practice questions yet" body="Generate a set from these notes — they're saved to this lecture." />
              )}
              <button onClick={genMore} disabled={genLoading} className="w-full py-3.5 px-6 rounded-[2px] bg-surface-container-lowest border border-dashed border-border hover:border-primary hover:bg-surface-container-low text-secondary hover:text-primary flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-60" type="button">
                <Icon name="auto_awesome" className={`text-[20px] text-primary ${genLoading ? "animate-spin" : ""}`} />
                <span className="font-label-lg text-label-lg font-semibold tracking-wide">{genLoading ? "Writing questions…" : "Generate More Practice Questions"}</span>
              </button>
            </div>
          )}

          {tab === "cards" && <Flashcards key={lec.id} terms={lec.keyTerms ?? []} accent={course?.color} />}

          {tab === "transcript" && (
            <div className="bg-surface-container-lowest border border-border rounded-[2px] shadow-sm max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border/70">
                <span className="flex items-center gap-1.5 text-[12px] text-foreground-muted"><Icon name={src.icon} className="text-[15px]" />{src.label} · {lec.transcript.split(/\s+/).length} words</span>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Icon name="search" className="absolute left-2 top-1/2 -translate-y-1/2 text-[15px] text-foreground-muted" />
                    <input value={tq} onChange={(e) => setTq(e.target.value)} placeholder="Find in transcript" className="h-8 pl-7 pr-2 w-44 border border-border rounded-[2px] text-[12px] bg-surface-container-lowest focus:outline-none focus:border-primary-container" />
                  </div>
                  <Button size="sm" variant="ghost" icon="content_copy" onClick={() => (navigator.clipboard.writeText(lec.transcript), push("Transcript copied"))}>Copy</Button>
                </div>
              </div>
              <div className="px-5 sm:px-7 py-5 flex flex-col gap-4 text-[15px] leading-[1.8] text-on-surface">
                {transcriptParas.map((p, i) => (
                  <p key={i}>
                    {tq.trim().length > 1
                      ? p.split(new RegExp(`(${tq.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig")).map((part, k) => (part.toLowerCase() === tq.trim().toLowerCase() ? <mark key={k} className="bg-primary-fixed text-on-primary-fixed rounded-[2px] px-0.5">{part}</mark> : part))
                      : p}
                  </p>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        size="sm"
        title={`Delete “${lec.title}”?`}
        icon="delete"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                const recId = lec.recordingId;
                update((d) => {
                  d.lectures = d.lectures.filter((l) => l.id !== lec.id);
                  d.recordings = d.recordings.filter((r) => r.id !== recId);
                });
                if (recId) void deleteAudio(recId);
                setConfirmDelete(false);
                onBack();
                push("Lecture deleted");
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-on-surface-variant">Its notes, questions and recording will be removed. Calendar events it created stay.</p>
      </Modal>
    </div>
  );
}

export default function StudyClient({ initialLecture, initialTab }: { initialLecture?: string; initialTab?: string }) {
  const { db } = useDB();
  const [sel, setSel] = useState<string>(initialLecture && db.lectures.some((l) => l.id === initialLecture) ? initialLecture : "");
  const [tab, setTabState] = useState<Tab>(() => {
    if (initialTab === "questions" || initialTab === "cards" || initialTab === "transcript" || initialTab === "notes") return initialTab;
    const saved = typeof window !== "undefined" ? (localStorage.getItem("basecamp:studyTab") as Tab | null) : null;
    return saved && ["notes", "questions", "cards", "transcript"].includes(saved) ? saved : "notes";
  });
  const [drawer, setDrawer] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  const lec = db.lectures.find((l) => l.id === sel);

  // Follow ?lecture=&tab= when navigating here from a notification while already on /study.
  const [prevParams, setPrevParams] = useState(`${initialLecture}|${initialTab}`);
  if (`${initialLecture}|${initialTab}` !== prevParams) {
    setPrevParams(`${initialLecture}|${initialTab}`);
    if (initialLecture && db.lectures.some((l) => l.id === initialLecture)) setSel(initialLecture);
    if (initialTab && ["notes", "questions", "cards", "transcript"].includes(initialTab)) setTabState(initialTab as Tab);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    if (sel) url.searchParams.set("lecture", sel);
    else url.searchParams.delete("lecture");
    url.searchParams.delete("tab");
    window.history.replaceState(null, "", url.toString());
  }, [sel]);

  const setTab = (t: Tab) => {
    setTabState(t);
    localStorage.setItem("basecamp:studyTab", t);
  };
  const open = (id: string, t?: Tab) => {
    setSel(id);
    if (t) setTab(t);
    setDrawer(false);
    main.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <SplitLayout panel={<CourseTree db={db} sel={sel} onSelect={(id) => open(id)} activeCourse={lec?.courseId} />} drawerOpen={drawer} onDrawerClose={() => setDrawer(false)} label="Courses">
      <div ref={main} className="flex-1 min-h-0 overflow-y-auto bc-scroll p-4 sm:p-6">
        <div className="lg:hidden flex items-center gap-2 mb-4">
          <PanelToggle onClick={() => setDrawer(true)} icon="folder_open" label="Open courses" />
          <span className="text-[13px] text-foreground-muted">Courses &amp; recordings</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={lec ? "lecture" : "overview"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {lec ? <LectureView key={lec.id} lec={lec} db={db} tab={tab} setTab={setTab} onBack={() => setSel("")} /> : <Overview db={db} onOpen={open} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </SplitLayout>
  );
}
