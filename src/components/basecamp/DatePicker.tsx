"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}
function parseISO(v: string) {
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}
function fmtDisplay(v: string) {
  if (!v) return "";
  const dt = parseISO(v);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function DatePicker({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parseISO(value || toISO(new Date())));
  const ref = useRef<HTMLDivElement>(null);

  // Follow external value changes (render-time sync instead of an effect).
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value) setView(parseISO(value));
  }

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, [open]);

  const y = view.getFullYear();
  const m = view.getMonth();
  const first = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const daysInPrev = new Date(y, m, 0).getDate();
  const cells: { d: number; month: -1 | 0 | 1; iso: string }[] = [];
  for (let i = first - 1; i >= 0; i--) {
    const d = daysInPrev - i;
    const dt = new Date(y, m - 1, d);
    cells.push({ d, month: -1, iso: toISO(dt) });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m, d);
    cells.push({ d, month: 0, iso: toISO(dt) });
  }
  const rem = 42 - cells.length;
  for (let d = 1; d <= rem; d++) {
    const dt = new Date(y, m + 1, d);
    cells.push({ d, month: 1, iso: toISO(dt) });
  }
  const todayISO = toISO(new Date());

  return (
    <div ref={ref} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 border border-border rounded-[2px] px-3 py-2 bg-surface-container-lowest text-secondary font-body-sm text-body-sm hover:border-outline transition-colors text-left"
      >
        <span className={value ? "text-secondary" : "text-foreground-muted"}>{value ? fmtDisplay(value) : "Pick a date"}</span>
        <span className="material-symbols-outlined text-[18px] text-foreground-muted">calendar_today</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-full mt-2 w-[300px] bg-surface-container-lowest border border-border rounded-[2px] shadow-lg p-3 z-20"
          >
            <div className="flex items-center justify-between mb-3">
              <button type="button" onClick={() => setView(new Date(y, m - 1, 1))} className="w-7 h-7 rounded-[2px] hover:bg-surface-container flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <span className="font-label-lg text-label-lg text-secondary font-semibold">{view.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>
              <button type="button" onClick={() => setView(new Date(y, m + 1, 1))} className="w-7 h-7 rounded-[2px] hover:bg-surface-container flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
            <div className="grid grid-cols-7 gap-0 text-center mb-1">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
                <span key={w} className="py-1 font-label-kicker text-label-kicker uppercase text-foreground-muted text-[10px]">{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((c) => {
                const isSelected = c.iso === value;
                const isToday = c.iso === todayISO;
                return (
                  <button
                    key={c.iso}
                    type="button"
                    onClick={() => {
                      onChange(c.iso);
                      setOpen(false);
                    }}
                    className={`h-8 rounded-[2px] text-[13px] font-body-sm flex items-center justify-center transition-colors ${
                      isSelected
                        ? "bg-primary-container text-surface-container-high font-semibold"
                        : c.month !== 0
                        ? "text-foreground-muted/60 hover:bg-surface-container"
                        : isToday
                        ? "bg-surface-container-high text-secondary font-semibold border border-primary/20"
                        : "text-secondary hover:bg-surface-container"
                    }`}
                  >
                    {c.d}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between items-center mt-3 pt-2 border-t border-border/50">
              <button type="button" onClick={() => { const t = toISO(new Date()); onChange(t); setView(parseISO(t)); setOpen(false); }} className="px-3 py-1 rounded-[2px] text-secondary hover:bg-surface-container font-label-md text-label-md">
                Today
              </button>
              <button type="button" onClick={() => setOpen(false)} className="px-3 py-1 rounded-[2px] bg-primary-container text-surface-container-high font-label-md text-label-md">Done</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
