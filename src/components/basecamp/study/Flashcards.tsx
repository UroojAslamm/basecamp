"use client";
// 3D flip cards (CSS perspective) for key terms. Click / Space flips, arrows navigate, swipe on touch.

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { KeyTerm } from "@/lib/db";
import { EASE, Icon } from "../ui";

export function Flashcards({ terms, accent = "#8B4513" }: { terms: KeyTerm[]; accent?: string }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dir, setDir] = useState(1);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const go = useCallback(
    (d: number) => {
      setDir(d);
      setFlipped(false);
      setI((x) => (x + d + terms.length) % terms.length);
    },
    [terms.length]
  );
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [go]);

  if (!terms.length) return <p className="text-[14px] text-foreground-muted">No key terms for this lecture yet.</p>;
  const t = terms[i];

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <div className="w-full max-w-xl" style={{ perspective: 1400 }}>
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: dir * 80, rotateZ: dir * 4 }}
            animate={{ opacity: 1, x: 0, rotateZ: 0 }}
            exit={{ opacity: 0, x: -dir * 80, rotateZ: -dir * 4 }}
            transition={{ duration: 0.4, ease: EASE }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => (info.offset.x < -80 ? go(1) : info.offset.x > 80 ? go(-1) : undefined)}
            className="relative"
          >
            <motion.button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 22 }}
              style={{ transformStyle: "preserve-3d" }}
              whileHover={{ y: -3 }}
              className="relative w-full h-[240px] sm:h-[270px] cursor-pointer text-left"
              aria-label={flipped ? `Definition of ${t.term}` : `Term: ${t.term}. Press to flip`}
            >
              <div
                className="absolute inset-0 rounded-[2px] border border-border bg-surface-container-lowest shadow-[0_18px_40px_-18px_rgba(46,82,102,0.35)] flex flex-col p-6 overflow-hidden"
                style={{ backfaceVisibility: "hidden" }}
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />
                <span className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full opacity-[0.06]" style={{ background: accent }} />
                <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Term {i + 1} of {terms.length}</span>
                <div className="flex-1 flex items-center justify-center text-center">
                  <p className="font-headline-md text-[30px] sm:text-[34px] leading-tight text-secondary">{t.term}</p>
                </div>
                <span className="text-[11.5px] text-foreground-muted flex items-center gap-1 justify-center">
                  <Icon name="touch_app" className="text-[15px]" /> Tap or press space to reveal
                </span>
              </div>
              <div
                className="absolute inset-0 rounded-[2px] border border-primary-container/30 bg-[linear-gradient(160deg,#fff2e2,#ffffff_60%)] shadow-[0_18px_40px_-18px_rgba(108,47,0,0.35)] flex flex-col p-6"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                <span className="font-label-kicker text-label-kicker uppercase text-primary-container">{t.term}</span>
                <div className="flex-1 flex items-center">
                  <p className="text-[17px] sm:text-[19px] leading-relaxed text-on-surface font-headline-sm">{t.definition}</p>
                </div>
              </div>
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label="Previous card" className="w-9 h-9 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline flex items-center justify-center">
          <Icon name="arrow_back" className="text-[18px]" />
        </button>
        <div className="flex items-center gap-1.5">
          {terms.map((_, k) => (
            <button key={k} type="button" aria-label={`Card ${k + 1}`} onClick={() => (setDir(k > i ? 1 : -1), setFlipped(false), setI(k))} className="p-1">
              <motion.span animate={{ width: k === i ? 18 : 6, backgroundColor: known.has(k) ? "#3F6377" : k === i ? accent : "#DAC2B6" }} className="block h-1.5 rounded-full" />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next card" className="w-9 h-9 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline flex items-center justify-center">
          <Icon name="arrow_forward" className="text-[18px]" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          setKnown((s) => new Set(s).add(i));
          go(1);
        }}
        className="text-[12.5px] text-secondary hover:text-primary flex items-center gap-1.5"
      >
        <Icon name={known.has(i) ? "check_circle" : "check"} className="text-[16px]" filled={known.has(i)} /> I know this one · {known.size}/{terms.length}
      </button>
    </div>
  );
}
