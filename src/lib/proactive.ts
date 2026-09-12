"use client";
// Proactive engine: scans the DB and raises notifications the student can act on in one tap.
// Each rule uses a dedupeKey so it fires once per period (per month for bills, once per exam, etc).

import { getDB, update, uid, type AppNotification } from "./db";
import { addDaysISO, daysBetween, fmtDate, isoDate, monthKey, relativeDay } from "./date";
import { expandEvents } from "./calendar";
import { financeSnapshot, money, obligationStatus } from "./tools";

type Draft = Omit<AppNotification, "id" | "createdAt" | "read">;

function candidates(): Draft[] {
  const db = getDB();
  const today = isoDate();
  const month = monthKey();
  const out: Draft[] = [];

  // 1 · Recurring bills — "Did you pay rent?"
  for (const o of db.obligations.filter((x) => x.active)) {
    const s = obligationStatus(o, today);
    if (s.paid || (o.snoozedUntil && o.snoozedUntil > today)) continue;
    const lastMonth = o.lastPaidPeriod && o.lastPaidPeriod < month;
    if (s.days <= 0) {
      out.push({
        kind: "obligation",
        dedupeKey: `ob:${o.id}:${month}:due`,
        title: `Did you pay ${o.title.toLowerCase()} this month?`,
        body: `${lastMonth ? `You paid ${o.title} (${money(o.amount)}) last month. ` : ""}It was due ${s.days === 0 ? "today" : `on ${fmtDate(s.due)}`}. Want me to add it to your expenses?`,
        actions: [
          { label: `Yes, add ${money(o.amount)}`, primary: true, action: { type: "payObligation", obligationId: o.id } },
          { label: "Not yet · remind me", action: { type: "snoozeObligation", obligationId: o.id, days: 2 } },
        ],
      });
    } else if (s.days <= 3) {
      out.push({
        kind: "obligation",
        dedupeKey: `ob:${o.id}:${month}:soon`,
        title: `${o.title} is due ${relativeDay(s.due)}`,
        body: `${money(o.amount)} · I'll log it the moment you tell me it's paid.`,
        actions: [
          { label: "Mark paid", primary: true, action: { type: "payObligation", obligationId: o.id } },
          { label: "Remind me later", action: { type: "snoozeObligation", obligationId: o.id, days: Math.max(1, s.days) } },
        ],
      });
    }
  }

  const upcoming = expandEvents(db, today, addDaysISO(today, 14));

  // 2 · Exams without a study plan
  for (const e of upcoming.filter((x) => x.type === "exam" && !x.virtual)) {
    const days = daysBetween(today, e.date);
    if (days < 2 || days > 12 || db.studyPlans.some((p) => p.examEventId === e.baseId)) continue;
    out.push({
      kind: "study",
      dedupeKey: `plan:${e.baseId}`,
      title: `${e.title} ${relativeDay(e.date)} — no study plan yet`,
      body: `I can spread ${Math.min(4, days - 1)} review sessions across your free time before it, each linked to the right notes.`,
      actions: [
        { label: "Build study plan", primary: true, action: { type: "createStudyPlan", examEventId: e.baseId } },
        { label: "View calendar", action: { type: "navigate", href: "/calendar" } },
      ],
    });
  }

  // 3 · Deadlines within 3 days
  for (const e of upcoming.filter((x) => x.type === "deadline")) {
    const days = daysBetween(today, e.date);
    if (days < 0 || days > 3) continue;
    out.push({
      kind: "calendar",
      dedupeKey: `due:${e.baseId}:${e.date}`,
      title: `${e.title.replace(/ due$/, "")} is due ${relativeDay(e.date)}`,
      body: e.notes ? e.notes : "Block some focus time so it doesn't sneak up on you.",
      actions: [
        { label: "Find focus time", primary: true, action: { type: "askAgent", prompt: `When am I free ${days <= 1 ? "today" : "tomorrow"} for 2 hours?` } },
        { label: "Open calendar", action: { type: "navigate", href: "/calendar" } },
      ],
    });
  }

  // 4 · Budgets running hot
  const snap = financeSnapshot(month);
  for (const b of snap.overBudget) {
    const pct = Math.round((b.spent / b.limit) * 100);
    out.push({
      kind: "finance",
      dedupeKey: `budget:${b.category}:${month}:${pct >= 100 ? "over" : "near"}`,
      title: `${b.category} is at ${pct}% of budget`,
      body: `${money(b.spent)} of ${money(b.limit)} with ${daysBetween(today, isoDate(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)))} days left this month.`,
      actions: [{ label: "See spending", primary: true, action: { type: "navigate", href: "/finance" } }],
    });
  }

  // 5 · Quiz nudge before an exam (one at a time)
  const exam = upcoming.find((x) => x.type === "exam" && daysBetween(today, x.date) <= 7 && x.courseId);
  if (exam) {
    const stale = db.lectures
      .filter((l) => l.courseId === exam.courseId && l.questions.length && !(db.quizStats[l.id]?.lastAt > Date.now() - 3 * 86400000))
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (stale)
      out.push({
        kind: "study",
        dedupeKey: `quiz:${stale.id}:${exam.baseId}`,
        title: `Quick check: ${stale.title}`,
        body: `${exam.title} is ${relativeDay(exam.date)} and you haven't practised this one recently. ${stale.questions.length} questions, about ${Math.max(2, stale.questions.length)} minutes.`,
        actions: [{ label: "Quiz me", primary: true, action: { type: "navigate", href: `/study?lecture=${stale.id}&tab=questions` } }],
      });
  }

  // 6 · Evening preview of tomorrow
  if (new Date().getHours() >= 18) {
    const tmr = addDaysISO(today, 1);
    const list = upcoming.filter((x) => x.date === tmr && x.type !== "finance");
    if (list.length)
      out.push({
        kind: "calendar",
        dedupeKey: `tomorrow:${tmr}`,
        title: `Tomorrow: ${list.length} thing${list.length === 1 ? "" : "s"} on your calendar`,
        body: list.slice(0, 3).map((e) => `${e.start ? e.start + " " : ""}${e.title}`).join(" · "),
        actions: [{ label: "Open calendar", primary: true, action: { type: "navigate", href: "/calendar" } }],
      });
  }
  return out;
}

/** Add any new proactive notifications. Returns the ones added (for toasts). */
export function runProactive(): AppNotification[] {
  const db = getDB();
  if (!db.settings.proactive) return [];
  const seen = new Set(db.notifications.map((n) => n.dedupeKey).filter(Boolean));
  const fresh = candidates().filter((c) => c.dedupeKey && !seen.has(c.dedupeKey));
  if (!fresh.length) return [];
  const now = Date.now();
  const added: AppNotification[] = fresh.map((f, i) => ({ ...f, id: uid("ntf"), createdAt: now - i, read: false }));
  update((d) => {
    d.notifications.unshift(...added);
    d.notifications = d.notifications.slice(0, 80);
  });
  return added;
}
