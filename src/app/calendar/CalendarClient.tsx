"use client";
import { useState } from "react";
import { getDB, saveDB } from "@/lib/db";
export default function CalendarClient(){
  const [db,setDb]=useState(()=>getDB());
  const refresh=()=>setDb(getDB());
  const add=()=>{
    const title=prompt("Event title?"); if(!title) return;
    const date=prompt("Date YYYY-MM-DD", new Date().toISOString().slice(0,10))!;
    const n={...getDB(), calendarEvents:[...getDB().calendarEvents,{id:`evt-${Date.now()}`,title,date,type:"event"}]}; saveDB(n); refresh();
  };
  return <div className="flex flex-col gap-4">
    <button onClick={add} className="self-start px-4 py-2 bg-primary-container text-white rounded">Add Event</button>
    <div className="grid gap-3">{db.calendarEvents.map(e=><div key={e.id} className="bg-surface-container-lowest border rounded p-4 flex justify-between"><div><div className="font-medium">{e.title}</div><div className="text-sm text-foreground-muted">{e.date} • {e.type}</div></div><span className="text-xs bg-surface-container px-2 py-1 rounded">{e.sourceLectureId?"Agent":"Manual"}</span></div>)}{db.calendarEvents.length===0&&<div className="text-sm text-foreground-muted">No events — record a lecture with a deadline to auto-create one.</div>}</div>
  </div>;
}
