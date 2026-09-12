"use client";

import { useDB } from "@/lib/useDB";

export function Header() {
  const { db } = useDB();
  const user = db.user;
  return (
    <header className="sticky top-0 h-16 bg-surface/90 backdrop-blur-md border-b border-border z-40 flex items-center justify-between px-gutter shrink-0">
      <div className="flex items-center gap-space-md">
        <div className="flex items-center gap-space-xs bg-surface-container-lowest border border-border px-space-sm py-1.5 rounded">
          <span className="material-symbols-outlined text-[16px] text-foreground-muted">terminal</span>
          <span className="font-tabular-counter text-tabular-counter text-secondary font-medium">Agent Session Active</span>
        </div>
      </div>
      <div className="flex items-center gap-space-md">
        <button className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button">
          <span className="material-symbols-outlined text-[18px]">notifications</span>
        </button>
        <button className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button">
          <span className="material-symbols-outlined text-[18px]">settings</span>
        </button>
        <div className="h-5 w-[1px] bg-border"></div>
        <div className="flex items-center gap-space-sm">
          <div className="text-right hidden sm:flex flex-col">
            <span className="font-label-md text-label-md text-secondary leading-none">{user.name}</span>
            <span className="font-tabular-counter text-tabular-counter text-foreground-muted">{user.tier}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-primary-container text-surface-container-high flex items-center justify-center ring-1 ring-border font-label-md text-label-md">
            {user.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}