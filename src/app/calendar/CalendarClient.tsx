"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { createEvent, updateEvent, deleteEvent, type CalendarEvent } from "@/lib/db";

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children as any, document.body);
}
import { useDB } from "@/lib/useDB";
import { useToast } from "@/components/basecamp/Toast";

const TYPE_STYLES: Record<string, { bar: string; badge: string }> = {
  exam: { bar: "bg-[#8B4513]", badge: "bg-[#E8846F]/20 text-[#72291A]" },
  class: { bar: "bg-secondary", badge: "bg-secondary-container text-on-secondary-container" },
  deadline: { bar: "bg-[#8B4513]", badge: "bg-[#E8846F]/20 text-[#72291A]" },
  event: { bar: "bg-secondary", badge: "bg-surface-variant text-on-surface-variant" },
};

function styleFor(type: string) {
  return TYPE_STYLES[type.toLowerCase()] ?? TYPE_STYLES.event;
}

function fmtDate(d: string) {
  const dt = new Date(d + "T00:00:00");
  return { day: dt.toLocaleDateString(undefined, { weekday: "short" }), num: dt.getDate(), mon: dt.toLocaleDateString(undefined, { month: "short" }) };
}

const emptyDraft = { id: "", title: "", date: new Date().toISOString().slice(0, 10), type: "event" };

export default function CalendarClient({ initialEditId }: { initialEditId?: string }) {
  const { db, refresh } = useDB();
  const push = useToast();
  const events = db.calendarEvents;
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [draft, setDraft] = useState<CalendarEvent | null>(null);
  const [deleting, setDeleting] = useState<CalendarEvent | null>(null);
  const [proactive, setProactive] = useState(true);
  const [syncOpen, setSyncOpen] = useState(false);

  useEffect(() => {
    if (initialEditId) {
      const ev = events.find((e) => e.id === initialEditId);
      if (ev) setDraft(ev);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEditId]);

  useEffect(() => {
    const h = () => setOpenMenu(null);
    window.addEventListener("click", h);
    return () => window.removeEventListener("click", h);
  }, []);

  const week = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const isToday = iso === new Date().toISOString().slice(0, 10);
      return { iso, isToday, day: d.toLocaleDateString(undefined, { weekday: "short" }), num: d.getDate(), count: events.filter((e) => e.date === iso).length };
    });
  }, [events]);

  const upcoming = useMemo(() => [...events].sort((a, b) => a.date.localeCompare(b.date)), [events]);

  const saveDraft = () => {
    if (!draft || !draft.title.trim() || !draft.date) return;
    if (draft.id) {
      updateEvent(draft.id, { title: draft.title, date: draft.date, type: draft.type });
      push("Event updated");
    } else {
      createEvent({ ...draft, id: `evt-${Date.now()}` });
      push("Event added");
    }
    setDraft(null);
    refresh();
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteEvent(deleting.id);
    push("Event deleted");
    setDeleting(null);
    refresh();
  };

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pb-space-sm">
        <div className="flex flex-col">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Academic Schedule</span>
          <h1 className="font-headline-lg text-headline-lg text-secondary tracking-tight">Calendar</h1>
        </div>
        <div className="flex flex-wrap items-center gap-space-sm">
          <div className="flex items-center gap-2 h-9 px-4 rounded-[2px] bg-surface-container-lowest shadow-sm border border-border">
            <span className="material-symbols-outlined text-[18px] text-tertiary">auto_awesome</span>
            <span className="font-label-md text-label-md text-secondary">Proactive Suggestions</span>
            <button
              type="button"
              aria-pressed={proactive}
              onClick={() => setProactive((p) => !p)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-[2px] transition-colors duration-200 ease-in-out focus:outline-none ${proactive ? "bg-primary" : "bg-surface-variant"}`}
            >
              <span className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-[2px] bg-surface-container-lowest shadow-sm ring-0 transition duration-200 ease-in-out mt-[3px] ${proactive ? "translate-x-4.5" : "translate-x-0.5"}`} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            className="flex items-center gap-2 h-9 px-4 rounded-[2px] bg-surface-container-lowest hover:bg-surface-variant text-secondary font-label-md text-label-md transition-colors shadow-sm border border-border"
          >
            <span className="material-symbols-outlined text-[18px] text-foreground-muted">sync</span>
            <span>Sync with Google Calendar</span>
          </button>
          <button
            type="button"
            onClick={() => setDraft({ ...emptyDraft })}
            className="flex items-center gap-2 h-9 px-4 rounded-[2px] bg-primary-container hover:bg-primary text-surface-container-high font-label-md text-label-md shadow-sm transition-all hover:shadow-md"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* Weekly strip */}
      <div className="bg-surface-container-lowest rounded-[2px] p-space-lg shadow-sm flex flex-col gap-space-md">
        <div className="flex items-center justify-between pb-space-sm">
          <h2 className="font-headline-sm text-headline-sm text-secondary">This Week</h2>
          <span className="font-label-md text-label-md text-foreground-muted">{events.length} Scheduled Event{events.length === 1 ? "" : "s"}</span>
        </div>
        <div className="grid grid-cols-7 gap-space-xs text-center pt-space-xs">
          {week.map((d) => (
            <div key={d.iso} className={`p-space-xs rounded-[2px] flex flex-col items-center gap-1 transition-colors ${d.isToday ? "bg-surface-container-high/80" : "hover:bg-surface-variant/40"}`}>
              <span className={`font-label-kicker text-label-kicker uppercase ${d.isToday ? "text-primary font-bold" : "text-foreground-muted"}`}>{d.day}{d.isToday ? " (Today)" : ""}</span>
              <span className={`font-tabular-counter text-tabular-counter ${d.isToday ? "font-bold text-primary" : "font-semibold text-secondary"}`}>{d.num}</span>
              <span className={`w-1.5 h-1.5 rounded-[2px] mt-0.5 ${d.count > 0 ? "bg-tertiary" : "bg-transparent"}`} />
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming Priority Agenda */}
      <div className="flex flex-col gap-space-md mt-space-xs">
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted tracking-[0.25em]">Upcoming Priority Agenda</span>
        {upcoming.length === 0 && (
          <div className="text-foreground-muted font-body-sm text-body-sm bg-surface-container-lowest rounded-[2px] p-space-lg shadow-sm">
            No events — record a lecture with a deadline to auto-create one, or add one manually.
          </div>
        )}
        {upcoming.map((e) => {
          const { bar, badge } = styleFor(e.type);
          const { day, num, mon } = fmtDate(e.date);
          return (
            <div key={e.id} className="group relative bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-[2px] p-space-lg shadow-sm hover:shadow-md transition-all">
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l ${bar}`} />
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pl-space-xs">
                <div className="flex items-start gap-space-md flex-1">
                  <div className="flex flex-col items-center justify-center w-14 h-16 rounded-[2px] bg-surface-container-high shrink-0 text-center">
                    <span className="font-label-kicker text-label-kicker uppercase text-secondary font-bold">{day}</span>
                    <span className="font-headline-sm text-headline-sm text-secondary font-bold leading-none">{num}</span>
                    <span className="font-tabular-counter text-[10px] text-foreground-muted">{mon}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-space-xs">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-semibold tracking-wide uppercase ${badge}`}>{e.type}</span>
                      {e.sourceLectureId && (
                        <span className="inline-flex items-center gap-1 bg-surface-container-high px-2 py-0.5 rounded-[2px] text-[11px] text-secondary font-medium" title="Synthesized via BaseCamp Neural">
                          <span className="material-symbols-outlined text-[12px] text-primary">smart_toy</span>
                          Agent Scheduled
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline-md text-headline-md text-secondary group-hover:text-primary transition-colors">{e.title}</h3>
                  </div>
                </div>
                <div className="flex items-center gap-space-md shrink-0 self-end lg:self-center relative">
                  <button
                    type="button"
                    onClick={(ev) => { ev.stopPropagation(); setOpenMenu(openMenu === e.id ? null : e.id); }}
                    aria-label="More options"
                    className="w-8 h-8 rounded-[2px] hover:bg-surface-variant flex items-center justify-center text-foreground-muted hover:text-secondary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">more_vert</span>
                  </button>
                  {openMenu === e.id && (
                    <div onClick={(ev) => ev.stopPropagation()} className="absolute right-0 top-9 w-40 bg-surface-container-lowest border border-border rounded-[2px] shadow-lg py-1 z-10">
                      <button onClick={() => { setOpenMenu(null); setDraft({ ...e }); }} className="w-full text-left px-4 py-2 font-body-sm text-body-sm hover:bg-surface-container">Edit</button>
                      <div className="border-t border-border my-1" />
                      <button onClick={() => { setOpenMenu(null); setDeleting(e); }} className="w-full text-left px-4 py-2 font-body-sm text-body-sm text-tertiary hover:bg-surface-container">Delete</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit modal — smooth, portaled */}
      <Portal>
        <AnimatePresence>
          {draft && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60] p-4" onClick={() => setDraft(null)}>
              <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} onClick={(ev) => ev.stopPropagation()} className="bg-surface-container-lowest rounded-[2px] p-6 w-full max-w-md flex flex-col gap-4 shadow-lg">
                <h3 className="font-headline-sm text-headline-sm text-secondary">{draft.id ? "Edit Event" : "Add Event"}</h3>
                <label className="flex flex-col gap-1 font-body-sm text-body-sm text-secondary">
                  Title
                  <input value={draft.title} onChange={(ev) => setDraft({ ...draft, title: ev.target.value })} className="border border-border rounded-[2px] px-3 py-2 bg-transparent" />
                </label>
                <label className="flex flex-col gap-1 font-body-sm text-body-sm text-secondary">
                  Date
                  <input type="date" value={draft.date} onChange={(ev) => setDraft({ ...draft, date: ev.target.value })} className="border border-border rounded-[2px] px-3 py-2 bg-transparent" />
                </label>
                <label className="flex flex-col gap-1 font-body-sm text-body-sm text-secondary">
                  Type
                  <select value={draft.type} onChange={(ev) => setDraft({ ...draft, type: ev.target.value })} className="border border-border rounded-[2px] px-3 py-2 bg-transparent">
                    <option value="event">Event</option>
                    <option value="class">Class</option>
                    <option value="exam">Exam</option>
                    <option value="deadline">Deadline</option>
                  </select>
                </label>
                <div className="flex justify-end gap-2 mt-2">
                  <button onClick={() => setDraft(null)} className="px-4 py-2 rounded-[2px] border border-border font-label-md text-label-md">Cancel</button>
                  <button onClick={saveDraft} className="px-4 py-2 rounded-[2px] bg-primary-container text-surface-container-high font-label-md text-label-md">Save</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>

      {/* Delete confirm modal — smooth, portaled */}
      <Portal>
        <AnimatePresence>
          {deleting && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60] p-4" onClick={() => setDeleting(null)}>
              <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} onClick={(ev) => ev.stopPropagation()} className="bg-surface-container-lowest rounded-[2px] p-6 shadow-lg max-w-sm w-full mx-4 flex flex-col gap-4">
                <p className="font-headline-sm text-headline-sm text-secondary">Delete “{deleting.title}”?</p>
                <p className="font-body-sm text-body-sm text-foreground-muted">This can't be undone.</p>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setDeleting(null)} className="px-4 py-2 rounded-[2px] border border-border font-label-md text-label-md">Cancel</button>
                  <button onClick={confirmDelete} className="px-4 py-2 rounded-[2px] bg-tertiary text-surface-container-lowest font-label-md text-label-md">Delete</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>

      {/* Google Sync Coming Soon modal — smooth in/out, portaled */}
      <Portal>
        <AnimatePresence>
          {syncOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]" onClick={() => setSyncOpen(false)}>
              <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} onClick={(ev) => ev.stopPropagation()} className="bg-surface-container-lowest rounded-[2px] p-6 shadow-lg max-w-sm w-full mx-4 text-center flex flex-col gap-3">
                <p className="font-headline-sm text-headline-sm text-secondary">Feature coming soon :D</p>
                <button onClick={() => setSyncOpen(false)} className="px-4 py-2 rounded-[2px] bg-primary-container text-surface-container-high font-label-md text-label-md">Close</button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}
