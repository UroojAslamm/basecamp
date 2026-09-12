"use client";
// Shared primitives for the app shell. Everything here follows DESIGN.md: 2px corners,
// 1px #BECAD1 borders, parchment surfaces, slate-tinted overlays, one easing curve.

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useHydrated } from "@/lib/useDB";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useTransform, type Transition } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING: Transition = { type: "spring", stiffness: 300, damping: 30, mass: 0.8 };
export const SOFT: Transition = { duration: 0.32, ease: EASE };

export function Icon({ name, className = "", filled = false }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span aria-hidden className={`material-symbols-outlined leading-none select-none ${className}`} style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}>
      {name}
    </span>
  );
}

export function Portal({ children }: { children: ReactNode }) {
  const mounted = useHydrated();
  return mounted ? createPortal(children, document.body) : null;
}

export function useMediaQuery(q: string) {
  // Lazy init so post-hydration mounts get the right layout on their first frame.
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

function useEscape(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && fn();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active, fn]);
}

/** Centered dialog on desktop, bottom sheet on phones. */
export function Modal({
  open, onClose, title, kicker, children, footer, size = "md", icon,
}: {
  open: boolean; onClose: () => void; title?: ReactNode; kicker?: string; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg"; icon?: string;
}) {
  const isPhone = useMediaQuery("(max-width: 639px)");
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const drag = useDragControls();
  useScrollLock(open);
  useEscape(open, onClose);
  useEffect(() => {
    if (open) setTimeout(() => panelRef.current?.querySelector<HTMLElement>("input,textarea,select,[data-autofocus]")?.focus(), 60);
  }, [open]);
  const width = size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md";
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-[#2E5266]/35 backdrop-blur-sm"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              initial={isPhone ? { y: "100%" } : { opacity: 0, y: 14, scale: 0.97 }}
              animate={isPhone ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
              exit={isPhone ? { y: "100%" } : { opacity: 0, y: 10, scale: 0.98 }}
              transition={isPhone ? { type: "spring", stiffness: 380, damping: 38 } : { duration: 0.34, ease: EASE }}
              drag={isPhone ? "y" : false}
              dragListener={false}
              dragControls={drag}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => i.offset.y > 120 && onClose()}
              className={`relative w-full ${width} max-h-[92dvh] flex flex-col bg-surface-container-lowest border border-border rounded-t-[2px] sm:rounded-[2px] shadow-[0_24px_60px_-12px_rgba(46,82,102,0.35)] pb-[env(safe-area-inset-bottom)]`}
            >
              {isPhone && (
                <div onPointerDown={(e) => drag.start(e)} className="pt-2.5 pb-1 touch-none cursor-grab shrink-0" aria-hidden>
                  <div className="mx-auto h-1 w-10 rounded-full bg-border" />
                </div>
              )}
              {(title || kicker) && (
                <div className="flex items-start justify-between gap-4 px-6 pt-5 sm:pt-6 pb-4 border-b border-border/70 shrink-0">
                  <div className="flex items-start gap-3 min-w-0">
                    {icon && (
                      <span className="mt-0.5 w-9 h-9 shrink-0 rounded-[2px] bg-primary-fixed text-primary-container flex items-center justify-center">
                        <Icon name={icon} className="text-[20px]" />
                      </span>
                    )}
                    <div className="min-w-0">
                      {kicker && <span className="block font-label-kicker text-label-kicker uppercase text-foreground-muted mb-1">{kicker}</span>}
                      {title && <h2 id={titleId} className="font-headline-sm text-headline-sm text-secondary">{title}</h2>}
                    </div>
                  </div>
                  <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 -mr-2 shrink-0 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container transition-colors">
                    <Icon name="close" className="text-[20px]" />
                  </button>
                </div>
              )}
              <div className="px-6 py-5 overflow-y-auto overscroll-contain">{children}</div>
              {footer && <div className="px-6 py-4 border-t border-border/70 bg-surface-container-low/60 flex flex-wrap justify-end gap-2 shrink-0">{footer}</div>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/** Side drawer (right) on desktop, full-height sheet on phones. */
export function Drawer({ open, onClose, children, side = "right", width = 440, label }: { open: boolean; onClose: () => void; children: ReactNode; side?: "left" | "right"; width?: number; label: string }) {
  useScrollLock(open);
  useEscape(open, onClose);
  const from = side === "right" ? "100%" : "-100%";
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div key="drawer" className="fixed inset-0 z-[75]" initial="closed" animate="open" exit="closed">
            <motion.div
              variants={{ open: { opacity: 1 }, closed: { opacity: 0 } }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 bg-[#2E5266]/30 backdrop-blur-[2px]"
              onClick={onClose}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={label}
              variants={{ open: { x: 0 }, closed: { x: from } }}
              transition={{ type: "spring", stiffness: 340, damping: 36 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={side === "right" ? { left: 0, right: 0.5 } : { left: 0.5, right: 0 }}
              onDragEnd={(_, i) => (side === "right" ? i.offset.x > 110 : i.offset.x < -110) && onClose()}
              style={{ width: `min(${width}px, 100vw)` }}
              className={`absolute top-0 ${side === "right" ? "right-0 border-l" : "left-0 border-r"} h-full bg-surface border-border shadow-[0_0_60px_-10px_rgba(46,82,102,0.35)] flex flex-col pb-[env(safe-area-inset-bottom)]`}
            >
              {children}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/** Segmented control with the sliding highlight used in the header nav. */
export function Segmented<T extends string>({
  options, value, onChange, layoutId, size = "md", className = "", stretch = false,
}: {
  options: readonly { id: T; label: string; icon?: string; count?: number }[]; value: T; onChange: (v: T) => void; layoutId: string; size?: "sm" | "md"; className?: string; stretch?: boolean;
}) {
  return (
    <div role="tablist" className={`relative flex items-center gap-1 p-1 rounded-[2px] bg-surface-container border border-border shadow-sm ${stretch ? "w-full" : ""} ${className}`}>
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(o.id)}
            className={`relative isolate flex items-center justify-center rounded-[2px] ${stretch ? "flex-1" : ""} ${size === "sm" ? "h-7" : "h-8"} group`}
          >
            {active && <motion.div layoutId={layoutId} className="absolute inset-0 rounded-[2px] bg-primary-container shadow-sm" transition={SPRING} />}
            {!active && <span className="absolute inset-0 rounded-[2px] group-hover:bg-surface-container-lowest transition-colors duration-200" aria-hidden />}
            <span className={`relative z-10 flex items-center gap-1.5 whitespace-nowrap transition-colors duration-300 ${size === "sm" ? "px-2.5 text-[12px]" : "px-3.5 text-[13px]"} font-medium ${active ? "text-surface-container-high" : "text-secondary"}`}>
              {o.icon && <Icon name={o.icon} className="text-[16px]" />}
              <span className={o.icon ? "hidden min-[420px]:inline" : ""}>{o.label}</span>
              {o.count != null && (
                <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-[2px] min-w-[18px] text-center transition-colors duration-300 ${active ? "bg-white/20 text-surface-container-high" : "bg-surface-variant text-foreground-muted"}`}>{o.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-[2px] transition-colors duration-300 disabled:opacity-50 ${checked ? "bg-primary-container" : "bg-surface-variant border border-border"}`}
    >
      <motion.span layout transition={SPRING} className={`absolute top-[3px] h-3.5 w-3.5 rounded-[2px] bg-surface-container-lowest shadow-sm ${checked ? "right-[3px]" : "left-[3px]"}`} />
    </button>
  );
}

type Opt = { value: string; label: string; hint?: string; icon?: string; color?: string };

/** Custom listbox that matches the DatePicker popover. */
export function Select({ value, onChange, options, placeholder = "Select", className = "", buttonClassName = "", align = "left", label }: {
  value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string; className?: string; buttonClassName?: string; align?: "left" | "right"; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, [open]);
  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  const onKey = (e: React.KeyboardEvent) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      onChange(options[active].value);
      setOpen(false);
    } else if (e.key === "Escape") setOpen(false);
  };
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={`w-full flex items-center justify-between gap-2 border border-border rounded-[2px] px-3 py-2 bg-surface-container-lowest text-secondary text-[13px] hover:border-outline transition-colors text-left ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {current?.color && <span className="w-2 h-2 rounded-[1px] shrink-0" style={{ background: current.color }} />}
          {current?.icon && <Icon name={current.icon} className="text-[16px] text-foreground-muted" />}
          <span className={`truncate ${current ? "" : "text-foreground-muted"}`}>{current?.label ?? placeholder}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={SOFT} className="flex">
          <Icon name="expand_more" className="text-[18px] text-foreground-muted" />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={listRef}
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            className={`absolute ${align === "right" ? "right-0" : "left-0"} top-full mt-1.5 min-w-full w-max max-w-[320px] max-h-64 overflow-y-auto bg-surface-container-lowest border border-border rounded-[2px] shadow-lg py-1 z-30`}
          >
            {options.map((o, i) => (
              <button
                key={o.value}
                data-idx={i}
                role="option"
                aria-selected={o.value === value}
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors ${i === active ? "bg-surface-container" : ""} ${o.value === value ? "text-primary font-medium" : "text-secondary"}`}
              >
                {o.color && <span className="w-2 h-2 rounded-[1px] shrink-0" style={{ background: o.color }} />}
                {o.icon && <Icon name={o.icon} className="text-[16px] text-foreground-muted" />}
                <span className="flex-1 truncate">{o.label}</span>
                {o.hint && <span className="text-[11px] text-foreground-muted tabular-nums">{o.hint}</span>}
                {o.value === value && <Icon name="check" className="text-[16px] text-primary" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const TIME_OPTIONS: Opt[] = Array.from({ length: 24 * 4 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  const v = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { value: v, label: `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}` };
});

/** Spring count-up for metrics. */
export function AnimatedNumber({ value, format, className = "" }: { value: number; format: (n: number) => string; className?: string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  const [out, setOut] = useState(format(0));
  const first = useRef(true);
  useLayoutEffect(() => {
    const ctrl = animate(mv, value, { duration: first.current ? 1.1 : 0.6, ease: EASE });
    first.current = false;
    return () => ctrl.stop();
  }, [value, mv]);
  useEffect(() => text.on("change", (v) => setOut(v)), [text]);
  return <span className={`tabular-nums ${className}`}>{out}</span>;
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`font-label-kicker text-label-kicker uppercase text-foreground-muted ${className}`}>{children}</span>;
}

export function Button({
  children, onClick, variant = "secondary", icon, disabled, type = "button", className = "", size = "md", title,
}: {
  children?: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "ghost" | "danger"; icon?: string; disabled?: boolean; type?: "button" | "submit"; className?: string; size?: "sm" | "md"; title?: string;
}) {
  const v = {
    primary: "bg-primary-container text-surface-container-high hover:bg-primary shadow-sm hover:shadow-md",
    secondary: "bg-surface-container-lowest text-secondary border border-border hover:border-outline hover:text-primary shadow-sm",
    ghost: "text-secondary hover:bg-surface-container",
    danger: "bg-tertiary text-on-tertiary hover:bg-tertiary-container shadow-sm",
  }[variant];
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.97 }}
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[2px] font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-200 disabled:opacity-50 disabled:pointer-events-none ${size === "sm" ? "h-8 px-3 text-[12px]" : "h-9 px-4 text-[13px]"} ${v} ${className}`}
    >
      {icon && <Icon name={icon} className={size === "sm" ? "text-[16px]" : "text-[18px]"} />}
      {children}
    </motion.button>
  );
}

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-foreground-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full border border-border rounded-[2px] px-3 py-2 bg-surface-container-lowest text-secondary text-[14px] placeholder:text-foreground-muted focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors";

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SOFT} className="flex flex-col items-center justify-center text-center gap-3 py-12 px-6">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <span className="absolute inset-0 rounded-[2px] bg-primary-fixed/60 rotate-6" />
        <span className="absolute inset-0 rounded-[2px] bg-surface-container-lowest border border-border -rotate-3" />
        <Icon name={icon} className="relative text-[26px] text-primary-container" />
      </div>
      <p className="font-headline-sm text-[19px] text-secondary">{title}</p>
      {body && <p className="text-[13px] text-foreground-muted max-w-sm leading-relaxed">{body}</p>}
      {action}
    </motion.div>
  );
}

/** Stagger children in on mount. */
export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } },
  item: { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } },
};
