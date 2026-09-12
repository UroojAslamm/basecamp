"use client";

import Link from "next/link";
import { useDB } from "@/lib/useDB";

export function Sidebar({ active = "study" }: { active?: string }) {
  const { db } = useDB();
  const sessions = db.chatSessions ?? [];
  const nav = [
    { id: "agent", label: "Agent", icon: "chat", href: "/agent" },
    { id: "finance", label: "Finance", icon: "pie_chart", href: "/finance" },
    { id: "study", label: "Study", icon: "menu_book", href: "/study" },
    { id: "calendar", label: "Calendar", icon: "calendar_today", href: "/calendar" },
  ];
  return (
    <aside className="fixed left-0 top-0 h-full w-[220px] bg-surface-container-high border-r border-border z-50 flex flex-col justify-between select-none">
      <div className="flex flex-col h-full overflow-hidden">
        <div className="h-16 flex items-center px-space-lg border-b border-border">
          <Link href="/" className="font-headline-sm text-headline-sm text-secondary tracking-tight">BaseCamp</Link>
        </div>
        <div className="px-space-sm pt-space-md">
          <span className="px-space-sm font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-space-xs">Workspaces</span>
          <nav className="flex flex-col gap-1">
            {nav.map((item) => {
              const isActive = item.id === active;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "flex items-center gap-space-sm px-space-sm py-2 bg-primary-container text-surface-container-high font-label-lg rounded-[2px] shadow-sm"
                      : "flex items-center gap-space-sm px-space-sm py-2 rounded-[2px] text-secondary hover:bg-surface-variant hover:text-on-surface font-label-lg transition-colors"
                  }
                >
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="mx-space-sm my-space-md border-t border-border"></div>
        <div className="flex-1 flex flex-col px-space-sm overflow-hidden">
          <div className="flex items-center justify-between px-space-sm mb-space-xs">
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Recents</span>
            <span className="font-tabular-counter text-tabular-counter text-foreground-muted">{sessions.length} session{sessions.length === 1 ? "" : "s"}</span>
          </div>
          <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1">
            {sessions.length === 0 ? (
              <span className="px-space-sm py-2 font-body-sm text-body-sm text-foreground-muted">No sessions yet</span>
            ) : (
              sessions.map((s) => (
                <Link
                  key={s.id}
                  href={`/agent?session=${s.id}`}
                  className="p-space-xs px-space-sm rounded-[2px] hover:bg-surface-variant/70 transition-colors group flex flex-col gap-0.5"
                >
                  <span className="font-body-sm text-body-sm text-secondary truncate group-hover:text-primary transition-colors">{s.title}</span>
                </Link>
              ))
            )}
          </div>
        </div>
        <div className="p-space-sm border-t border-border bg-surface-container-high/80">
          <div className="flex items-center gap-space-sm px-space-xs py-1.5 rounded-[2px]">
            <span className="w-2 h-2 rounded-[2px] bg-tertiary-container animate-pulse"></span>
            <span className="font-tabular-counter text-tabular-counter text-foreground-muted tracking-tight">BaseCamp Neural v3.2</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
