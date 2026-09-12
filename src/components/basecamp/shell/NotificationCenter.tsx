"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { update, type AppNotification } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { timeAgo } from "@/lib/date";
import { Drawer, EASE, Icon, Segmented, useMediaQuery } from "../ui";
import { useShell } from "./ShellProvider";

const KIND: Record<AppNotification["kind"], { icon: string; tint: string }> = {
  obligation: { icon: "payments", tint: "bg-secondary-container text-on-secondary-fixed-variant" },
  finance: { icon: "savings", tint: "bg-secondary-container text-on-secondary-fixed-variant" },
  study: { icon: "local_library", tint: "bg-primary-fixed text-on-primary-fixed-variant" },
  calendar: { icon: "event", tint: "bg-tertiary-fixed text-on-tertiary-fixed-variant" },
  lecture: { icon: "graphic_eq", tint: "bg-primary-fixed text-primary-container" },
  agent: { icon: "smart_toy", tint: "bg-surface-container-high text-primary" },
  system: { icon: "auto_awesome", tint: "bg-surface-container-high text-primary-container" },
};

export function NotificationItem({ n, compact = false }: { n: AppNotification; compact?: boolean }) {
  const { act } = useShell();
  const k = KIND[n.kind] ?? KIND.system;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      className={`group relative flex gap-3 ${compact ? "p-3" : "px-4 py-3.5"} ${n.read ? "" : "bg-primary-fixed/20"} border-b border-border/60 last:border-b-0`}
      onMouseEnter={() => !n.read && update((d) => void d.notifications.forEach((x) => x.id === n.id && (x.read = true)))}
    >
      {!n.read && <span className="absolute left-1.5 top-5 w-1.5 h-1.5 rounded-full bg-primary-container" aria-label="Unread" />}
      <span className={`w-8 h-8 rounded-[2px] shrink-0 flex items-center justify-center ${k.tint}`}>
        <Icon name={k.icon} className="text-[17px]" />
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13.5px] font-semibold text-secondary leading-5">{n.title}</p>
          <span className="text-[11px] text-foreground-muted tabular-nums whitespace-nowrap mt-0.5">{timeAgo(n.createdAt)}</span>
        </div>
        <p className="text-[12.5px] text-on-surface-variant leading-5 mt-0.5">{n.body}</p>
        {n.resolved ? (
          <p className="mt-2 inline-flex items-center gap-1 text-[12px] text-primary-container font-medium">
            <Icon name="check_circle" className="text-[15px]" filled /> {n.resolved}
          </p>
        ) : (
          n.actions && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {n.actions.map((a) => (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  key={a.label}
                  type="button"
                  onClick={() => act(n.id, a.action)}
                  className={`h-7 px-2.5 rounded-[2px] text-[12px] font-medium transition-colors ${a.primary ? "bg-primary-container text-surface-container-high hover:bg-primary" : "border border-border text-secondary hover:border-outline hover:text-primary bg-surface-container-lowest"}`}
                >
                  {a.label}
                </motion.button>
              ))}
            </div>
          )
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => update((d) => void d.notifications.forEach((x) => x.id === n.id && ((x.dismissed = true), (x.read = true))))}
        className="absolute right-2 bottom-2 w-6 h-6 rounded-[2px] flex items-center justify-center text-foreground-muted opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-surface-container hover:text-secondary transition-opacity"
      >
        <Icon name="close" className="text-[15px]" />
      </button>
    </motion.li>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const { db } = useDB();
  const { openSettings } = useShell();
  const [filter, setFilter] = useState<"all" | "unread" | "actions">("all");
  const list = db.notifications.filter((n) => !n.dismissed);
  const shown = list.filter((n) => (filter === "unread" ? !n.read : filter === "actions" ? !n.resolved && n.actions?.length : true));
  const unread = list.filter((n) => !n.read).length;
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-4 pt-4 pb-3 border-b border-border flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Proactive agent</span>
            <h2 className="font-headline-sm text-headline-sm text-secondary leading-7">Notifications</h2>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" disabled={!unread} onClick={() => update((d) => void d.notifications.forEach((x) => (x.read = true)))} className="h-8 px-2.5 rounded-[2px] text-[12px] text-secondary hover:bg-surface-container disabled:opacity-40 transition-colors">
              Mark all read
            </button>
            <button type="button" aria-label="Notification settings" onClick={() => openSettings("assistant")} className="w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container">
              <Icon name="tune" className="text-[18px]" />
            </button>
            <button type="button" aria-label="Close" onClick={onClose} className="w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container">
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
        </div>
        <Segmented
          layoutId="ntf-filter"
          size="sm"
          stretch
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "All", count: list.length },
            { id: "unread", label: "Unread", count: unread },
            { id: "actions", label: "Needs you", count: list.filter((n) => !n.resolved && n.actions?.length).length },
          ]}
        />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center px-6">
            <Icon name="notifications_off" className="text-[28px] text-foreground-muted" />
            <p className="text-[14px] text-secondary font-medium">You&apos;re all caught up</p>
            <p className="text-[12px] text-foreground-muted">Your agents will check in here when something needs you.</p>
          </div>
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {shown.map((n) => (
                <NotificationItem key={n.id} n={n} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
      {list.some((n) => n.resolved || n.read) && (
        <div className="px-4 py-2.5 border-t border-border shrink-0 flex justify-end">
          <button type="button" onClick={() => update((d) => void (d.notifications = d.notifications.map((n) => (n.read || n.resolved ? { ...n, dismissed: true } : n))))} className="text-[12px] text-foreground-muted hover:text-secondary">
            Clear read
          </button>
        </div>
      )}
    </div>
  );
}

export function NotificationCenter({ anchor }: { anchor: React.RefObject<HTMLElement | null> }) {
  const { notificationsOpen, closeNotifications } = useShell();
  const isPhone = useMediaQuery("(max-width: 639px)");
  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!notificationsOpen || isPhone) return;
    const h = (e: MouseEvent) => {
      const t = e.target as Node;
      if (pop.current?.contains(t) || anchor.current?.contains(t)) return;
      closeNotifications();
    };
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeNotifications();
    window.addEventListener("mousedown", h);
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("mousedown", h);
      window.removeEventListener("keydown", k);
    };
  }, [notificationsOpen, isPhone, anchor, closeNotifications]);

  if (isPhone)
    return (
      <Drawer open={notificationsOpen} onClose={closeNotifications} label="Notifications" width={640}>
        <Panel onClose={closeNotifications} />
      </Drawer>
    );
  return (
    <AnimatePresence>
      {notificationsOpen && (
        <motion.div
          ref={pop}
          role="dialog"
          aria-label="Notifications"
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.24, ease: EASE }}
          style={{ transformOrigin: "top right" }}
          className="absolute right-0 top-[calc(100%+10px)] w-[400px] h-[min(560px,calc(100vh-6rem))] bg-surface-container-lowest border border-border rounded-[2px] shadow-[0_24px_60px_-12px_rgba(46,82,102,0.35)] overflow-hidden z-50"
        >
          <Panel onClose={closeNotifications} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
