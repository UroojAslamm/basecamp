// Shared tool registry per AGENTS.md §5
import { createEvent, getCourses, getLectures, getChapterNotes, searchNotes } from "@/lib/db";

export const toolDeclarations = [
  { name: "createCalendarEvent", description: "Create calendar event", parameters: { type: "object", properties: { title: {type:"string"}, date:{type:"string"}, type:{type:"string"} }, required:["title","date"] } },
  { name: "getCourses", description: "List courses" },
  { name: "getLectures", description: "List lectures", parameters: { type:"object", properties:{ courseId:{type:"string"}} } },
  { name: "getChapterNotes", description: "Get lecture notes", parameters:{type:"object",properties:{lectureId:{type:"string"}},required:["lectureId"]} },
  { name: "searchNotes", description:"Search notes", parameters:{type:"object",properties:{query:{type:"string"}},required:["query"]} },
];

export function executeTool(name:string, args:any){
  switch(name){
    case "createCalendarEvent": { const e={id:`evt-${Date.now()}`, title:args.title, date:args.date, type:args.type||"event"}; createEvent(e); return e; }
    case "getCourses": return getCourses();
    case "getLectures": return getLectures(args?.courseId);
    case "getChapterNotes": return getChapterNotes(args.lectureId);
    case "searchNotes": return searchNotes(args.query);
    default: throw new Error(`Unknown tool ${name}`);
  }
}
