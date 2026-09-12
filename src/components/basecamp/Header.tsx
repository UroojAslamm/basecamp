"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useDB } from "@/lib/useDB";
import { useRecorder } from "./recorder/RecorderProvider";
import { useShell } from "./shell/ShellProvider";
import { NotificationCenter } from "./shell/NotificationCenter";
import { SettingsDrawer } from "./shell/SettingsDrawer";

const NAV = [
  { id: "agent", label: "Agent", icon: "chat", href: "/agent" },
  { id: "study", label: "Study", icon: "menu_book", href: "/study" },
  { id: "calendar", label: "Calendar", icon: "calendar_today", href: "/calendar" },
  { id: "finance", label: "Finance", icon: "pie_chart", href: "/finance" },
] as const;

function isActive(pathname: string, id: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/") || (id === "study" && pathname.startsWith("/record"));
}

function RecordButton({ compact = false }: { compact?: boolean }) {
  const rec = useRecorder();
  const live = rec.phase === "recording" || rec.phase === "paused";
  const busy = rec.phase === "processing";
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      type="button"
      onClick={() => (live || busy ? undefined : rec.openSetup())}
      aria-label={live ? "Recording in progress" : busy ? "Processing lecture" : "Record a lecture"}
      title={live ? "Recording — controls are in the dock" : "Record a lecture"}
      className={`relative flex items-center justify-center gap-1.5 h-8 rounded-[2px] border transition-colors ${compact ? "w-8" : "px-2.5"} ${
        live ? "border-[#c0392b]/40 bg-[#c0392b]/10 text-[#9b2c1c]" : "border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline"
      }`}
    >
      {live ? (
        <span className="relative flex w-2.5 h-2.5">
          <span className="absolute inset-0 rounded-full bg-[#c0392b] animate-ping opacity-60" />
          <span className="relative w-2.5 h-2.5 rounded-full bg-[#c0392b]" />
        </span>
      ) : busy ? (
        <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="material-symbols-outlined text-[18px]">
          progress_activity
        </motion.span>
      ) : (
        <span className="material-symbols-outlined text-[18px]">mic</span>
      )}
      {!compact && <span className="text-[12px] font-medium hidden lg:inline">{live ? "Recording" : busy ? "Processing" : "Record"}</span>}
    </motion.button>
  );
}

function Bell() {
  const { db } = useDB();
  const { toggleNotifications, notificationsOpen } = useShell();
  const ref = useRef<HTMLDivElement>(null);
  const unread = db.notifications.filter((n) => !n.read && !n.dismissed).length;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggleNotifications}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={notificationsOpen}
        className={`relative flex items-center justify-center w-8 h-8 rounded-[2px] border transition-colors ${notificationsOpen ? "border-primary-container text-primary bg-primary-fixed/40" : "border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline"}`}
      >
        <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 5, 0] } : {}} transition={{ duration: 0.7 }} className="material-symbols-outlined text-[18px]" style={{ transformOrigin: "50% 10%" }}>
          notifications
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E8846F] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center ring-2 ring-surface"
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <NotificationCenter anchor={ref} />
    </div>
  );
}

export function TabBar() {
  const pathname = usePathname() ?? "";
  const rec = useRecorder();
  const live = rec.phase === "recording" || rec.phase === "paused";
  useEffect(() => {
    document.documentElement.setAttribute("data-tabbar", "");
    return () => document.documentElement.removeAttribute("data-tabbar");
  }, []);
  const items = [NAV[0], NAV[1], { id: "record", label: "Record", icon: "mic", href: "" }, NAV[2], NAV[3]];
  return (
    <nav aria-label="Primary" className="sm:hidden fixed bottom-0 inset-x-0 z-[60] bg-surface/92 backdrop-blur-xl border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-16">
        {items.map((item) => {
          if (item.id === "record")
            return (
              <div key="record" className="flex items-center justify-center">
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => !live && rec.phase !== "processing" && rec.openSetup()}
                  aria-label="Record a lecture"
                  className={`-mt-6 w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_24px_-6px_rgba(108,47,0,0.55)] ring-4 ring-surface ${live ? "bg-[#c0392b] text-white" : "bg-primary-container text-surface-container-high"}`}
                >
                  {live ? <span className="w-4 h-4 rounded-[3px] bg-white animate-pulse" /> : <span className="material-symbols-outlined text-[26px]">mic</span>}
                </motion.button>
              </div>
            );
          const active = isActive(pathname, item.id, item.href);
          return (
            <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className="relative flex flex-col items-center justify-center gap-0.5">
              {active && <motion.span layoutId="tab-highlight" className="absolute top-0 h-[2px] w-8 bg-primary-container" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <motion.span animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} className={`material-symbols-outlined text-[22px] transition-colors ${active ? "text-primary-container" : "text-foreground-muted"}`} style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}>
                {item.icon}
              </motion.span>
              <span className={`text-[10.5px] font-medium transition-colors ${active ? "text-primary-container" : "text-foreground-muted"}`}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Header() {
  const { db } = useDB();
  const { openSettings, settingsOpen } = useShell();
  const user = db.user;
  const pathname = usePathname() ?? "";
  // Landing and login bring their own chrome.
  const isMarketing = pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/problem-solution");
  if (isMarketing) return null;

  return (
    <>
      <header className="sticky top-0 h-16 bg-surface/90 backdrop-blur-md border-b border-border z-40 flex items-center justify-between px-container-padding-mobile sm:px-gutter shrink-0">
        <Link href="/" className="font-headline-sm text-headline-sm text-secondary tracking-tight shrink-0">
          BaseCamp
        </Link>

        {/* Centre: background highlight slides left↔right — navbar itself stays fixed */}
        <nav aria-label="Primary" className="hidden sm:flex absolute left-1/2 -translate-x-1/2 items-center gap-1 p-1 rounded-[2px] bg-surface-container border border-border shadow-sm">
          {NAV.map((item) => {
            const active = isActive(pathname, item.id, item.href);
            return (
              <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className="relative flex items-center justify-center h-8 rounded-[2px] isolate group">
                {active && <motion.div layoutId="nav-highlight" className="absolute inset-0 rounded-[2px] bg-primary-container shadow-sm" transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }} />}
                <motion.span
                  animate={{ color: active ? "#f5e6d3" : "#3f6377" }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex items-center gap-2 px-3 md:px-3.5 h-8 font-label-md text-label-md whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px] leading-none">{item.icon}</span>
                  <span className={active ? "inline" : "hidden lg:inline"}>{item.label}</span>
                </motion.span>
                {!active && <span className="absolute inset-0 rounded-[2px] group-hover:bg-surface-container-lowest transition-colors duration-200 -z-0" aria-hidden />}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 lg:gap-space-md shrink-0">
          <div className="hidden sm:block">
            <RecordButton />
          </div>
          <Bell />
          <button
            className={`flex items-center justify-center w-8 h-8 rounded-[2px] border transition-colors ${settingsOpen ? "border-primary-container text-primary bg-primary-fixed/40" : "border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline"}`}
            type="button"
            aria-label="Settings"
            onClick={() => openSettings()}
          >
            <motion.span whileHover={{ rotate: 60 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="material-symbols-outlined text-[18px]">
              settings
            </motion.span>
          </button>
          <div className="h-5 w-[1px] bg-border hidden lg:block"></div>
          <button type="button" onClick={() => openSettings("profile")} className="flex items-center gap-space-sm" aria-label="Profile settings">
            <div className="text-right hidden lg:flex flex-col">
              <span className="font-label-md text-label-md text-secondary leading-none">{user.name}</span>
              <span className="font-tabular-counter text-tabular-counter text-foreground-muted">{user.tier}</span>
            </div>
            <div className="w-8 h-8 rounded-[2px] bg-primary-container text-surface-container-high flex items-center justify-center ring-1 ring-border font-label-md text-label-md">
              {user.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
          </button>
        </div>
      </header>
      <TabBar />
      <SettingsDrawer />
    </>
  );
}
