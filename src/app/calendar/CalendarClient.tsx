"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { getDB, update, uid, type CalendarEvent } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { addDays, addDaysISO, fmtDate, fmtTime, isoDate, minutesToTime, parseISODate, relativeDay, startOfMonth, startOfWeek, timeToMinutes } from "@/lib/date";
import { EVENT_TYPES, expandEvents, layoutDay, typeIcon, typeStyle, type Occurrence } from "@/lib/calendar";
import { money, obligationStatus, payObligation } from "@/lib/tools";
import { runTurn } from "@/lib/agents";
import { DatePicker } from "@/components/basecamp/DatePicker";
import { useToast } from "@/components/basecamp/Toast";
import { useShell } from "@/components/basecamp/shell/ShellProvider";
import { Button, EASE, Field, Icon, Modal, Segmented, Select, SOFT, TIME_OPTIONS, Toggle, inputCls, useMediaQuery } from "@/components/basecamp/ui";

type View = "week" | "month" | "agenda";
const HOUR = 52;
const START_HOUR = 7;
const END_HOUR = 23;

/** Timed blocks go on the grid; deadlines and out-of-hours items live in the all-day lane. */
const isTimed = (e: Occurrence) => !!e.start && e.type !== "deadline" && timeToMinutes(e.start) >= START_HOUR * 60 && timeToMinutes(e.start) < END_HOUR * 60;

const emptyDraft = (date: string, start?: string): CalendarEvent => ({ id: "", title: "", date, start, end: start ? minutesToTime(timeToMinutes(start) + 60) : undefined, type: "event" });

function EventBlock({ e, onOpen, compact = false }: { e: Occurrence; onOpen: (e: Occurrence) => void; compact?: boolean }) {
  const st = typeStyle(e.type);
  const draggable = !e.virtual && !e.repeat;
  return (
    <motion.div className="w-full h-full" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={SOFT} whileHover={{ y: -1 }}>
    <button
      type="button"
      draggable={draggable}
      onDragStart={(ev) => {
        ev.dataTransfer.setData("text/event-id", e.baseId);
        ev.dataTransfer.effectAllowed = "move";
      }}
      onClick={(ev) => {
        ev.stopPropagation();
        onOpen(e);
      }}
      className={`relative w-full h-full text-left rounded-[2px] overflow-hidden ${st.soft} border border-white/60 shadow-[0_1px_2px_rgba(46,82,102,0.12)] hover:shadow-md hover:z-10 transition-shadow ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${st.bar}`} />
      <div className={`pl-2 pr-1 ${compact ? "py-0.5" : "py-1"}`}>
        <p className={`font-semibold leading-tight truncate ${compact ? "text-[11px]" : "text-[12px]"}`}>{e.title}</p>
        {!compact && e.start && <p className="text-[10.5px] opacity-80 tabular-nums">{fmtTime(e.start)}{e.end ? `–${fmtTime(e.end)}` : ""}</p>}
      </div>
    </button>
    </motion.div>
  );
}

function AllDayChip({ e, onOpen }: { e: Occurrence; onOpen: (e: Occurrence) => void }) {
  const st = typeStyle(e.type);
  return (
    <button type="button" onClick={(ev) => (ev.stopPropagation(), onOpen(e))} className={`w-full flex items-center gap-1 px-1.5 h-5 rounded-[2px] text-[10.5px] font-semibold truncate ${st.chip} hover:brightness-95`}>
      <Icon name={typeIcon(e.type)} className="text-[11px]" />
      <span className="truncate">{e.title}</span>
    </button>
  );
}

function WeekView({ anchor, days, occ, onOpen, onCreate, onMove }: { anchor: Date; days: number; occ: Occurrence[]; onOpen: (e: Occurrence) => void; onCreate: (date: string, start?: string) => void; onMove: (id: string, date: string, start?: string) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(new Date());
  const [dragOver, setDragOver] = useState<string | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const mins = now.getHours() * 60 + now.getMinutes();
    el.scrollTop = Math.max(0, ((mins - START_HOUR * 60) / 60) * HOUR - 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cols = Array.from({ length: days }, (_, i) => addDays(anchor, i));
  const today = isoDate(now);
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const nowTop = ((now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) / 60) * HOUR;

  return (
    <div className="flex flex-col bg-surface-container-lowest border border-border rounded-[2px] shadow-sm overflow-hidden">
      <div className="grid border-b border-border" style={{ gridTemplateColumns: `56px repeat(${days}, minmax(0,1fr))` }}>
        <div />
        {cols.map((d) => {
          const iso = isoDate(d);
          const isToday = iso === today;
          return (
            <button key={iso} type="button" onClick={() => onCreate(iso)} className={`py-2.5 flex flex-col items-center gap-0.5 border-l border-border/60 transition-colors ${isToday ? "bg-primary-fixed/30" : "hover:bg-surface-container-low"}`}>
              <span className={`text-[10px] uppercase tracking-[0.2em] ${isToday ? "text-primary font-semibold" : "text-foreground-muted"}`}>{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
              <span className={`w-8 h-8 flex items-center justify-center rounded-[2px] font-headline-sm text-[18px] tabular-nums ${isToday ? "bg-primary-container text-surface-container-high" : "text-secondary"}`}>{d.getDate()}</span>
            </button>
          );
        })}
      </div>
      {/* All-day lane */}
      <div className="grid border-b border-border bg-surface-container-low/40" style={{ gridTemplateColumns: `56px repeat(${days}, minmax(0,1fr))` }}>
        <div className="text-[9.5px] uppercase tracking-[0.15em] text-foreground-muted px-1.5 py-1.5 text-right">all-day</div>
        {cols.map((d) => {
          const iso = isoDate(d);
          const list = occ.filter((e) => e.date === iso && !isTimed(e));
          return (
            <div key={iso} className="border-l border-border/60 p-1 flex flex-col gap-0.5 min-h-[28px]">
              {list.slice(0, 3).map((e) => <AllDayChip key={e.id} e={e} onOpen={onOpen} />)}
              {list.length > 3 && <span className="text-[10px] text-foreground-muted px-1">+{list.length - 3}</span>}
            </div>
          );
        })}
      </div>
      <div ref={scroller} className="relative overflow-y-auto bc-scroll" style={{ height: "min(62vh, 640px)" }}>
        <div className="relative grid" style={{ gridTemplateColumns: `56px repeat(${days}, minmax(0,1fr))`, height: hours.length * HOUR }}>
          <div className="relative">
            {hours.map((h, i) => (
              <span key={h} className="absolute right-2 text-[10.5px] text-foreground-muted tabular-nums -translate-y-1/2" style={{ top: i * HOUR }}>
                {i === 0 ? "" : fmtTime(`${String(h).padStart(2, "0")}:00`)}
              </span>
            ))}
          </div>
          {cols.map((d) => {
            const iso = isoDate(d);
            const placed = layoutDay(occ.filter((e) => e.date === iso && isTimed(e)));
            return (
              <div
                key={iso}
                className={`relative border-l border-border/60 transition-colors ${dragOver === iso ? "bg-primary-fixed/25" : iso === today ? "bg-primary-fixed/10" : ""}`}
                onClick={(ev) => {
                  const r = ev.currentTarget.getBoundingClientRect();
                  const mins = START_HOUR * 60 + Math.floor(((ev.clientY - r.top) / HOUR) * 2) * 30;
                  onCreate(iso, minutesToTime(mins));
                }}
                onDragOver={(ev) => {
                  ev.preventDefault();
                  setDragOver(iso);
                }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(ev) => {
                  ev.preventDefault();
                  setDragOver(null);
                  const id = ev.dataTransfer.getData("text/event-id");
                  const r = ev.currentTarget.getBoundingClientRect();
                  const mins = START_HOUR * 60 + Math.round(((ev.clientY - r.top) / HOUR) * 4) * 15;
                  if (id) onMove(id, iso, minutesToTime(mins));
                }}
              >
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-border/50" style={{ top: i * HOUR }}>
                    <div className="absolute inset-x-0 border-t border-dashed border-border/25" style={{ top: HOUR / 2 }} />
                  </div>
                ))}
                {placed.map(({ e, top, end, col, cols: n }) => (
                  <div key={e.id} className="absolute px-[2px]" style={{ top: ((top - START_HOUR * 60) / 60) * HOUR + 1, height: Math.max(22, ((end - top) / 60) * HOUR - 2), left: `${(col / n) * 100}%`, width: `${100 / n}%` }}>
                    <EventBlock e={e} onOpen={onOpen} compact={end - top < 45} />
                  </div>
                ))}
                {iso === today && nowTop > 0 && nowTop < hours.length * HOUR && (
                  <div className="absolute inset-x-0 z-20 pointer-events-none" style={{ top: nowTop }}>
                    <div className="relative h-[2px] bg-[#c0392b]">
                      <span className="absolute -left-1 -top-[4px] w-2.5 h-2.5 rounded-full bg-[#c0392b]" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MonthView({ anchor, occ, onOpen, onCreate, onMove, selected, setSelected }: { anchor: Date; occ: Occurrence[]; onOpen: (e: Occurrence) => void; onCreate: (date: string) => void; onMove: (id: string, date: string) => void; selected: string; setSelected: (d: string) => void }) {
  const phone = useMediaQuery("(max-width: 639px)");
  const ws = getDB().settings.weekStartsOn;
  const first = startOfWeek(startOfMonth(anchor), ws);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  const today = isoDate();
  const [over, setOver] = useState<string | null>(null);
  const [more, setMore] = useState<string | null>(null);
  const weekdays = Array.from({ length: 7 }, (_, i) => addDays(first, i).toLocaleDateString("en-US", { weekday: phone ? "narrow" : "short" }));
  const selectedList = occ.filter((e) => e.date === selected);
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface-container-lowest border border-border rounded-[2px] shadow-sm overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border">
          {weekdays.map((w, i) => (
            <span key={i} className="py-2 text-center text-[10px] uppercase tracking-[0.2em] text-foreground-muted">{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const iso = isoDate(d);
            const inMonth = d.getMonth() === anchor.getMonth();
            const list = occ.filter((e) => e.date === iso);
            const isToday = iso === today;
            const isSel = iso === selected;
            return (
              <div
                key={iso}
                onClick={() => (phone ? setSelected(iso) : onCreate(iso))}
                onDragOver={(ev) => (ev.preventDefault(), setOver(iso))}
                onDragLeave={() => setOver(null)}
                onDrop={(ev) => {
                  ev.preventDefault();
                  setOver(null);
                  const id = ev.dataTransfer.getData("text/event-id");
                  if (id) onMove(id, iso);
                }}
                className={`relative min-h-[64px] sm:min-h-[112px] p-1 sm:p-1.5 border-border/60 cursor-pointer transition-colors ${i % 7 ? "border-l" : ""} ${i >= 7 ? "border-t" : ""} ${over === iso ? "bg-primary-fixed/30" : isSel && phone ? "bg-primary-fixed/20" : inMonth ? "hover:bg-surface-container-low/60" : "bg-surface-container-low/40"}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`w-6 h-6 flex items-center justify-center rounded-[2px] text-[12px] tabular-nums ${isToday ? "bg-primary-container text-surface-container-high font-semibold" : inMonth ? "text-secondary" : "text-foreground-muted/60"}`}>{d.getDate()}</span>
                  {!phone && list.length > 3 && <button type="button" onClick={(ev) => (ev.stopPropagation(), setMore(iso))} className="text-[10.5px] text-primary-container hover:underline">+{list.length - 3}</button>}
                </div>
                {phone ? (
                  <div className="flex flex-wrap gap-0.5 px-0.5">
                    {list.slice(0, 4).map((e) => <span key={e.id} className={`w-1.5 h-1.5 rounded-full ${typeStyle(e.type).dot}`} />)}
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    {list.slice(0, 3).map((e) => {
                      const st = typeStyle(e.type);
                      return (
                        <button
                          key={e.id}
                          type="button"
                          draggable={!e.virtual && !e.repeat}
                          onDragStart={(ev) => ev.dataTransfer.setData("text/event-id", e.baseId)}
                          onClick={(ev) => (ev.stopPropagation(), onOpen(e))}
                          className={`flex items-center gap-1 w-full px-1 h-[19px] rounded-[2px] text-[11px] text-left truncate ${e.start ? "hover:bg-surface-container" : st.chip}`}
                        >
                          {e.start && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dot}`} />}
                          {e.start && <span className="text-foreground-muted tabular-nums shrink-0">{fmtTime(e.start)}</span>}
                          <span className={`truncate ${e.start ? "text-secondary" : "font-semibold"}`}>{e.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {phone && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">{fmtDate(selected, { weekday: "long", month: "short", day: "numeric" })}</span>
            <Button size="sm" variant="ghost" icon="add" onClick={() => onCreate(selected)}>Add</Button>
          </div>
          {selectedList.length ? selectedList.map((e) => <AgendaRow key={e.id} e={e} onOpen={onOpen} />) : <p className="text-[13px] text-foreground-muted py-3">Nothing scheduled.</p>}
        </div>
      )}
      <Modal open={!!more} onClose={() => setMore(null)} title={more ? fmtDate(more, { weekday: "long", month: "long", day: "numeric" }) : ""} size="sm" icon="event">
        <div className="flex flex-col gap-2">
          {occ.filter((e) => e.date === more).map((e) => (
            <AgendaRow key={e.id} e={e} onOpen={(x) => (setMore(null), onOpen(x))} />
          ))}
        </div>
      </Modal>
    </div>
  );
}

function AgendaRow({ e, onOpen }: { e: Occurrence; onOpen: (e: Occurrence) => void }) {
  const st = typeStyle(e.type);
  const course = getDB().courses.find((c) => c.id === e.courseId);
  const d = parseISODate(e.date);
  return (
    <motion.button layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SOFT} type="button" onClick={() => onOpen(e)} className="group relative w-full text-left bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-[2px] p-4 sm:p-space-lg shadow-sm hover:shadow-md transition-all border border-border/50">
      <span className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-[2px] ${st.bar}`} />
      <div className="flex items-start gap-3 sm:gap-space-md pl-1">
        <div className="flex flex-col items-center justify-center w-12 sm:w-14 h-14 sm:h-16 rounded-[2px] bg-surface-container-high shrink-0 text-center">
          <span className="text-[9.5px] uppercase tracking-[0.18em] text-secondary font-bold">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
          <span className="font-headline-sm text-[20px] sm:text-headline-sm text-secondary font-bold leading-none">{d.getDate()}</span>
          <span className="text-[10px] text-foreground-muted">{d.toLocaleDateString("en-US", { month: "short" })}</span>
        </div>
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[10.5px] font-semibold tracking-wide uppercase ${st.soft}`}>
              <Icon name={typeIcon(e.type)} className="text-[12px]" /> {e.type === "finance" ? "bill" : e.type}
            </span>
            {e.createdBy === "agent" && (
              <span className="inline-flex items-center gap-1 bg-surface-container-high px-2 py-0.5 rounded-[2px] text-[10.5px] text-secondary font-medium" title="Created by a BaseCamp agent">
                <Icon name="smart_toy" className="text-[12px] text-primary" /> Agent scheduled
              </span>
            )}
            {course && <span className="inline-flex items-center gap-1 text-[10.5px] text-foreground-muted"><span className="w-1.5 h-1.5 rounded-[1px]" style={{ background: course.color }} />{course.code}</span>}
          </div>
          <h3 className="font-headline-sm text-[18px] sm:text-[22px] leading-7 text-secondary group-hover:text-primary transition-colors truncate">{e.title}</h3>
          <p className="text-[12px] text-foreground-muted">
            {e.start ? `${fmtTime(e.start)}${e.end ? ` – ${fmtTime(e.end)}` : ""}` : "All day"}
            {e.location ? ` · ${e.location}` : ""}
            {e.repeat ? " · Weekly" : ""}
          </p>
        </div>
        <Icon name="chevron_right" className="text-[20px] text-foreground-muted self-center group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
      </div>
    </motion.button>
  );
}

function AgendaView({ from, occ, onOpen }: { from: string; occ: Occurrence[]; onOpen: (e: Occurrence) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, Occurrence[]>();
    for (const e of occ.filter((x) => x.date >= from)) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return [...m.entries()];
  }, [occ, from]);
  if (!groups.length) return <div className="text-foreground-muted text-[14px] bg-surface-container-lowest rounded-[2px] p-space-lg shadow-sm border border-border/50">No events — record a lecture with a deadline to auto-create one, or add one manually.</div>;
  return (
    <div className="flex flex-col gap-6">
      {groups.map(([date, list], gi) => (
        <motion.section key={date} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: Math.min(gi, 8) * 0.04 }} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted tracking-[0.25em]">{relativeDay(date) === "today" ? "Today" : relativeDay(date) === "tomorrow" ? "Tomorrow" : fmtDate(date, { weekday: "long" })} · {fmtDate(date, { month: "short", day: "numeric" })}</span>
            <span className="flex-1 h-px bg-border/70" />
            <span className="text-[11px] text-foreground-muted tabular-nums">{list.length}</span>
          </div>
          {list.map((e) => <AgendaRow key={e.id} e={e} onOpen={onOpen} />)}
        </motion.section>
      ))}
    </div>
  );
}

export default function CalendarClient({ initialEditId }: { initialEditId?: string }) {
  const { db } = useDB();
  const push = useToast();
  const { act } = useShell();
  const phone = useMediaQuery("(max-width: 767px)");
  const [view, setViewState] = useState<View>(() => {
    const v = typeof window !== "undefined" ? localStorage.getItem("basecamp:calView") : null;
    return v === "week" || v === "month" || v === "agenda" ? v : "week";
  });
  const [anchor, setAnchor] = useState(() => new Date());
  const [dir, setDir] = useState(0);
  const [draft, setDraft] = useState<CalendarEvent | null>(() => (initialEditId ? getDB().calendarEvents.find((e) => e.id === initialEditId) ?? null : null));
  const [bill, setBill] = useState<Occurrence | null>(null);
  const [confirmDel, setConfirmDel] = useState<CalendarEvent | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [quick, setQuick] = useState("");
  const [quickBusy, setQuickBusy] = useState(false);
  const [selected, setSelected] = useState(isoDate());
  const days = phone ? 3 : 7;

  const setView = (v: View) => {
    setViewState(v);
    localStorage.setItem("basecamp:calView", v);
  };

  const ws = db.settings.weekStartsOn;
  const rangeStart = view === "week" ? (phone ? new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate()) : startOfWeek(anchor, ws)) : view === "month" ? startOfWeek(startOfMonth(anchor), ws) : new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const rangeEnd = view === "week" ? addDays(rangeStart, days - 1) : view === "month" ? addDays(rangeStart, 41) : addDays(rangeStart, 45);
  const fromISO = isoDate(rangeStart);
  const toISO = isoDate(rangeEnd);
  const occ = expandEvents(db, fromISO, toISO);

  const title =
    view === "month"
      ? anchor.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : view === "week"
        ? `${rangeStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${rangeStart.getMonth() === rangeEnd.getMonth() ? rangeEnd.getDate() : rangeEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${rangeEnd.getFullYear()}`
        : `From ${rangeStart.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;

  const shift = (n: number) => {
    setDir(n);
    setAnchor((a) => (view === "month" ? new Date(a.getFullYear(), a.getMonth() + n, 1) : addDays(a, n * (view === "week" ? days : 14))));
  };

  const open = (e: Occurrence) => {
    if (e.virtual === "obligation") return setBill(e);
    const base = db.calendarEvents.find((x) => x.id === e.baseId);
    if (base) setDraft({ ...base });
  };
  const create = (date: string, start?: string) => setDraft(emptyDraft(date, start));
  const move = (id: string, date: string, start?: string) => {
    const e = db.calendarEvents.find((x) => x.id === id);
    if (!e) return;
    const before = { ...e };
    const dur = e.start && e.end ? timeToMinutes(e.end) - timeToMinutes(e.start) : 60;
    const patch: Partial<CalendarEvent> = start && e.start ? { date, start, end: minutesToTime(timeToMinutes(start) + dur) } : { date };
    update((d) => void Object.assign(d.calendarEvents.find((x) => x.id === id)!, patch));
    push(`Moved “${e.title}” to ${fmtDate(date, { weekday: "short", month: "short", day: "numeric" })}${patch.start ? ` ${fmtTime(patch.start)}` : ""}`, "success", {
      action: { label: "Undo", onClick: () => update((d) => void Object.assign(d.calendarEvents.find((x) => x.id === id)!, before)) },
    });
  };

  const save = () => {
    if (!draft || !draft.title.trim() || !draft.date) return;
    if (draft.id) {
      update((d) => {
        const i = d.calendarEvents.findIndex((e) => e.id === draft.id);
        if (i >= 0) d.calendarEvents[i] = { ...draft };
      });
      push("Event updated");
    } else {
      update((d) => void d.calendarEvents.push({ ...draft, id: uid("evt"), createdBy: "user" }));
      push("Event added");
    }
    setDraft(null);
  };
  const remove = (e: CalendarEvent) => {
    update((d) => {
      d.calendarEvents = d.calendarEvents.filter((x) => x.id !== e.id);
      for (const p of d.studyPlans) p.sessions = p.sessions.filter((s) => s.eventId !== e.id);
    });
    setDraft(null);
    setConfirmDel(null);
    push(`Deleted “${e.title}”`, "success", { action: { label: "Undo", onClick: () => update((d) => void d.calendarEvents.push(e)) } });
  };

  const quickAdd = async () => {
    if (!quick.trim()) return;
    setQuickBusy(true);
    try {
      const r = await runTurn([], quick, () => {}, "calendar");
      const step = r.steps.find((s) => s.ok && ["createEvent", "updateEvent", "deleteEvent"].includes(s.tool));
      push(step ? step.summary : r.reply.replace(/\*\*/g, "").slice(0, 140), step ? "success" : "info", { icon: "auto_awesome" });
      const created = r.steps.find((s) => s.tool === "createEvent" && s.ok);
      if (created && typeof created.args.date === "string") {
        setAnchor(parseISODate(created.args.date));
        setSelected(created.args.date);
      }
      setQuick("");
    } finally {
      setQuickBusy(false);
    }
  };

  const suggestions = db.settings.proactive ? db.notifications.filter((n) => !n.dismissed && !n.resolved && n.actions?.length && ["study", "calendar", "obligation"].includes(n.kind)).slice(0, 3) : [];
  const isToday = isoDate(anchor) === isoDate();

  return (
    <div className="flex flex-col w-full gap-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Academic Schedule</span>
          <h1 className="font-headline-lg text-[32px] sm:text-headline-lg text-secondary tracking-tight">Calendar</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 h-9 px-3 sm:px-4 rounded-[2px] bg-surface-container-lowest shadow-sm border border-border">
            <Icon name="auto_awesome" className="text-[18px] text-tertiary" />
            <span className="font-label-md text-label-md text-secondary">Proactive<span className="hidden sm:inline"> Suggestions</span></span>
            <Toggle checked={db.settings.proactive} onChange={(v) => update((d) => void (d.settings.proactive = v))} label="Proactive suggestions" />
          </div>
          <button type="button" onClick={() => setSyncOpen(true)} className="flex items-center gap-2 h-9 px-3 sm:px-4 rounded-[2px] bg-surface-container-lowest hover:bg-surface-variant text-secondary font-label-md text-label-md transition-colors shadow-sm border border-border">
            <Icon name="sync" className="text-[18px] text-foreground-muted" />
            <span className="hidden sm:inline">Sync with Google Calendar</span>
            <span className="sm:hidden">Sync</span>
          </button>
          <Button variant="primary" icon="add" onClick={() => create(isoDate(anchor))}>Add Event</Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {suggestions.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
            <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1">
              {suggestions.map((n) => (
                <motion.div layout key={n.id} className="shrink-0 w-[300px] sm:w-[340px] rounded-[2px] border border-[#E8846F]/40 bg-[linear-gradient(135deg,#fff2e2,#ffffff)] p-3.5">
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-tertiary mb-1"><Icon name="auto_awesome" className="text-[13px]" /> Suggestion</p>
                  <p className="text-[13.5px] font-semibold text-secondary leading-5">{n.title}</p>
                  <p className="text-[12px] text-on-surface-variant leading-5 mt-0.5 line-clamp-2">{n.body}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {n.actions!.map((a) => (
                      <button key={a.label} type="button" onClick={() => act(n.id, a.action)} className={`h-7 px-2.5 rounded-[2px] text-[12px] font-medium transition-colors ${a.primary ? "bg-primary-container text-surface-container-high hover:bg-primary" : "border border-border bg-surface-container-lowest text-secondary hover:border-outline"}`}>
                        {a.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => (setDir(0), setAnchor(new Date()), setSelected(isoDate()))} disabled={isToday && view !== "month"}>Today</Button>
          <div className="flex">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous" className="w-8 h-8 rounded-[2px] flex items-center justify-center text-secondary hover:bg-surface-container"><Icon name="chevron_left" className="text-[22px]" /></button>
            <button type="button" onClick={() => shift(1)} aria-label="Next" className="w-8 h-8 rounded-[2px] flex items-center justify-center text-secondary hover:bg-surface-container"><Icon name="chevron_right" className="text-[22px]" /></button>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h2 key={title} initial={{ opacity: 0, y: dir >= 0 ? 8 : -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: dir >= 0 ? -8 : 8 }} transition={{ duration: 0.25, ease: EASE }} className="font-headline-sm text-[18px] sm:text-headline-sm text-secondary whitespace-nowrap">
              {title}
            </motion.h2>
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-2">
          <form onSubmit={(e) => (e.preventDefault(), quickAdd())} className="relative flex-1 md:w-[300px]">
            <Icon name={quickBusy ? "progress_activity" : "auto_awesome"} className={`absolute left-2.5 top-1/2 -translate-y-1/2 text-[17px] text-tertiary ${quickBusy ? "animate-spin" : ""}`} />
            <input value={quick} onChange={(e) => setQuick(e.target.value)} disabled={quickBusy} placeholder="Quick add: “Gym Friday 7am”" aria-label="Quick add with the calendar agent" className={`${inputCls} !pl-8 !h-9 !py-0 !text-[13px]`} />
          </form>
          <Segmented layoutId="cal-view" size="sm" value={view} onChange={setView} options={[{ id: "week", label: phone ? "3 days" : "Week", icon: "view_week" }, { id: "month", label: "Month", icon: "calendar_view_month" }, { id: "agenda", label: "Agenda", icon: "view_agenda" }]} />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={`${view}-${isoDate(rangeStart)}`} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.28, ease: EASE }}>
          {view === "week" && <WeekView anchor={rangeStart} days={days} occ={occ} onOpen={open} onCreate={create} onMove={move} />}
          {view === "month" && <MonthView anchor={anchor} occ={occ} onOpen={open} onCreate={(d) => create(d)} onMove={(id, d) => move(id, d)} selected={selected} setSelected={setSelected} />}
          {view === "agenda" && <AgendaView from={isoDate(rangeStart)} occ={occ} onOpen={open} />}
        </motion.div>
      </AnimatePresence>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-foreground-muted">
        {EVENT_TYPES.map((t) => (
          <span key={t.id} className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-[1px] ${typeStyle(t.id).dot}`} />{t.label}</span>
        ))}
        <span className="hidden md:inline ml-auto">Drag events to reschedule · click empty space to add</span>
      </div>

      {/* Add / edit */}
      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        kicker={draft?.id ? (draft.createdBy === "agent" ? "Agent scheduled" : "Event") : "New event"}
        title={draft?.id ? "Edit event" : "Add event"}
        icon={draft ? typeIcon(draft.type) : "event"}
        footer={
          draft && (
            <div className="w-full flex items-center justify-between gap-2">
              {draft.id ? <Button variant="ghost" icon="delete" className="!text-tertiary" onClick={() => (db.settings.confirmDeletes ? setConfirmDel(draft) : remove(draft))}>Delete</Button> : <span />}
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
                <Button variant="primary" onClick={save} disabled={!draft.title.trim()}>Save</Button>
              </div>
            </div>
          )
        }
      >
        {draft && (
          <div className="flex flex-col gap-4">
            <Field label="Title">
              <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Office hours with Prof. Ongaro" className={inputCls} onKeyDown={(e) => e.key === "Enter" && save()} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Date">
                <DatePicker value={draft.date} onChange={(v) => setDraft({ ...draft, date: v })} />
              </Field>
              <Field label="Type">
                <Select value={draft.type} onChange={(v) => setDraft({ ...draft, type: v })} options={EVENT_TYPES.filter((t) => t.id !== "finance").map((t) => ({ value: t.id, label: t.label, icon: t.icon }))} />
              </Field>
            </div>
            <div className="flex items-center justify-between rounded-[2px] border border-border px-3 py-2 bg-surface-container-low/50">
              <span className="text-[13px] text-secondary flex items-center gap-2"><Icon name="schedule" className="text-[18px] text-foreground-muted" />All day</span>
              <Toggle checked={!draft.start} onChange={(v) => setDraft({ ...draft, start: v ? undefined : "09:00", end: v ? undefined : "10:00" })} label="All day" />
            </div>
            <AnimatePresence initial={false}>
              {draft.start && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }} className="overflow-hidden">
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Starts">
                      <Select value={draft.start} onChange={(v) => setDraft({ ...draft, start: v, end: draft.end && draft.end > v ? draft.end : minutesToTime(timeToMinutes(v) + 60) })} options={TIME_OPTIONS} />
                    </Field>
                    <Field label="Ends">
                      <Select value={draft.end ?? ""} onChange={(v) => setDraft({ ...draft, end: v })} options={TIME_OPTIONS.filter((o) => o.value > draft.start!)} />
                    </Field>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Course">
                <Select value={draft.courseId ?? ""} onChange={(v) => setDraft({ ...draft, courseId: v || undefined })} options={[{ value: "", label: "None" }, ...db.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}`, color: c.color }))]} />
              </Field>
              <Field label="Location">
                <input value={draft.location ?? ""} onChange={(e) => setDraft({ ...draft, location: e.target.value || undefined })} placeholder="Optional" className={inputCls} />
              </Field>
            </div>
            <Field label="Notes">
              <textarea value={draft.notes ?? ""} onChange={(e) => setDraft({ ...draft, notes: e.target.value || undefined })} rows={2} className={`${inputCls} resize-y`} placeholder="Optional" />
            </Field>
            <div className="flex items-center justify-between rounded-[2px] border border-border px-3 py-2 bg-surface-container-low/50">
              <span className="text-[13px] text-secondary flex items-center gap-2"><Icon name="repeat" className="text-[18px] text-foreground-muted" />Repeats weekly</span>
              <Toggle checked={draft.repeat === "weekly"} onChange={(v) => setDraft({ ...draft, repeat: v ? "weekly" : undefined, until: v ? addDaysISO(draft.date, 7 * 14) : undefined })} label="Repeat weekly" />
            </div>
            {draft.sourceLectureId && (
              <Link href={`/study?lecture=${draft.sourceLectureId}`} className="text-[12.5px] text-primary-container hover:underline flex items-center gap-1.5">
                <Icon name="smart_toy" className="text-[15px]" /> Found in lecture: {db.lectures.find((l) => l.id === draft.sourceLectureId)?.title ?? "lecture"} →
              </Link>
            )}
            {draft.studyPlanId && <p className="text-[12.5px] text-foreground-muted flex items-center gap-1.5"><Icon name="local_library" className="text-[15px]" /> Part of a study plan built by the agent.</p>}
          </div>
        )}
      </Modal>

      {/* Bill (obligation) */}
      <Modal open={!!bill} onClose={() => setBill(null)} kicker="Recurring bill" title={bill?.title.replace(/ due.*$/, "") ?? ""} icon="payments" size="sm"
        footer={(() => {
          const o = bill && db.obligations.find((x) => x.id === bill.baseId);
          if (!o) return null;
          const s = obligationStatus(o);
          return s.paid ? <Button variant="ghost" onClick={() => setBill(null)}>Close</Button> : (
            <>
              <Button variant="ghost" onClick={() => setBill(null)}>Not yet</Button>
              <Button variant="primary" icon="check" onClick={() => { payObligation(o.id); push(`${o.title} logged · ${money(o.amount)}`); setBill(null); }}>Mark paid · {money(o.amount)}</Button>
            </>
          );
        })()}
      >
        {bill && (() => {
          const o = db.obligations.find((x) => x.id === bill.baseId);
          if (!o) return null;
          const s = obligationStatus(o);
          return <p className="text-[14px] text-on-surface-variant leading-relaxed">{money(o.amount)} · due day {o.dueDay} of each month. {s.paid ? "Paid for this month ✓" : s.overdue ? `Overdue since ${fmtDate(s.due)}.` : `Due ${relativeDay(s.due)}.`} The finance agent remembers this and checks in every month.</p>;
        })()}
      </Modal>

      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} size="sm" title={`Delete “${confirmDel?.title}”?`} icon="delete"
        footer={<><Button variant="ghost" onClick={() => setConfirmDel(null)}>Cancel</Button><Button variant="danger" onClick={() => confirmDel && remove(confirmDel)}>Delete</Button></>}>
        <p className="text-[14px] text-on-surface-variant">{confirmDel?.repeat ? "This removes every occurrence of this weekly event." : "You can undo this from the notification that appears."}</p>
      </Modal>

      <Modal open={syncOpen} onClose={() => setSyncOpen(false)} size="sm" title="Google Calendar sync" icon="sync" footer={<Button variant="primary" onClick={() => setSyncOpen(false)}>Close</Button>}>
        <p className="text-[14px] text-on-surface-variant">Feature coming soon :D — your agents already keep this calendar in sync with your lectures and bills.</p>
      </Modal>
    </div>
  );
}
