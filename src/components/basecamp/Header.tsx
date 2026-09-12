"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { useDB } from "@/lib/useDB";

const NAV = [
  { id: "agent", label: "Agent", icon: "chat", href: "/agent" },
  { id: "study", label: "Study", icon: "menu_book", href: "/study" },
  { id: "calendar", label: "Calendar", icon: "calendar_today", href: "/calendar" },
  { id: "finance", label: "Finance", icon: "pie_chart", href: "/finance" },
] as const;

export function Header() {
  const { db } = useDB();
  const user = db.user;
  const pathname = usePathname() ?? "";
  // Landing and login bring their own chrome.
  const isMarketing = pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/problem-solution");
  // Desktop: show text+icon on all 4; mobile: icon-only inactive. Hook keeps highlight smooth on resize.
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 640px)");
    const on = () => setIsDesktop(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  if (isMarketing) return null;

  return (
    <header className="sticky top-0 h-16 bg-surface/90 backdrop-blur-md border-b border-border z-40 flex items-center justify-between px-gutter shrink-0">
      <Link href="/" className="font-headline-sm text-headline-sm text-secondary tracking-tight shrink-0">
        BaseCamp
      </Link>

      {/* Centre: background highlight slides left↔right — navbar itself stays fixed */}
        <nav
          aria-label="Primary"
          className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 p-1 rounded-[2px] bg-surface-container border border-border shadow-sm"
        >
          {NAV.map((item) => {
            const isRecordAsStudy = item.id === "study" && pathname.startsWith("/record");
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/") || isRecordAsStudy;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="relative flex items-center justify-center h-8 rounded-[2px] isolate"
              >
                {/* Only the background glides left↔right — tweaked for silk */}
                {isActive && (
                  <motion.div
                    layoutId="nav-highlight"
                    className="absolute inset-0 rounded-[2px] bg-primary-container shadow-sm"
                    transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }}
                  />
                )}
                <motion.span
                  animate={{ color: isActive ? "#f5e6d3" : "#3f6377" }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={
                    isActive
                      ? "relative z-10 flex items-center gap-2 px-3.5 h-8 font-label-md text-label-md whitespace-nowrap"
                      : "relative z-10 flex items-center justify-center w-8 h-8 sm:w-auto sm:px-3.5 sm:gap-2 sm:justify-start font-label-md text-label-md"
                  }
                >
                  <span className="material-symbols-outlined text-[18px] leading-none">{item.icon}</span>
                  <motion.span
                    initial={false}
                    animate={{
                      maxWidth: isDesktop || isActive ? 100 : 0,
                      opacity: isDesktop || isActive ? 1 : 0,
                      x: isDesktop || isActive ? 0 : -3,
                    }}
                    transition={
                      isActive
                        ? { type: "spring", stiffness: 300, damping: 28, mass: 0.7 }
                        : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="overflow-hidden whitespace-nowrap inline-block"
                    aria-hidden={!(isDesktop || isActive)}
                  >
                    {item.label}
                  </motion.span>
                </motion.span>
                {!isActive && <span className="absolute inset-0 rounded-[2px] hover:bg-surface-container-lowest transition-colors duration-200 -z-0" aria-hidden />}
              </Link>
            );
          })}
        </nav>

      <div className="flex items-center gap-space-md shrink-0">
        <button
          className="hidden sm:flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors"
          type="button"
          aria-label="Notifications"
        >
          <span className="material-symbols-outlined text-[18px]">notifications</span>
        </button>
        <button
          className="hidden sm:flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors"
          type="button"
          aria-label="Settings"
        >
          <span className="material-symbols-outlined text-[18px]">settings</span>
        </button>
        <div className="h-5 w-[1px] bg-border hidden sm:block"></div>
        <div className="flex items-center gap-space-sm">
          <div className="text-right hidden sm:flex flex-col">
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
        </div>
      </div>
    </header>
  );
}
