"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { runProactive } from "@/lib/proactive";
import { performAction } from "@/lib/actions";
import { subscribe, getDB, type NotificationAction } from "@/lib/db";
import { useToast } from "../Toast";

type ShellCtx = {
  notificationsOpen: boolean;
  settingsOpen: boolean;
  settingsSection: string | null;
  openNotifications: () => void;
  closeNotifications: () => void;
  toggleNotifications: () => void;
  openSettings: (section?: string) => void;
  closeSettings: () => void;
  act: (notificationId: string | null, action: NotificationAction) => void;
};

const Ctx = createContext<ShellCtx | null>(null);
export function useShell() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useShell outside ShellProvider");
  return c;
}

export function ShellProvider({ children }: { children: ReactNode }) {
  const [notificationsOpen, setN] = useState(false);
  const [settingsOpen, setS] = useState(false);
  const [settingsSection, setSection] = useState<string | null>(null);
  const push = useToast();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const isMarketing = pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/problem-solution");

  const act = useCallback(
    (id: string | null, action: NotificationAction) => {
      const r = performAction(id, action);
      if (r.message) push(r.message, r.ok ? "success" : "error", r.href && action.type === "createStudyPlan" ? { action: { label: "View", onClick: () => router.push(r.href!) } } : undefined);
      if (r.href && action.type !== "createStudyPlan") {
        setN(false);
        router.push(r.href);
      }
    },
    [push, router]
  );

  // Proactive engine: on load, every minute, and shortly after data changes.
  const firstRun = useRef(true);
  useEffect(() => {
    if (isMarketing) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const run = () => {
      const added = runProactive();
      if (!added.length) return;
      const lead = added.find((n) => n.kind === "obligation" && n.actions?.length) ?? added.find((n) => n.actions?.length);
      if (lead) {
        const primary = lead.actions!.find((a) => a.primary) ?? lead.actions![0];
        push(lead.body, "info", {
          title: lead.title,
          icon: lead.kind === "obligation" ? "payments" : lead.kind === "study" ? "local_library" : "notifications_active",
          action: { label: primary.label.replace(/^Yes, /, ""), onClick: () => act(lead.id, primary.action) },
          duration: 9000,
        });
      } else push(`${added.length} new suggestion${added.length === 1 ? "" : "s"}`, "info", { action: { label: "View", onClick: () => setN(true) } });
      if (getDB().settings.desktopNotifications && typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
        for (const n of added.slice(0, 2)) new Notification(n.title, { body: n.body });
      }
    };
    const first = setTimeout(run, firstRun.current ? 1400 : 0);
    firstRun.current = false;
    const every = setInterval(run, 60_000);
    const unsub = subscribe(() => {
      if (t) clearTimeout(t);
      t = setTimeout(run, 1500);
    });
    return () => {
      clearTimeout(first);
      clearInterval(every);
      if (t) clearTimeout(t);
      unsub();
    };
  }, [isMarketing, push, act]);

  // Close the notification popover on navigation (render-time sync).
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setN(false);
  }

  return (
    <Ctx.Provider
      value={{
        notificationsOpen, settingsOpen, settingsSection,
        openNotifications: () => setN(true), closeNotifications: () => setN(false), toggleNotifications: () => setN((v) => !v),
        openSettings: (s) => (setSection(s ?? null), setS(true), setN(false)), closeSettings: () => setS(false),
        act,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
