"use client";

import type { ReactNode } from "react";
import { useSidebarWidth } from "@/lib/useSidebarWidth";
import { Drawer, useMediaQuery } from "./ui";

/**
 * Left panel + main pane. Desktop (lg+): resizable panel whose width is shared between
 * Agent and Study. Smaller screens: the panel becomes a slide-in drawer.
 */
export function SplitLayout({ panel, children, drawerOpen, onDrawerClose, label }: { panel: ReactNode; children: ReactNode; drawerOpen: boolean; onDrawerClose: () => void; label: string }) {
  const { width, setWidth } = useSidebarWidth();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    document.body.style.cursor = "col-resize";
    const onMove = (ev: PointerEvent) => setWidth(startW + ev.clientX - startX);
    const onUp = () => {
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
  return (
    <div className="flex h-[calc(100dvh-4rem-var(--app-bottom))] min-h-[420px]">
      {desktop ? (
        <>
          <aside aria-label={label} style={{ width }} className="shrink-0 bg-surface-container-high/60 border-r border-border flex flex-col overflow-hidden">
            {panel}
          </aside>
          <div
            onPointerDown={startDrag}
            onDoubleClick={() => setWidth(320)}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panel"
            title="Drag to resize · double-click to reset"
            className="group w-1.5 shrink-0 cursor-col-resize relative border-r border-border/50 hover:bg-primary/10 active:bg-primary/20 transition-colors"
          >
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-[3px] rounded-full bg-border opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </>
      ) : (
        <Drawer open={drawerOpen} onClose={onDrawerClose} side="left" width={360} label={label}>
          <div className="flex flex-col h-full bg-surface-container-high/60">{panel}</div>
        </Drawer>
      )}
      <section className="flex-1 min-w-0 flex flex-col bg-background overflow-hidden">{children}</section>
    </div>
  );
}

export function PanelToggle({ onClick, icon, label }: { onClick: () => void; icon: string; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline shadow-sm shrink-0">
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
    </button>
  );
}
