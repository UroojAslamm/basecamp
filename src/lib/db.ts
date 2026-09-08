"use client";

import seed from "../../public/data/db.json";

export type Week = { id: string; title: string; chapters: { id: string; title: string }[] };
export type Course = { id: string; code: string; name: string; weeks: Week[] };
export type Lecture = { id: string; courseId: string; title: string; date: string; chapterId?: string; transcript: string; notes: string; questions: unknown[] };
export type CalendarEvent = { id: string; title: string; date: string; type: string; sourceLectureId?: string };
export type DB = {
  user: { id: string; name: string; tier: string };
  courses: Course[];
  lectures: Lecture[];
  chatSessions: { id: string; title: string; messages: { role: string; content: string }[] }[];
  calendarEvents: CalendarEvent[];
  financeTx: { id: string; amount: number; type: string; date: string }[];
};

const KEY = "basecamp:db";

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

export function getDB(): DB {
  if (typeof window === "undefined") return clone(seed as unknown as DB);
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const s = clone(seed as unknown as DB);
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  try { return JSON.parse(raw) as DB; } catch { return clone(seed as unknown as DB); }
}

export function saveDB(db: DB): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(db));
}

export function resetDB(): DB {
  const s = clone(seed as unknown as DB);
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

// helpers
export function getCourses(): Course[] { return getDB().courses; }
export function getLectures(courseId?: string): Lecture[] {
  const db = getDB();
  return courseId ? db.lectures.filter(l => l.courseId === courseId) : db.lectures;
}
export function getChapterNotes(lectureId: string): Lecture | undefined {
  return getDB().lectures.find(l => l.id === lectureId);
}
export function getChapters(courseId: string): { id: string; title: string }[] {
  const c = getDB().courses.find(x => x.id === courseId);
  return c ? c.weeks.flatMap(w => w.chapters) : [];
}
export function upsertLecture(lec: Lecture): void {
  const db = getDB();
  const idx = db.lectures.findIndex(l => l.id === lec.id);
  if (idx >= 0) db.lectures[idx] = lec; else db.lectures.push(lec);
  saveDB(db);
}
export function createEvent(e: CalendarEvent): void {
  const db = getDB();
  db.calendarEvents.push(e);
  saveDB(db);
}
export function searchNotes(query: string): Lecture[] {
  const q = query.toLowerCase();
  return getDB().lectures.filter(l => l.notes.toLowerCase().includes(q) || l.transcript.toLowerCase().includes(q) || l.title.toLowerCase().includes(q));
}
