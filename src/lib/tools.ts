"use client";
// Shared tool registry — every agent (chat router, lecture pipeline, proactive engine, UI quick-actions)
// mutates data through these, so behaviour and side effects stay identical everywhere.

import {
  getDB, update, uid, searchNotes,
  type AgentId, type Attachment, type CalendarEvent, type FinanceTx, type Lecture, type Obligation, type Question, type StudyPlan,
} from "./db";
import { addDaysISO, daysBetween, fmtDate, fmtTime, isoDate, minutesToTime, monthKey, parseISODate, relativeDay, timeToMinutes } from "./date";
import { expandEvents, compareOcc } from "./calendar";
import { buildLocalQuestions, categorize, looksRecurring } from "./nlp";
import { generateJSON, llmAvailable } from "./gemini";

export type ToolResult = { ok: boolean; summary: string; data?: unknown; attachment?: Attachment; undo?: () => void };
export type ToolDef = {
  name: string;
  agents: AgentId[];
  label: string; // human label for the step chip
  description: string;
  params: string; // compact signature for the LLM prompt
  run: (args: Record<string, unknown>) => Promise<ToolResult> | ToolResult;
};

const S = (v: unknown) => (v == null ? "" : String(v)).trim();
const N = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

export function money(n: number, currency = getDB().settings.currency || "USD") {
  return n.toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 });
}

function words(q: string) {
  return q.toLowerCase().split(/[^a-z0-9$.]+/).filter((w) => w.length > 1 && !/^(the|my|a|an|to|for|on|of|and|remove|delete|cancel|expense|transaction|event|that|this|last|please)$/.test(w));
}
function fuzzyScore(hay: string, q: string) {
  const h = hay.toLowerCase();
  return words(q).reduce((s, w) => s + (h.includes(w) ? w.length : 0), 0);
}

// ─── Finance ────────────────────────────────────────────────────────────────

export function financeSnapshot(month = monthKey()) {
  const db = getDB();
  const tx = db.financeTx;
  const balance = tx.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
  const inMonth = tx.filter((t) => t.date.startsWith(month));
  const spent = inMonth.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const income = inMonth.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const byCat = new Map<string, number>();
  for (const t of inMonth) if (t.type === "expense") byCat.set(t.category || "Other", (byCat.get(t.category || "Other") ?? 0) + t.amount);
  const categories = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const overBudget = db.budgets.map((b) => ({ ...b, spent: byCat.get(b.category) ?? 0 })).filter((b) => b.spent > b.limit * 0.9);
  return { balance, spent, income, net: income - spent, categories, overBudget, month };
}

export function obligationStatus(o: Obligation, today = isoDate()) {
  const period = today.slice(0, 7);
  const [y, m] = period.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const due = isoDate(new Date(y, m - 1, Math.min(o.dueDay, last)));
  const paid = (o.lastPaidPeriod ?? "") >= period;
  const days = daysBetween(today, due);
  return { paid, due, days, overdue: !paid && days < 0, soon: !paid && days >= 0 && days <= 5 };
}

function learnObligation(t: FinanceTx): Obligation | null {
  const db = getDB();
  const title = t.description || t.category || "Bill";
  if (db.obligations.some((o) => o.title.toLowerCase() === title.toLowerCase() || (o.category === t.category && Math.abs(o.amount - t.amount) < 1))) return null;
  const o: Obligation = { id: uid("ob"), title, amount: t.amount, category: t.category || "Other", cadence: "monthly", dueDay: Math.min(28, parseISODate(t.date).getDate()), lastPaidPeriod: t.date.slice(0, 7), active: true, learnedFrom: "agent" };
  update((d) => {
    d.obligations.push(o);
  });
  return o;
}

export function payObligation(id: string, date = isoDate()): FinanceTx | null {
  const o = getDB().obligations.find((x) => x.id === id);
  if (!o) return null;
  const t: FinanceTx = { id: uid("tx"), amount: o.amount, type: "expense", category: o.category, description: o.title, date, obligationId: o.id, createdBy: "agent" };
  update((d) => {
    d.financeTx.push(t);
    const ob = d.obligations.find((x) => x.id === id);
    if (ob) {
      ob.lastPaidPeriod = date.slice(0, 7);
      ob.snoozedUntil = undefined;
    }
    for (const n of d.notifications) {
      if (n.dedupeKey?.startsWith(`ob:${id}:${date.slice(0, 7)}`) && !n.resolved) {
        n.resolved = `Paid · ${money(o.amount)} added`;
        n.read = true;
      }
    }
  });
  return t;
}

function findTx(args: Record<string, unknown>): FinanceTx | undefined {
  const db = getDB();
  if (args.id) return db.financeTx.find((t) => t.id === args.id);
  const q = S(args.query);
  const amt = N(args.amount);
  const cands = [...db.financeTx]
    .filter((t) => (Number.isFinite(amt) ? Math.abs(t.amount - amt) < 0.01 : true))
    .filter((t) => (args.date ? t.date === args.date : true))
    .map((t) => ({ t, s: (q ? fuzzyScore(`${t.description} ${t.category}`, q) : 1) + (Number.isFinite(amt) ? 5 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.t.date.localeCompare(a.t.date) || b.t.id.localeCompare(a.t.id));
  return cands[0]?.t;
}

// ─── Calendar ───────────────────────────────────────────────────────────────

function findEvent(args: Record<string, unknown>): CalendarEvent | undefined {
  const db = getDB();
  if (args.id) return db.calendarEvents.find((e) => e.id === String(args.id).split("@")[0]);
  const q = S(args.query || args.title);
  if (!q) return undefined;
  const today = isoDate();
  return db.calendarEvents
    .map((e) => ({ e, s: fuzzyScore(e.title, q) + (args.date && e.date === args.date ? 6 : 0) + (e.date >= today ? 1 : 0) }))
    .filter((x) => x.s > 1)
    .sort((a, b) => b.s - a.s || a.e.date.localeCompare(b.e.date))[0]?.e;
}

/** Free slots on a day between 08:00 and 22:00 that fit `duration` minutes. */
export function freeSlots(date: string, duration = 60): string[] {
  const occ = expandEvents(getDB(), date, date).filter((e) => e.start);
  const busy = occ.map((e) => [timeToMinutes(e.start), e.end ? timeToMinutes(e.end) : timeToMinutes(e.start) + 60]).sort((a, b) => a[0] - b[0]);
  const slots: string[] = [];
  const now = new Date();
  const earliest = date === isoDate(now) ? Math.ceil((now.getHours() * 60 + now.getMinutes() + 30) / 30) * 30 : 8 * 60;
  for (let t = Math.max(8 * 60, earliest); t + duration <= 22 * 60; t += 30) {
    if (!busy.some(([s, e]) => t < e && t + duration > s)) slots.push(minutesToTime(t));
  }
  return slots;
}

function pickStudySlot(date: string, duration: number) {
  const slots = freeSlots(date, duration);
  for (const pref of ["16:00", "18:00", "14:00", "19:30", "10:00", "20:00"]) if (slots.includes(pref)) return pref;
  return slots[Math.floor(slots.length / 2)];
}

export function createStudyPlanFor(examId: string): StudyPlan | null {
  const db = getDB();
  const exam = db.calendarEvents.find((e) => e.id === examId);
  if (!exam) return null;
  const existing = db.studyPlans.find((p) => p.examEventId === examId);
  if (existing) return existing;
  const now = isoDate();
  const untilExam = daysBetween(now, exam.date);
  if (untilExam < 1) return null;
  // Plan inside the final two weeks before the exam (spaced review, not a semester-long schedule).
  const today = untilExam > 14 ? addDaysISO(now, untilExam - 14) : now;
  const daysLeft = daysBetween(today, exam.date);
  const lectures = db.lectures.filter((l) => l.courseId === exam.courseId).sort((a, b) => a.date.localeCompare(b.date));
  const n = Math.max(1, Math.min(4, daysLeft - (daysLeft > 2 ? 1 : 0), lectures.length + 1));
  const planId = uid("plan");
  const sessions: StudyPlan["sessions"] = [];
  const newEvents: CalendarEvent[] = [];
  const per = Math.max(1, Math.ceil(lectures.length / Math.max(1, n - 1)));
  for (let i = 0; i < n; i++) {
    const isMock = i === n - 1 && n > 1;
    // Spread sessions from tomorrow up to the day before the exam.
    const offset = n === 1 ? Math.max(0, daysLeft - 1) : Math.round(1 + (i * (daysLeft - 2)) / (n - 1));
    const date = addDaysISO(today, Math.min(daysLeft - 1, Math.max(daysLeft > 1 ? 1 : 0, offset)));
    const group = isMock ? lectures : lectures.slice(i * per, (i + 1) * per);
    const focus = isMock ? "Mock exam & weak spots" : group.map((l) => l.title).join(", ") || "Review notes";
    const duration = isMock ? 90 : 60;
    const start = pickStudySlot(date, duration) ?? "18:00";
    const ev: CalendarEvent = {
      id: uid("evt"), title: `${isMock ? "Mock exam" : "Review"}: ${isMock ? exam.title.replace(/^\w+\d+\s*/, "") : focus}`, date, start,
      end: minutesToTime(timeToMinutes(start) + duration), type: "study", courseId: exam.courseId, studyPlanId: planId, createdBy: "agent",
      notes: `Part of your ${exam.title} plan.`,
    };
    newEvents.push(ev);
    sessions.push({ eventId: ev.id, focus, lectureIds: group.map((l) => l.id) });
  }
  const plan: StudyPlan = { id: planId, courseId: exam.courseId ?? "", examEventId: exam.id, title: `${exam.title} plan`, createdAt: Date.now(), sessions };
  update((d) => {
    d.calendarEvents.push(...newEvents);
    d.studyPlans.push(plan);
    for (const nt of d.notifications) {
      if (nt.dedupeKey === `plan:${exam.id}` && !nt.resolved) {
        nt.resolved = `Plan created · ${sessions.length} sessions`;
        nt.read = true;
      }
    }
  });
  return plan;
}

// ─── Study ──────────────────────────────────────────────────────────────────

export function findLecture(args: Record<string, unknown>): Lecture | undefined {
  const db = getDB();
  if (args.lectureId) {
    const l = db.lectures.find((x) => x.id === args.lectureId);
    if (l) return l;
  }
  const q = S(args.query || args.topic || args.lectureId);
  if (q) {
    const hit = searchNotes(q).filter((l) => !args.courseId || l.courseId === args.courseId)[0];
    if (hit) return hit;
    const c = db.courses.find((x) => q.toLowerCase().includes(x.code.toLowerCase()) || q.toLowerCase().includes(x.name.toLowerCase()));
    if (c) return [...db.lectures].filter((l) => l.courseId === c.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  }
  if (args.courseId) return [...db.lectures].filter((l) => l.courseId === args.courseId).sort((a, b) => b.date.localeCompare(a.date))[0];
  return [...db.lectures].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))[0];
}

export async function generateQuestionsFor(lec: Lecture, count: number): Promise<Question[]> {
  const db = getDB();
  if (llmAvailable()) {
    try {
      const existing = lec.questions.map((q) => q.question).join("\n");
      const r = await generateJSON<{ questions: { question: string; options: string[]; answerIndex: number; explanation?: string }[] }>(
        `Write ${count} NEW multiple-choice practice questions for a university student from these lecture notes. Avoid repeating existing questions. Each has exactly 4 options, one correct. Vary difficulty (recall, application, reasoning).\n\nLecture: ${lec.title}\nNotes:\n${lec.notes}\n\nTranscript excerpt:\n${lec.transcript.slice(0, 3000)}\n\nExisting questions:\n${existing || "(none)"}\n\nRespond ONLY with JSON: {"questions":[{"question":string,"options":[string,string,string,string],"answerIndex":0-3,"explanation":string}]}`
      );
      const qs = (r.questions ?? []).filter((q) => q.question && q.options?.length === 4 && q.answerIndex >= 0 && q.answerIndex < 4);
      if (qs.length) return qs.map((q) => ({ ...q, id: uid("q") }));
    } catch (e) {
      console.warn("LLM question generation failed, using local", e);
    }
  }
  const pool = db.lectures.filter((l) => l.id !== lec.id).sort((a, b) => Number(b.courseId === lec.courseId) - Number(a.courseId === lec.courseId)).flatMap((l) => l.keyTerms ?? []);
  const fresh = buildLocalQuestions(lec.keyTerms ?? [], lec.transcript, pool, count + lec.questions.length, Date.now());
  return fresh.filter((q) => !lec.questions.some((e) => e.question === q.question)).slice(0, count);
}

export function stripMd(md: string) {
  return md.replace(/^#+\s*/gm, "").replace(/\*\*|__|`/g, "").replace(/^\s*[-*]\s+/gm, "");
}

// ─── Registry ───────────────────────────────────────────────────────────────

export const TOOLS: ToolDef[] = [
  // Finance
  {
    name: "addTransaction", agents: ["finance"], label: "Record transaction",
    description: "Record an expense or income. Set recurring=true for bills that repeat monthly (rent, subscriptions) so the agent remembers and checks in next month.",
    params: "{amount:number, type:'expense'|'income', category?:string, description?:string, date?:'YYYY-MM-DD', recurring?:boolean}",
    run: (a) => {
      const amount = N(a.amount);
      if (!Number.isFinite(amount) || amount <= 0) return { ok: false, summary: "I need a positive amount to record that." };
      const type = a.type === "income" ? "income" : "expense";
      const description = S(a.description) || (type === "income" ? "Income" : "Expense");
      const t: FinanceTx = { id: uid("tx"), amount: Math.round(amount * 100) / 100, type, category: S(a.category) || categorize(description, type), description, date: S(a.date) || isoDate(), createdBy: "agent" };
      // Paying something we already track as an obligation marks it paid for the period.
      const ob = type === "expense" ? getDB().obligations.find((o) => o.active && (description.toLowerCase().includes(o.title.toLowerCase()) || o.title.toLowerCase().includes(description.toLowerCase()))) : undefined;
      if (ob) t.obligationId = ob.id;
      update((d) => {
        d.financeTx.push(t);
        if (ob) {
          const o = d.obligations.find((x) => x.id === ob.id)!;
          if ((o.lastPaidPeriod ?? "") < t.date.slice(0, 7)) o.lastPaidPeriod = t.date.slice(0, 7);
          for (const n of d.notifications) {
            if (n.dedupeKey?.startsWith(`ob:${ob.id}:${t.date.slice(0, 7)}`) && !n.resolved) {
              n.resolved = "Paid";
              n.read = true;
            }
          }
        }
      });
      const learned = type === "expense" && !ob && (a.recurring === true || looksRecurring(description)) ? learnObligation(t) : null;
      return {
        ok: true,
        summary: `${type === "income" ? "Added income" : "Logged expense"} ${money(t.amount)} · ${t.category}${ob ? ` · marked ${ob.title} paid` : ""}${learned ? ` · remembering ${learned.title} monthly` : ""}`,
        data: { tx: t, learnedObligation: learned, paidObligation: ob?.title },
        attachment: { kind: "tx", ids: [t.id] },
        undo: () => update((d) => {
          d.financeTx = d.financeTx.filter((x) => x.id !== t.id);
          if (learned) d.obligations = d.obligations.filter((o) => o.id !== learned.id);
        }),
      };
    },
  },
  {
    name: "removeTransaction", agents: ["finance"], label: "Remove transaction",
    description: "Delete a transaction by id, or the best match for a description/amount.",
    params: "{id?:string, query?:string, amount?:number, date?:'YYYY-MM-DD'}",
    run: (a) => {
      const t = findTx(a);
      if (!t) return { ok: false, summary: "I couldn't find a matching transaction." };
      update((d) => {
        d.financeTx = d.financeTx.filter((x) => x.id !== t.id);
      });
      return { ok: true, summary: `Removed ${t.description ?? t.category} (${money(t.amount)}, ${fmtDate(t.date)})`, data: t, undo: () => update((d) => void d.financeTx.push(t)) };
    },
  },
  {
    name: "listTransactions", agents: ["finance", "planner"], label: "Look up transactions",
    description: "List transactions filtered by month (YYYY-MM), category, type or text query.",
    params: "{month?:'YYYY-MM', category?:string, type?:'expense'|'income', query?:string, limit?:number}",
    run: (a) => {
      let list = [...getDB().financeTx];
      if (a.month) list = list.filter((t) => t.date.startsWith(S(a.month)));
      if (a.category) list = list.filter((t) => (t.category ?? "").toLowerCase() === S(a.category).toLowerCase());
      if (a.type) list = list.filter((t) => t.type === a.type);
      if (a.query) list = list.filter((t) => fuzzyScore(`${t.description} ${t.category}`, S(a.query)) > 0);
      list.sort((x, y) => y.date.localeCompare(x.date));
      const total = list.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
      const shown = list.slice(0, Math.min(12, N(a.limit) || 8));
      return {
        ok: true,
        summary: `${list.length} transaction${list.length === 1 ? "" : "s"} · net ${money(total)}`,
        data: { count: list.length, total, items: shown.map((t) => ({ id: t.id, date: t.date, amount: t.amount, type: t.type, category: t.category, description: t.description })) },
        attachment: shown.length ? { kind: "tx", ids: shown.map((t) => t.id) } : undefined,
      };
    },
  },
  {
    name: "getBalance", agents: ["finance", "planner"], label: "Check balance",
    description: "Current balance plus this month's spending, income, top categories and budgets near their limit.",
    params: "{month?:'YYYY-MM'}",
    run: (a) => {
      const s = financeSnapshot(S(a.month) || monthKey());
      return { ok: true, summary: `Balance ${money(s.balance)} · spent ${money(s.spent)} this month`, data: s, attachment: { kind: "balance" } };
    },
  },
  {
    name: "setBudget", agents: ["finance"], label: "Set budget",
    description: "Set a monthly spending limit for a category.",
    params: "{category:string, limit:number}",
    run: (a) => {
      const limit = N(a.limit);
      const category = S(a.category);
      if (!category || !Number.isFinite(limit)) return { ok: false, summary: "I need a category and a limit." };
      const cat = category[0].toUpperCase() + category.slice(1).toLowerCase();
      update((d) => {
        const b = d.budgets.find((x) => x.category.toLowerCase() === cat.toLowerCase());
        if (b) b.limit = limit;
        else d.budgets.push({ category: cat, limit });
      });
      return { ok: true, summary: `${cat} budget set to ${money(limit)}/month`, attachment: { kind: "balance" } };
    },
  },
  {
    name: "listObligations", agents: ["finance", "planner"], label: "Check recurring bills",
    description: "Recurring bills the agent remembers, with paid/due status for this month.",
    params: "{}",
    run: () => {
      const obs = getDB().obligations.filter((o) => o.active);
      const data = obs.map((o) => ({ id: o.id, title: o.title, amount: o.amount, ...obligationStatus(o) }));
      const due = data.filter((d) => !d.paid);
      return { ok: true, summary: `${obs.length} recurring bill${obs.length === 1 ? "" : "s"} · ${due.length} unpaid this month`, data, attachment: { kind: "obligations", ids: obs.map((o) => o.id) } };
    },
  },
  {
    name: "addObligation", agents: ["finance"], label: "Remember recurring bill",
    description: "Remember a recurring monthly bill so the agent can check in each month.",
    params: "{title:string, amount:number, category?:string, dueDay?:number}",
    run: (a) => {
      const amount = N(a.amount);
      const title = S(a.title);
      if (!title || !Number.isFinite(amount)) return { ok: false, summary: "I need a name and amount for the bill." };
      const o: Obligation = { id: uid("ob"), title: title[0].toUpperCase() + title.slice(1), amount, category: S(a.category) || categorize(title, "expense"), cadence: "monthly", dueDay: Math.min(28, Math.max(1, N(a.dueDay) || 1)), active: true, learnedFrom: "user" };
      update((d) => void d.obligations.push(o));
      return { ok: true, summary: `I'll remember ${o.title} (${money(amount)}) — due on day ${o.dueDay} each month`, data: o, attachment: { kind: "obligations", ids: [o.id] }, undo: () => update((d) => void (d.obligations = d.obligations.filter((x) => x.id !== o.id))) };
    },
  },
  {
    name: "markObligationPaid", agents: ["finance"], label: "Mark bill paid",
    description: "Mark a remembered recurring bill as paid this month and log the expense.",
    params: "{id?:string, title?:string}",
    run: (a) => {
      const db = getDB();
      const o = db.obligations.find((x) => x.id === a.id) ?? db.obligations.find((x) => fuzzyScore(x.title, S(a.title || a.query)) > 0);
      if (!o) return { ok: false, summary: "I don't have a bill by that name yet." };
      if (obligationStatus(o).paid) return { ok: true, summary: `${o.title} is already marked paid this month`, data: o, attachment: { kind: "obligations", ids: [o.id] } };
      const t = payObligation(o.id)!;
      return { ok: true, summary: `${o.title} paid · ${money(o.amount)} logged`, data: t, attachment: { kind: "tx", ids: [t.id] }, undo: () => update((d) => {
        d.financeTx = d.financeTx.filter((x) => x.id !== t.id);
        const ob = d.obligations.find((x) => x.id === o.id);
        if (ob) ob.lastPaidPeriod = o.lastPaidPeriod;
      }) };
    },
  },

  // Calendar
  {
    name: "listEvents", agents: ["calendar", "planner"], label: "Read calendar",
    description: "List events (classes, exams, deadlines, study sessions, bills) between two dates, optionally filtered.",
    params: "{from?:'YYYY-MM-DD', to?:'YYYY-MM-DD', type?:string, query?:string}",
    run: (a) => {
      const from = S(a.from) || isoDate();
      const to = S(a.to) || addDaysISO(from, 7);
      let occ = expandEvents(getDB(), from, to);
      if (a.type) occ = occ.filter((e) => e.type === a.type);
      if (a.query) occ = occ.filter((e) => fuzzyScore(e.title, S(a.query)) > 0);
      return {
        ok: true,
        summary: `${occ.length} event${occ.length === 1 ? "" : "s"} ${from === to ? relativeDay(from) : `${fmtDate(from)} – ${fmtDate(to)}`}`,
        data: occ.slice(0, 25).map((e) => ({ id: e.baseId, title: e.title, date: e.date, start: e.start, end: e.end, type: e.type })),
        attachment: occ.length ? { kind: "events", ids: occ.filter((e) => !e.virtual).slice(0, 8).map((e) => e.id) } : undefined,
      };
    },
  },
  {
    name: "nextDeadlines", agents: ["calendar", "planner", "study"], label: "Find upcoming deadlines",
    description: "Upcoming exams and deadlines within N days (default 21).",
    params: "{days?:number, type?:'exam'|'deadline'}",
    run: (a) => {
      const from = isoDate();
      const list = expandEvents(getDB(), from, addDaysISO(from, N(a.days) || 21))
        .filter((e) => (a.type ? e.type === a.type : e.type === "exam" || e.type === "deadline"));
      return {
        ok: true,
        summary: list.length ? `${list.length} upcoming · next: ${list[0].title} ${relativeDay(list[0].date)}` : "Nothing due soon",
        data: list.map((e) => ({ id: e.baseId, title: e.title, date: e.date, start: e.start, type: e.type, inDays: daysBetween(from, e.date), hasPlan: getDB().studyPlans.some((p) => p.examEventId === e.baseId) })),
        attachment: list.length ? { kind: "events", ids: list.map((e) => e.id) } : undefined,
      };
    },
  },
  {
    name: "createEvent", agents: ["calendar", "planner", "lecture"], label: "Add to calendar",
    description: "Create a calendar event. type: exam|deadline|class|study|event|personal. Omit start for all-day.",
    params: "{title:string, date:'YYYY-MM-DD', start?:'HH:MM', end?:'HH:MM', type?:string, courseId?:string, location?:string, notes?:string}",
    run: (a) => {
      const title = S(a.title);
      const date = S(a.date);
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, summary: "I need a title and a date for the event." };
      const dup = getDB().calendarEvents.find((e) => e.date === date && e.title.toLowerCase() === title.toLowerCase());
      if (dup) return { ok: true, summary: `Already on your calendar: ${dup.title} ${relativeDay(date)}`, attachment: { kind: "events", ids: [dup.id] } };
      const start = S(a.start) || undefined;
      const e: CalendarEvent = {
        id: uid("evt"), title, date, start, end: S(a.end) || (start ? minutesToTime(timeToMinutes(start) + 60) : undefined),
        type: S(a.type) || "event", courseId: S(a.courseId) || undefined, location: S(a.location) || undefined, notes: S(a.notes) || undefined,
        sourceLectureId: S(a.sourceLectureId) || undefined, createdBy: "agent",
      };
      update((d) => void d.calendarEvents.push(e));
      return { ok: true, summary: `Added “${title}” · ${fmtDate(date, { weekday: "short", month: "short", day: "numeric" })}${start ? ` at ${fmtTime(start)}` : ""}`, data: e, attachment: { kind: "events", ids: [e.id] }, undo: () => update((d) => void (d.calendarEvents = d.calendarEvents.filter((x) => x.id !== e.id))) };
    },
  },
  {
    name: "updateEvent", agents: ["calendar", "planner"], label: "Reschedule event",
    description: "Change an event's title/date/time. Identify it by id or query.",
    params: "{id?:string, query?:string, title?:string, date?:'YYYY-MM-DD', start?:'HH:MM', end?:'HH:MM', type?:string}",
    run: (a) => {
      const e = findEvent({ id: a.id, query: a.query });
      if (!e) return { ok: false, summary: "I couldn't find that event." };
      const before = { ...e };
      const patch: Partial<CalendarEvent> = {};
      if (a.title) patch.title = S(a.title);
      if (a.date) patch.date = S(a.date);
      if (a.start) {
        patch.start = S(a.start);
        const dur = e.start && e.end ? timeToMinutes(e.end) - timeToMinutes(e.start) : 60;
        patch.end = S(a.end) || minutesToTime(timeToMinutes(patch.start) + dur);
      }
      if (a.type) patch.type = S(a.type);
      update((d) => {
        const i = d.calendarEvents.findIndex((x) => x.id === e.id);
        if (i >= 0) d.calendarEvents[i] = { ...d.calendarEvents[i], ...patch };
      });
      const after = { ...e, ...patch };
      return { ok: true, summary: `Moved “${after.title}” to ${fmtDate(after.date, { weekday: "short", month: "short", day: "numeric" })}${after.start ? ` ${fmtTime(after.start)}` : ""}`, attachment: { kind: "events", ids: [e.id] }, undo: () => update((d) => {
        const i = d.calendarEvents.findIndex((x) => x.id === e.id);
        if (i >= 0) d.calendarEvents[i] = before;
      }) };
    },
  },
  {
    name: "deleteEvent", agents: ["calendar", "planner"], label: "Remove event",
    description: "Delete an event by id or best title match.",
    params: "{id?:string, query?:string, date?:'YYYY-MM-DD'}",
    run: (a) => {
      const e = findEvent(a);
      if (!e) return { ok: false, summary: "I couldn't find that event." };
      update((d) => void (d.calendarEvents = d.calendarEvents.filter((x) => x.id !== e.id)));
      return { ok: true, summary: `Removed “${e.title}”${e.repeat ? " (whole series)" : ""}`, data: e, undo: () => update((d) => void d.calendarEvents.push(e)) };
    },
  },
  {
    name: "findFreeTime", agents: ["calendar", "planner", "study"], label: "Find free time",
    description: "Find open slots on a date for a given duration in minutes.",
    params: "{date?:'YYYY-MM-DD', duration?:number}",
    run: (a) => {
      const date = S(a.date) || isoDate();
      const slots = freeSlots(date, N(a.duration) || 60);
      return { ok: true, summary: slots.length ? `${slots.length} open slots ${relativeDay(date)}` : `No free ${N(a.duration) || 60}-min slots ${relativeDay(date)}`, data: { date, slots: slots.slice(0, 12) } };
    },
  },

  // Study
  {
    name: "listCourses", agents: ["study", "planner"], label: "List courses",
    description: "Courses with their week/chapter folder structure and lecture counts.",
    params: "{}",
    run: () => {
      const db = getDB();
      return { ok: true, summary: `${db.courses.length} courses`, data: db.courses.map((c) => ({ id: c.id, code: c.code, name: c.name, weeks: c.weeks.map((w) => ({ title: w.title, chapters: w.chapters.map((ch) => ch.title) })), lectures: db.lectures.filter((l) => l.courseId === c.id).length })) };
    },
  },
  {
    name: "listLectures", agents: ["study"], label: "List lectures",
    description: "Lectures, optionally for one course.",
    params: "{courseId?:string}",
    run: (a) => {
      const list = getDB().lectures.filter((l) => !a.courseId || l.courseId === a.courseId).sort((x, y) => y.date.localeCompare(x.date));
      return { ok: true, summary: `${list.length} lecture${list.length === 1 ? "" : "s"}`, data: list.map((l) => ({ id: l.id, title: l.title, courseId: l.courseId, date: l.date, questions: l.questions.length })), attachment: list.length ? { kind: "lectures", ids: list.slice(0, 6).map((l) => l.id) } : undefined };
    },
  },
  {
    name: "getNotes", agents: ["study", "planner"], label: "Open lecture notes",
    description: "Fetch the notes for one lecture (by id or topic query) — only what is needed.",
    params: "{lectureId?:string, query?:string}",
    run: (a) => {
      const l = findLecture(a);
      if (!l) return { ok: false, summary: "No lecture matches that." };
      return { ok: true, summary: `Read notes · ${l.title}`, data: { id: l.id, title: l.title, courseId: l.courseId, date: l.date, notes: l.notes, keyTerms: l.keyTerms }, attachment: { kind: "lectures", ids: [l.id] } };
    },
  },
  {
    name: "searchNotes", agents: ["study", "planner"], label: "Search notes",
    description: "Keyword search across all lecture notes and transcripts.",
    params: "{query:string}",
    run: (a) => {
      const hits = searchNotes(S(a.query)).slice(0, 4);
      return { ok: true, summary: hits.length ? `${hits.length} matching lecture${hits.length === 1 ? "" : "s"}` : "No matches in your notes", data: hits.map((l) => ({ id: l.id, title: l.title, courseId: l.courseId, notes: stripMd(l.notes).slice(0, 1500) })), attachment: hits.length ? { kind: "lectures", ids: hits.map((l) => l.id) } : undefined };
    },
  },
  {
    name: "makeQuiz", agents: ["study"], label: "Build quiz",
    description: "Start an interactive quiz for a lecture (by id/topic) or course; generates questions if there aren't enough.",
    params: "{lectureId?:string, query?:string, courseId?:string, count?:number}",
    run: async (a) => {
      const l = findLecture(a);
      if (!l) return { ok: false, summary: "I couldn't find notes to quiz you on." };
      const count = Math.min(8, N(a.count) || 4);
      let qs = l.questions;
      if (qs.length < count) {
        const more = await generateQuestionsFor(l, count - qs.length);
        if (more.length) {
          update((d) => {
            const x = d.lectures.find((y) => y.id === l.id);
            if (x) x.questions.push(...more);
          });
          qs = [...qs, ...more];
        }
      }
      const pick = [...qs].sort(() => Math.random() - 0.5).slice(0, count);
      return { ok: true, summary: `${pick.length}-question quiz · ${l.title}`, data: { lectureId: l.id, title: l.title }, attachment: { kind: "quiz", lectureId: l.id, questionIds: pick.map((q) => q.id) } };
    },
  },
  {
    name: "generateQuestions", agents: ["study", "lecture"], label: "Write practice questions",
    description: "Generate and save new practice questions for a lecture.",
    params: "{lectureId?:string, query?:string, count?:number}",
    run: async (a) => {
      const l = findLecture(a);
      if (!l) return { ok: false, summary: "No lecture found." };
      const more = await generateQuestionsFor(l, Math.min(8, N(a.count) || 3));
      update((d) => {
        const x = d.lectures.find((y) => y.id === l.id);
        if (x) x.questions.push(...more);
      });
      return { ok: more.length > 0, summary: more.length ? `Added ${more.length} questions to ${l.title}` : "Couldn't write new questions", attachment: more.length ? { kind: "quiz", lectureId: l.id, questionIds: more.map((q) => q.id) } : undefined };
    },
  },
  {
    name: "createStudyPlan", agents: ["study", "planner", "calendar"], label: "Build study plan",
    description: "Create spaced study sessions on the calendar before an exam (by examEventId, or query/courseId to find the next exam).",
    params: "{examEventId?:string, query?:string, courseId?:string}",
    run: (a) => {
      const db = getDB();
      const today = isoDate();
      let exam = a.examEventId ? db.calendarEvents.find((e) => e.id === String(a.examEventId).split("@")[0]) : undefined;
      if (!exam) {
        const exams = db.calendarEvents.filter((e) => e.type === "exam" && e.date > today).sort(compareOcc);
        const q = S(a.query);
        exam = exams.find((e) => (a.courseId && e.courseId === a.courseId) || (q && fuzzyScore(`${e.title} ${e.courseId}`, q) > 2)) ?? exams[0];
      }
      if (!exam) return { ok: false, summary: "There's no upcoming exam to plan for." };
      const existed = db.studyPlans.some((p) => p.examEventId === exam!.id);
      const plan = createStudyPlanFor(exam.id);
      if (!plan) return { ok: false, summary: `${exam.title} is too close to schedule sessions.` };
      return { ok: true, summary: existed ? `You already have a plan for ${exam.title}` : `Planned ${plan.sessions.length} sessions before ${exam.title}`, data: plan, attachment: { kind: "plan", planId: plan.id } };
    },
  },
  {
    name: "addCourse", agents: ["study"], label: "Add course",
    description: "Create a new course folder.",
    params: "{code:string, name:string}",
    run: (a) => {
      const code = S(a.code).toUpperCase().replace(/\s+/g, "");
      const name = S(a.name);
      if (!code || !name) return { ok: false, summary: "I need a course code and name." };
      if (getDB().courses.some((c) => c.code === code)) return { ok: false, summary: `${code} already exists.` };
      const palette = ["#8B4513", "#3F6377", "#90402F", "#264B5F", "#7A2F1F", "#71838E"];
      update((d) => void d.courses.push({ id: code.toLowerCase(), code, name, color: palette[d.courses.length % palette.length], weeks: [] }));
      return { ok: true, summary: `Created course ${code}: ${name}` };
    },
  },
];

export const TOOL_MAP = Object.fromEntries(TOOLS.map((t) => [t.name, t]));

export async function executeTool(name: string, args: Record<string, unknown> = {}): Promise<ToolResult> {
  const t = TOOL_MAP[name];
  if (!t) return { ok: false, summary: `Unknown tool ${name}` };
  try {
    return await t.run(args ?? {});
  } catch (e) {
    return { ok: false, summary: `${t.label} failed: ${(e as Error).message}` };
  }
}

export function toolsFor(agent: AgentId) {
  return agent === "planner" ? TOOLS : TOOLS.filter((t) => t.agents.includes(agent));
}

