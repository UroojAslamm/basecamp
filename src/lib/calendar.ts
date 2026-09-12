import type { CalendarEvent, DB, Obligation } from "./db";
import { addDaysISO, daysBetween, isoDate, parseISODate, timeToMinutes } from "./date";

/** A concrete occurrence of an event on a given day (weekly events repeat). */
export type Occurrence = CalendarEvent & { baseId: string; virtual?: "obligation" };

export const EVENT_TYPES: { id: string; label: string; icon: string }[] = [
  { id: "class", label: "Class", icon: "school" },
  { id: "exam", label: "Exam", icon: "history_edu" },
  { id: "deadline", label: "Deadline", icon: "flag" },
  { id: "study", label: "Study session", icon: "local_library" },
  { id: "event", label: "Event", icon: "event" },
  { id: "personal", label: "Personal", icon: "person" },
  { id: "finance", label: "Bill", icon: "payments" },
];

/** Chip / bar colours per type — all from the existing palette. */
export const TYPE_STYLE: Record<string, { bar: string; chip: string; soft: string; dot: string }> = {
  exam: { bar: "bg-primary-container", chip: "bg-primary-container text-surface-container-high", soft: "bg-[#E8846F]/20 text-tertiary", dot: "bg-primary-container" },
  deadline: { bar: "bg-tertiary-container", chip: "bg-tertiary-container text-on-tertiary", soft: "bg-tertiary-fixed text-on-tertiary-fixed-variant", dot: "bg-tertiary-container" },
  class: { bar: "bg-secondary", chip: "bg-secondary-container text-on-secondary-fixed-variant", soft: "bg-secondary-container/70 text-on-secondary-container", dot: "bg-secondary" },
  study: { bar: "bg-[#E8846F]", chip: "bg-[#E8846F]/25 text-tertiary", soft: "bg-[#E8846F]/15 text-tertiary", dot: "bg-[#E8846F]" },
  event: { bar: "bg-foreground-muted", chip: "bg-surface-variant text-on-surface-variant", soft: "bg-surface-variant text-on-surface-variant", dot: "bg-foreground-muted" },
  personal: { bar: "bg-outline", chip: "bg-surface-container-high text-on-surface-variant", soft: "bg-surface-container-high text-on-surface-variant", dot: "bg-outline" },
  finance: { bar: "bg-on-secondary-fixed-variant", chip: "bg-secondary-fixed text-on-secondary-fixed-variant", soft: "bg-secondary-fixed/70 text-on-secondary-fixed-variant", dot: "bg-on-secondary-fixed-variant" },
};

export function typeStyle(type: string) {
  return TYPE_STYLE[type?.toLowerCase()] ?? TYPE_STYLE.event;
}
export function typeIcon(type: string) {
  return EVENT_TYPES.find((t) => t.id === type)?.icon ?? "event";
}

function obligationDueDate(o: Obligation, year: number, month: number) {
  const last = new Date(year, month + 1, 0).getDate();
  return isoDate(new Date(year, month, Math.min(o.dueDay, last)));
}

/** Expand weekly events + obligation due dates into concrete occurrences within [from, to]. */
export function expandEvents(db: Pick<DB, "calendarEvents" | "obligations">, from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const e of db.calendarEvents) {
    if (e.repeat === "weekly") {
      const end = e.until && e.until < to ? e.until : to;
      let d = e.date;
      if (d < from) {
        const skip = Math.floor(daysBetween(d, from) / 7) * 7;
        d = addDaysISO(d, skip);
      }
      for (; d <= end; d = addDaysISO(d, 7)) {
        if (d >= from) out.push({ ...e, date: d, baseId: e.id, id: `${e.id}@${d}` });
      }
    } else if (e.date >= from && e.date <= to) {
      out.push({ ...e, baseId: e.id });
    }
  }
  // Recurring bills the finance agent remembers show up as all-day markers.
  const start = parseISODate(from);
  const stop = parseISODate(to);
  for (const o of db.obligations.filter((x) => x.active)) {
    for (let y = start.getFullYear(), m = start.getMonth(); new Date(y, m, 1) <= stop; m === 11 ? (y++, (m = 0)) : m++) {
      const date = obligationDueDate(o, y, m);
      if (date < from || date > to) continue;
      const paid = (o.lastPaidPeriod ?? "") >= date.slice(0, 7);
      out.push({ id: `${o.id}@${date}`, baseId: o.id, title: `${o.title} due${paid ? " · paid" : ""}`, date, type: "finance", virtual: "obligation", createdBy: "agent" });
    }
  }
  return out.sort(compareOcc);
}

export function compareOcc(a: CalendarEvent, b: CalendarEvent) {
  if (a.date !== b.date) return a.date.localeCompare(b.date);
  if (!a.start && b.start) return -1;
  if (a.start && !b.start) return 1;
  return timeToMinutes(a.start) - timeToMinutes(b.start);
}

/** Lay out timed events in a day column: overlapping events share width. */
export function layoutDay(events: Occurrence[]) {
  const timed = events.filter((e) => e.start).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const placed: { e: Occurrence; top: number; end: number; col: number; cols: number }[] = [];
  let cluster: typeof placed = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...cluster.map((p) => p.col + 1));
    cluster.forEach((p) => (p.cols = cols));
    cluster = [];
  };
  for (const e of timed) {
    const top = timeToMinutes(e.start);
    const end = Math.max(top + 30, e.end ? timeToMinutes(e.end) : top + 60);
    if (top >= clusterEnd) flush();
    const used = new Set(cluster.filter((p) => p.end > top).map((p) => p.col));
    let col = 0;
    while (used.has(col)) col++;
    const item = { e, top, end, col, cols: 1 };
    cluster.push(item);
    placed.push(item);
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return placed;
}
