"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type Kind = "success" | "error" | "info";
type ToastOpts = { action?: { label: string; onClick: () => void }; duration?: number; icon?: string; title?: string };
type Toast = { id: number; msg: string; kind: Kind } & ToastOpts;
type Push = (msg: string, kind?: Kind, opts?: ToastOpts) => void;

const Ctx = createContext<Push>(() => {});
export function useToast() {
  return useContext(Ctx);
}

const ICON: Record<Kind, string> = { success: "check_circle", error: "error", info: "auto_awesome" };
const TINT: Record<Kind, string> = { success: "text-primary-container", error: "text-tertiary", info: "text-secondary" };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((s) => s.filter((x) => x.id !== id)), []);
  const push = useCallback<Push>(
    (msg, kind = "success", opts = {}) => {
      const id = ++seq.current;
      setToasts((s) => [...s.slice(-3), { id, msg, kind, ...opts }]);
      setTimeout(() => dismiss(id), opts.duration ?? (opts.action ? 6000 : 3600));
    },
    [dismiss]
  );
  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="fixed z-[90] flex flex-col gap-2 pointer-events-none left-3 right-3 bottom-[calc(var(--app-bottom,0px)+0.75rem)] sm:left-auto sm:right-5 sm:bottom-5 sm:w-[360px]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, transition: { duration: 0.22 } }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={(_, i) => Math.abs(i.offset.x) > 80 && dismiss(t.id)}
              className="pointer-events-auto relative overflow-hidden flex items-start gap-3 bg-surface-container-lowest/95 backdrop-blur-md border border-border rounded-[2px] shadow-[0_12px_32px_-8px_rgba(46,82,102,0.28)] pl-3.5 pr-2 py-3 cursor-grab active:cursor-grabbing"
            >
              <span className={`material-symbols-outlined text-[20px] mt-px ${TINT[t.kind]}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                {t.icon ?? ICON[t.kind]}
              </span>
              <div className="flex-1 min-w-0">
                {t.title && <p className="text-[13px] font-semibold text-secondary leading-5">{t.title}</p>}
                <p className="text-[13px] text-on-surface-variant leading-5">{t.msg}</p>
              </div>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                  className="shrink-0 self-center px-2.5 h-7 rounded-[2px] text-[12px] font-semibold text-primary-container hover:bg-primary-fixed/60 transition-colors"
                >
                  {t.action.label}
                </button>
              )}
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="shrink-0 w-6 h-6 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
              <motion.span
                className={`absolute left-0 bottom-0 h-[2px] ${t.kind === "error" ? "bg-tertiary" : "bg-primary-container"}`}
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: (t.duration ?? (t.action ? 6000 : 3600)) / 1000, ease: "linear" }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
