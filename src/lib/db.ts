"use client";

import { buildSeed } from "./seed";
import { isoDate } from "./date";

// ─── Types ──────────────────────────────────────────────────────────────────

export type Chapter = { id: string; title: string };
export type Week = { id: string; index: number; title: string; chapters: Chapter[] };
export type Course = { id: string; code: string; name: string; color: string; instructor?: string; weeks: Week[] };

export type Question = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
};
export type KeyTerm = { term: string; definition: string };

export type Lecture = {
  id: string;
  courseId: string;
  weekId?: string;
  chapterId?: string;
  title: string;
  date: string;
  transcript: string;
  notes: string; // markdown
  summary?: string;
  keyTerms?: KeyTerm[];
  questions: Question[];
  recordingId?: string;
  source?: "seed" | "recording" | "upload" | "manual";
  transcriptSource?: TranscriptSource;
  createdAt?: number;
};

export type TranscriptSource = "assemblyai" | "live" | "demo" | "manual";

export type Recording = {
  id: string;
  lectureId?: string;
  courseId: string;
  title: string;
  createdAt: number;
  durationSec: number;
  mime: string;
  size: number;
  peaks: number[]; // 0..1, ~64 buckets, for the waveform thumbnail
  status: "processing" | "ready" | "error";
  transcriptSource?: TranscriptSource;
  hasAudio: boolean; // false for demo/seed entries with no stored blob
  error?: string;
};

export type EventType = "exam" | "class" | "deadline" | "study" | "event" | "personal" | "finance";
export type CalendarEvent = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  start?: string; // HH:MM — absent = all-day
  end?: string;
  type: EventType | string;
  courseId?: string;
  notes?: string;
  location?: string;
  sourceLectureId?: string;
  studyPlanId?: string;
  repeat?: "weekly";
  until?: string;
  createdBy?: "agent" | "user" | "seed";
};

export type TxType = "income" | "expense";
export type FinanceTx = {
  id: string;
  amount: number;
  type: TxType | string;
  date: string;
  category?: string;
  description?: string;
  obligationId?: string;
  createdBy?: "agent" | "user" | "seed";
};

export type Obligation = {
  id: string;
  title: string;
  amount: number;
  category: string;
  cadence: "monthly";
  dueDay: number; // 1..28
  lastPaidPeriod?: string; // YYYY-MM
  snoozedUntil?: string; // YYYY-MM-DD
  active: boolean;
  learnedFrom?: "agent" | "user" | "seed";
};

export type Budget = { category: string; limit: number };

export type AgentId = "router" | "study" | "finance" | "calendar" | "planner" | "lecture";

export type ToolStep = { id: string; tool: string; label: string; args: Record<string, unknown>; ok: boolean; summary: string };

export type Attachment =
  | { kind: "tx"; ids: string[] }
  | { kind: "events"; ids: string[] }
  | { kind: "quiz"; lectureId: string; questionIds: string[] }
  | { kind: "balance" }
  | { kind: "plan"; planId: string }
  | { kind: "obligations"; ids: string[] }
  | { kind: "lectures"; ids: string[] };

export type ChatMessage = {
  id: string;
  role: "user" | "model";
  text: string;
  ts: number;
  agent?: AgentId;
  steps?: ToolStep[];
  attachments?: Attachment[];
  live?: boolean; // produced by the LLM (vs local engine)
};
export type ChatSession = { id: string; title: string; createdAt: number; updatedAt: number; messages: ChatMessage[] };

export type NotificationAction =
  | { type: "payObligation"; obligationId: string }
  | { type: "snoozeObligation"; obligationId: string; days: number }
  | { type: "createStudyPlan"; examEventId: string }
  | { type: "navigate"; href: string }
  | { type: "askAgent"; prompt: string }
  | { type: "dismiss" };

export type AppNotification = {
  id: string;
  kind: "obligation" | "study" | "calendar" | "finance" | "agent" | "lecture" | "system";
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  dismissed?: boolean;
  resolved?: string; // outcome label once an action was taken
  dedupeKey?: string;
  actions?: { label: string; primary?: boolean; action: NotificationAction }[];
};

export type StudyPlan = {
  id: string;
  courseId: string;
  examEventId: string;
  title: string;
  createdAt: number;
  sessions: { eventId: string; focus: string; lectureIds: string[] }[];
};

export type Settings = {
  currency: string;
  proactive: boolean;
  confirmDeletes: boolean;
  termStart: string;
  weekStartsOn: 0 | 1;
  geminiKey: string;
  geminiModel: string;
  assemblyKey: string;
  liveCaptions: boolean;
  questionsPerLecture: number;
  desktopNotifications: boolean;
};

export type QuizStat = { attempts: number; correct: number; lastAt: number };

export type DB = {
  version: number;
  user: { id: string; name: string; tier: string; email?: string; school?: string };
  settings: Settings;
  courses: Course[];
  lectures: Lecture[];
  recordings: Recording[];
  chatSessions: ChatSession[];
  calendarEvents: CalendarEvent[];
  financeTx: FinanceTx[];
  budgets: Budget[];
  obligations: Obligation[];
  notifications: AppNotification[];
  studyPlans: StudyPlan[];
  quizStats: Record<string, QuizStat>;
};

// ─── Store ──────────────────────────────────────────────────────────────────

export const DB_VERSION = 2;
const KEY = "basecamp:db";

let cache: DB | null = null;
let serverSnapshot: DB | null = null;
const listeners = new Set<() => void>();

function clone<T>(v: T): T {
  return typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

/** Fill any missing keys on an older/partial DB so new code never sees undefined collections. */
function normalize(raw: Partial<DB>): DB {
  const seed = buildSeed(new Date());
  return {
    ...seed,
    ...raw,
    settings: { ...seed.settings, ...(raw.settings ?? {}) },
    user: { ...seed.user, ...(raw.user ?? {}) },
    version: DB_VERSION,
  } as DB;
}

function load(): DB {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<DB>;
      // v1 DBs carried 2024-dated demo data with a different shape — reseed.
      if ((parsed.version ?? 1) >= DB_VERSION) return normalize(parsed);
    } catch {
      /* fall through to seed */
    }
  }
  const s = buildSeed(new Date());
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

function emit() {
  for (const l of listeners) l();
}

/** Seed snapshot used for SSR + the hydration render (can't see localStorage). */
export function getSeedDB(): DB {
  if (!serverSnapshot) serverSnapshot = buildSeed(new Date());
  return serverSnapshot;
}

export function getDB(): DB {
  if (typeof window === "undefined") return getSeedDB();
  if (!cache) cache = load();
  return cache;
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      emit();
    }
  });
}

/** Mutate a draft copy, persist, and notify every subscriber. */
export function update(mutator: (draft: DB) => void): DB {
  const draft = clone(getDB());
  mutator(draft);
  cache = draft;
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch (e) {
    console.warn("BaseCamp: could not persist DB", e);
  }
  emit();
  return draft;
}

export function saveDB(db: DB): void {
  update((d) => Object.assign(d, db));
}

export function resetDB(): DB {
  const s = buildSeed(new Date());
  cache = s;
  localStorage.setItem(KEY, JSON.stringify(s));
  emit();
  return s;
}

export function importDB(json: string): void {
  const parsed = JSON.parse(json) as Partial<DB>;
  if (!parsed.courses || !parsed.lectures) throw new Error("Not a BaseCamp export");
  const db = normalize(parsed);
  cache = db;
  localStorage.setItem(KEY, JSON.stringify(db));
  emit();
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ─── Helpers (kept compatible with the original API) ────────────────────────

export function getCourses(): Course[] {
  return getDB().courses;
}
export function getLectures(courseId?: string): Lecture[] {
  const db = getDB();
  return courseId ? db.lectures.filter((l) => l.courseId === courseId) : db.lectures;
}
export function getChapterNotes(lectureId: string): Lecture | undefined {
  return getDB().lectures.find((l) => l.id === lectureId);
}
export function getChapters(courseId: string): Chapter[] {
  const c = getDB().courses.find((x) => x.id === courseId);
  return c ? c.weeks.flatMap((w) => w.chapters) : [];
}
export function upsertLecture(lec: Lecture): void {
  update((db) => {
    const idx = db.lectures.findIndex((l) => l.id === lec.id);
    if (idx >= 0) db.lectures[idx] = lec;
    else db.lectures.push(lec);
  });
}
export function createEvent(e: CalendarEvent): void {
  update((db) => {
    db.calendarEvents.push(e);
  });
}
export function updateEvent(id: string, patch: Partial<CalendarEvent>): void {
  update((db) => {
    const idx = db.calendarEvents.findIndex((e) => e.id === id);
    if (idx >= 0) db.calendarEvents[idx] = { ...db.calendarEvents[idx], ...patch };
  });
}
export function deleteEvent(id: string): void {
  update((db) => {
    db.calendarEvents = db.calendarEvents.filter((e) => e.id !== id);
    for (const p of db.studyPlans) p.sessions = p.sessions.filter((s) => s.eventId !== id);
  });
}
export function addTransaction(tx: FinanceTx): void {
  update((db) => {
    db.financeTx.push(tx);
  });
}
export function deleteTransaction(id: string): void {
  update((db) => {
    db.financeTx = db.financeTx.filter((t) => t.id !== id);
  });
}
export function searchNotes(query: string): Lecture[] {
  const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  if (!words.length) return [];
  return getDB()
    .lectures.map((l) => {
      const hay = `${l.title} ${l.notes} ${l.transcript} ${(l.keyTerms ?? []).map((k) => k.term).join(" ")}`.toLowerCase();
      // Match from the start of a word ("raft" must not hit "draft"); mentions break ties between lectures.
      const mentions = words.map((w) => hay.match(new RegExp(`\\b${w}`, "g"))?.length ?? 0);
      const score = words.reduce((s, w, i) => s + (mentions[i] ? 1 + (l.title.toLowerCase().includes(w) ? 2 : 0) : 0), 0);
      return { l, score, mentions: mentions.reduce((s, n) => s + n, 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.mentions - a.mentions)
    .map((x) => x.l);
}

export function courseOf(id?: string) {
  return getDB().courses.find((c) => c.id === id);
}

export function todayISO() {
  return isoDate();
}
