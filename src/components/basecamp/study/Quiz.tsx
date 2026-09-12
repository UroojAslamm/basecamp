"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { update, type Question } from "@/lib/db";
import { EASE, Icon } from "../ui";

function record(lectureId: string, correct: boolean) {
  update((d) => {
    const s = d.quizStats[lectureId] ?? { attempts: 0, correct: 0, lastAt: 0 };
    d.quizStats[lectureId] = { attempts: s.attempts + 1, correct: s.correct + (correct ? 1 : 0), lastAt: Date.now() };
  });
}

function ScoreRing({ score, total }: { score: number; total: number }) {
  const pct = total ? score / total : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 84 84" className="w-24 h-24 -rotate-90">
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-surface-container-high)" strokeWidth="7" />
      <motion.circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-primary-container)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 1.1, ease: EASE, delay: 0.15 }} />
    </svg>
  );
}

/** One-question-at-a-time quiz with instant feedback, explanations and a score screen. */
export function Quiz({ lectureId, questions, compact = false, onMore, moreLoading }: { lectureId: string; questions: Question[]; compact?: boolean; onMore?: () => void; moreLoading?: boolean }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [missed, setMissed] = useState<Question[]>([]);
  const q = questions[i];
  const letters = useMemo(() => ["A", "B", "C", "D", "E"], []);

  if (!questions.length) return null;

  const choose = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const ok = idx === q.answerIndex;
    if (ok) setScore((s) => s + 1);
    else setMissed((m) => [...m, q]);
    record(lectureId, ok);
  };
  const next = () => {
    if (i + 1 >= questions.length) setDone(true);
    else {
      setI(i + 1);
      setPicked(null);
    }
  };
  const restart = () => {
    setI(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    setMissed([]);
  };

  return (
    <div className={`relative bg-surface-container-lowest border border-border rounded-[2px] overflow-hidden ${compact ? "" : "shadow-sm"}`}>
      <div className="h-[3px] bg-surface-container">
        <motion.div className="h-full bg-primary-container" animate={{ width: `${((done ? questions.length : i + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }} transition={{ duration: 0.5, ease: EASE }} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className={`flex flex-col sm:flex-row items-center gap-5 ${compact ? "p-4" : "p-6"}`}>
            <div className="relative shrink-0">
              <ScoreRing score={score} total={questions.length} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-headline-sm text-[22px] text-secondary tabular-nums leading-none">{score}/{questions.length}</span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted mt-1">score</span>
              </div>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="font-headline-sm text-[19px] text-secondary">{score === questions.length ? "Flawless. 🎯" : score / questions.length >= 0.7 ? "Strong work." : score / questions.length >= 0.4 ? "Getting there." : "Worth another pass."}</p>
              <p className="text-[13px] text-foreground-muted mt-1">{missed.length ? `Review: ${missed.map((m) => m.question.slice(0, 40) + (m.question.length > 40 ? "…" : "")).slice(0, 2).join(" · ")}` : "Every answer correct."}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                <button type="button" onClick={() => restart()} className="h-8 px-3 rounded-[2px] border border-border text-[12px] text-secondary hover:border-outline hover:text-primary flex items-center gap-1.5">
                  <Icon name="replay" className="text-[16px]" /> Retry
                </button>
                {onMore && (
                  <button type="button" disabled={moreLoading} onClick={onMore} className="h-8 px-3 rounded-[2px] bg-primary-container text-surface-container-high text-[12px] font-semibold hover:bg-primary flex items-center gap-1.5 disabled:opacity-60">
                    <Icon name="auto_awesome" className="text-[16px]" /> {moreLoading ? "Writing…" : "New questions"}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div key={q.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: EASE }} className={compact ? "p-4" : "p-5 sm:p-6"}>
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-[11px] font-semibold tabular-nums text-primary bg-primary-fixed px-2 py-0.5 rounded-[2px]">
                Question {String(i + 1).padStart(2, "0")} / {String(questions.length).padStart(2, "0")}
              </span>
              <span className="text-[11px] tabular-nums text-foreground-muted">{score} correct</span>
            </div>
            <p className={`text-on-surface font-headline-sm ${compact ? "text-[16px] leading-6" : "text-[19px] leading-7"}`}>{q.question}</p>
            <div className="flex flex-col gap-2 mt-4">
              {q.options.map((opt, oi) => {
                const isAns = oi === q.answerIndex;
                const isPicked = oi === picked;
                const state = picked === null ? "idle" : isAns ? "correct" : isPicked ? "wrong" : "dim";
                return (
                  <motion.button
                    key={oi}
                    type="button"
                    onClick={() => choose(oi)}
                    disabled={picked !== null}
                    animate={state === "wrong" ? { x: [0, -6, 6, -4, 4, 0] } : state === "correct" && isPicked ? { scale: [1, 1.015, 1] } : {}}
                    transition={{ duration: 0.4 }}
                    className={`group flex items-start gap-3 text-left px-3.5 py-2.5 rounded-[2px] border transition-colors duration-300 ${
                      state === "idle" ? "border-border/80 hover:border-primary-container hover:bg-surface-container-low/60" : state === "correct" ? "border-secondary bg-secondary-container/50" : state === "wrong" ? "border-tertiary bg-tertiary-fixed/60" : "border-border/50 opacity-55"
                    }`}
                  >
                    <span className={`w-6 h-6 shrink-0 rounded-[2px] flex items-center justify-center text-[12px] font-semibold tabular-nums transition-colors ${state === "correct" ? "bg-secondary text-on-secondary" : state === "wrong" ? "bg-tertiary text-on-tertiary" : "bg-surface-container text-primary group-hover:bg-primary-fixed"}`}>
                      {state === "correct" ? <Icon name="check" className="text-[15px]" /> : state === "wrong" ? <Icon name="close" className="text-[15px]" /> : letters[oi]}
                    </span>
                    <span className={`text-secondary ${compact ? "text-[13.5px]" : "text-[14.5px]"} leading-6`}>{opt}</span>
                  </motion.button>
                );
              })}
            </div>
            <AnimatePresence>
              {picked !== null && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                  <div className="mt-3 pt-3 border-t border-border/70 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      <span className={`font-semibold ${picked === q.answerIndex ? "text-secondary" : "text-tertiary"}`}>{picked === q.answerIndex ? "Correct. " : `Answer: ${letters[q.answerIndex]}. `}</span>
                      {q.explanation}
                    </p>
                    <button type="button" onClick={next} data-autofocus className="shrink-0 h-8 px-3.5 rounded-[2px] bg-primary-container text-surface-container-high text-[12px] font-semibold hover:bg-primary flex items-center gap-1.5 self-end">
                      {i + 1 >= questions.length ? "See score" : "Next"} <Icon name="arrow_forward" className="text-[16px]" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
