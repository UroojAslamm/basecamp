"use client";
import { useState, useRef } from "react";
import { getCourses } from "@/lib/db";
import { transcribeAudio, createMediaRecorder } from "@/lib/assembly";
import { executeTool } from "@/lib/tools";

export default function RecordClient() {
  const courses = getCourses();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [transcript, setTranscript] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const addLog = (m: string) => setLog((l) => [...l, `${new Date().toLocaleTimeString()} — ${m}`]);

  const handleFile = async (f: File) => {
    setBusy(true); addLog(`Uploading ${f.name}…`);
    try {
      const t = await transcribeAudio(f, (s) => addLog(s));
      setTranscript(t); addLog("Transcript ready → agent deciding…");
      const saved: any = await executeTool("saveLecture", { courseId, title: f.name.replace(/\.[^/.]+$/, ""), transcript: t, date: new Date().toISOString().slice(0,10) });
      addLog(`Saved lecture ${saved.id} to ${courseId}`);
      // naive calendar detection
      if (/exam|test|midterm|deadline/i.test(t)) {
        await executeTool("createCalendarEvent", { title: `Review: ${saved.title}`, date: new Date(Date.now()+7*864e5).toISOString().slice(0,10), type: "exam" });
        addLog("Calendar event created from transcript");
      }
    } catch (e: any) { addLog(`Error: ${e.message}`); } finally { setBusy(false); }
  };

  const toggleRec = async () => {
    if (recording) { recRef.current?.stop(); setRecording(false); addLog("Recording stopped"); return; }
    const h = createMediaRecorder(async (blob) => {
      addLog(`Recorded ${Math.round(blob.size/1024)}KB → transcribing…`);
      setBusy(true);
      try {
        const t = await transcribeAudio(blob, (s)=>addLog(s));
        setTranscript(t);
        const saved:any = await executeTool("saveLecture",{courseId, title:`Lecture ${new Date().toLocaleDateString()}`, transcript:t, date:new Date().toISOString().slice(0,10)});
        addLog(`Saved ${saved.id}`);
      } catch(e:any){addLog(e.message);} finally{setBusy(false);}
    });
    await h.start(); recRef.current = h; setRecording(true); addLog("Recording…");
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <label className="font-label-md text-label-md">Course</label>
        <select value={courseId} onChange={e=>setCourseId(e.target.value)} className="bg-surface-container-lowest border border-border rounded px-3 py-2">
          {courses.map(c=> <option key={c.id} value={c.id}>{c.code}: {c.name}</option>)}
        </select>
        <button onClick={toggleRec} disabled={busy} className={`px-4 py-2 rounded font-label-md ${recording?"bg-tertiary text-white":"bg-primary-container text-surface-container-high"}`}>{recording?"Stop":"● Record"}</button>
        <label className="px-4 py-2 rounded bg-surface-container-lowest border border-border cursor-pointer">Upload<input type="file" accept="audio/*" hidden onChange={e=>e.target.files?.[0]&&handleFile(e.target.files[0])}/></label>
      </div>
      {transcript && <div className="bg-surface-container-lowest border border-border rounded p-4"><p className="font-label-kicker uppercase text-foreground-muted mb-2">Transcript</p><p className="font-body-md whitespace-pre-wrap">{transcript}</p></div>}
      <div className="bg-surface-container-low rounded p-4 font-tabular-counter text-body-sm">
        <p className="font-label-kicker uppercase mb-2">Agent action log</p>
        {log.length? log.map((l,i)=><div key={i}>{l}</div>): <span className="text-foreground-muted">No actions yet</span>}
      </div>
    </div>
  );
}
