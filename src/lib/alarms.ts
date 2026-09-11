"use client";
export type Alarm = { id: string; title: string; time: string; date: string; active: boolean; createdAt: string };
const KEY = "basecamp:alarms";
export function getAlarms(): Alarm[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveAlarms(a: Alarm[]) { localStorage.setItem(KEY, JSON.stringify(a)); window.dispatchEvent(new CustomEvent("basecamp:alarms-updated")); }
export function addAlarm(a: Omit<Alarm,"id"|"createdAt">): Alarm {
  const all = getAlarms();
  const alarm: Alarm = { ...a, id: `alarm-${Date.now()}`, createdAt: new Date().toISOString() };
  all.push(alarm); saveAlarms(all); return alarm;
}
export function deleteAlarm(id: string) { saveAlarms(getAlarms().filter(x=>x.id!==id)); }
export function toggleAlarm(id: string) {
  const all = getAlarms().map(x=> x.id===id ? {...x, active: !x.active} : x);
  saveAlarms(all);
}
