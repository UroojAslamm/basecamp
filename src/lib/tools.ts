// T4: Shared tool registry — used by transcription + study + general agents (AGENTS.md §5)
"use client";
import { createEvent, getCourses, getLectures, getChapterNotes, searchNotes, getDB, saveDB } from "@/lib/db";
import { generate } from "@/lib/gemini";

// ── Gemini functionDeclarations ──
export const toolDeclarations = [
  {
    name: "createCalendarEvent",
    description: "Create calendar event when transcript mentions exam/test/deadline or user asks to schedule",
    parameters: { type: "object", properties: { title: { type: "string" }, date: { type: "string", description: "ISO date YYYY-MM-DD" }, type: { type: "string", enum: ["exam","class","personal","event"] } }, required: ["title","date"] },
  },
  {
    name: "saveLecture",
    description: "Save transcribed lecture: generates notes via Gemini then persists to DB",
    parameters: { type: "object", properties: { courseId: { type: "string" }, title: { type: "string" }, transcript: { type: "string" }, date: { type: "string" } }, required: ["courseId","title","transcript"] },
  },
  { name: "getCourses", description: "List all courses" },
  { name: "getLectures", description: "List lectures, optionally filtered by courseId", parameters: { type: "object", properties: { courseId: { type: "string" } } } },
  { name: "getChapterNotes", description: "Get notes/transcript/questions for a lecture by id", parameters: { type: "object", properties: { lectureId: { type: "string" } }, required: ["lectureId"] } },
  { name: "searchNotes", description: "Keyword search over lecture notes/transcripts", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "answerWithNotes", description: "RAG: answer question grounded in given lectureIds", parameters: { type: "object", properties: { question: { type: "string" }, lectureIds: { type: "array", items: { type: "string" } } }, required: ["question"] } },
  { name: "mockLogin", description: "Mock login for Julian Vance" },
] as const;

export async function executeTool(name: string, args: any): Promise<unknown> {
  switch (name) {
    case "createCalendarEvent": {
      const e = { id: `evt-${Date.now()}`, title: args.title, date: args.date, type: args.type ?? "event", sourceLectureId: args.sourceLectureId };
      createEvent(e); return e;
    }
    case "saveLecture": {
      const notes = await generate(`Summarize into concise study notes (bullet points):\n${args.transcript.slice(0,4000)}`);
      const lec = { id: `lec-${Date.now()}`, courseId: args.courseId, title: args.title, date: args.date ?? new Date().toISOString().slice(0,10), transcript: args.transcript, notes, questions: [] };
      const db = getDB(); db.lectures.push(lec as any); saveDB(db); return lec;
    }
    case "getCourses": return getCourses();
    case "getLectures": return getLectures(args?.courseId);
    case "getChapterNotes": return getChapterNotes(args.lectureId);
    case "searchNotes": return searchNotes(args.query);
    case "answerWithNotes": {
      const lectures = (args.lectureIds as string[]).map((id) => getChapterNotes(id)).filter(Boolean);
      const ctx = lectures.map((l: any) => `## ${l.title}\n${l.notes}`).join("\n\n");
      const ans = await generate(`Context:\n${ctx}\n\nQuestion: ${args.question}\nAnswer grounded only in context.`);
      return { answer: ans, sources: lectures.map((l: any) => l.id) };
    }
    case "mockLogin": { if (typeof window !== "undefined") localStorage.setItem("basecamp:auth","1"); return { ok: true }; }
    default: throw new Error(`Unknown tool ${name}`);
  }
}

// Tool subsets for agents
export const transcriptionTools = toolDeclarations.filter(t => ["createCalendarEvent","saveLecture"].includes(t.name));
export const studyTools = toolDeclarations.filter(t => ["getCourses","getLectures","getChapterNotes","searchNotes","answerWithNotes"].includes(t.name));
