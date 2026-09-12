<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes â€” APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` â€” verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENT.md — BaseCamp MVP (Designathon) — Frontend-Only

> Simple MVP, frontend does all work. Direct API calls, json/.db storage, designathon demo. No auth/security needed. Single hardcoded user (Julian Vance).

## 1. Goal / Non-Goals

**Goal:** Working demo where a student can record/upload lecture audio → transcribe → agent auto-decides tools (notes, calendar, etc.) → save to Study → Study agent answers using notes on-demand.

**Non-Goals:** No backend, no real auth, no streaming-required infra, no multi-user, no production security. `NEXT_PUBLIC_` keys in client is fine.

## 2. Stack — Answers Locked

- **LLM:** Gemini (direct `fetch` from client, `NEXT_PUBLIC_GEMINI_API_KEY`, `gemini-1.5-flash` for chat/tools, `gemini-1.5-pro` optional for heavier synthesis)
- **Transcription:** AssemblyAI (direct `fetch`, `NEXT_PUBLIC_ASSEMBLYAI_API_KEY`, upload → transcript)
- **Storage:** Easiest `.db` — actually `localStorage` + `src/lib/db.ts` wrapper that seeds from `public/data/db.json` and persists as JSON. Swappable to `sql.js`/`Dexie` IndexedDB if needed, but JSON is fastest for demo. No server DB.
- **Framework:** Next 16 App Router (existing), Tailwind 4, client components (`"use client"`).
- **Streaming:** Optional. Can fake streaming by typing out full response with `setInterval`; real Gemini streaming via SSE if we want.

## 3. Architecture (Frontend-Only)

```
Browser
├─ src/app/study/page.tsx  ─┐
├─ src/app/record/page.tsx ─┤─→ src/lib/gemini.ts (fetch Gemini)
├─ src/app/agent/page.tsx  ─┤   src/lib/assembly.ts (fetch AssemblyAI)
├─ src/app/calendar/page.tsx┘   src/lib/db.ts (localStorage <-> json)
└─ src/lib/tools.ts ← agent tool definitions (calendar, study, finance)
```

- All API calls client-side, no Next API routes.
- Tools are JS functions the agent calls; Gemini function-calling returns `tool_calls` → we execute locally → feed back to Gemini → final answer.
- Agents share tool registry (transcription agent can call `createCalendarEvent`, etc.).

## 4. Data Model (src/lib/db.ts + public/data/db.json)

```ts
// Keys in localStorage: basecamp:db
type DB = {
  user: { id: "julian", name: "Julian Vance", tier: "Scholar — Tier I" }
  courses: { id, code, name, weeks: Week[] }[] // CS301, ECON210, PHIL140
  lectures: { id, courseId, title, date, transcript, notes, questions }[]
  chatSessions: { id, title, messages: {role, content}[] }[]
  calendarEvents: { id, title, date, type, sourceLectureId? }[]
  financeTx: { id, amount, type, date }[]
}
```

- Seed `public/data/db.json` with 3 courses from Study page.
- `db.ts` exports `getDB()`, `saveDB()`, `upsertLecture()`, `getChapters(courseId)`, `createEvent()`, etc.
- Tool `getChapterNotes(chapterId)` fetches on-demand for Study agent.

## 5. Tool Registry (src/lib/tools.ts) — Shared Across Agents

| Tool | Used By | Desc |
|------|---------|------|
| `transcribeAudio(file)` | Record | AssemblyAI upload+transcribe |
| `saveLecture({courseId, title, transcript, date})` | Transcription Agent | calls `generateNotes()` via Gemini then saves |
| `createCalendarEvent({title, date, type})` | Transcription Agent | e.g. test mentioned → calendar |
| `getCourses()` / `getLectures(courseId)` / `getChapterNotes(lectureId)` | Study Agent | on-demand chapter access |
| `searchNotes(query)` | Study/Agent | simple keyword search over notes |
| `answerWithNotes({question, lectureIds})` | Study Agent | RAG-style |
| `mockLogin()` | — | no-op, sets localStorage flag |

Gemini `tools: [{functionDeclarations: [...]}]` — agent decides.

## 6. Flows

### A. Record / Upload (new tab or inside Study)
1. User picks course (dropdown: CS301, ECON210, PHIL140) before recording.
2. Record via `MediaRecorder` or upload `audio/*`.
3. `AssemblyAI.transcribe(blob)` → transcript text.
4. `Gemini.generate({prompt: transcript + "Decide: create notes? calendar?..." + toolDefs})` → may call `createCalendarEvent` and `saveLecture`.
5. Save to DB by date, show in Study course tree + Calendar.

### B. Study Q&A
1. User asks in Study → `getChapterNotes` tool fetches only requested chapter.
2. Gemini answers grounded in notes.

### C. Agent Chat (general)
1. Has access to all tools, can delegate: e.g. "When is my test?" → calls calendar tool.

## 7. Routes & UI (reuse existing shell)

- Keep `Sidebar` (w220, Workspaces) + sticky `Header` (h16).
- `/record` — new page: course selector, record/upload, transcript preview, agent action log.
- `/study` — existing, but add "Record Lecture" entry point + hook to DB lectures.
- `/agent` — existing chat, wire to Gemini + tools (fake streaming).
- `/calendar` + `/finance` — read from DB; agent-generated events appear.

## 8. Auth (Minimal Mock)

- Hardcoded Julian Vance, `localStorage["basecamp:auth"]= "1"` on app load.
- Optional `/login` mock button that sets flag.

## 9. Env

```
NEXT_PUBLIC_GEMINI_API_KEY=
NEXT_PUBLIC_ASSEMBLYAI_API_KEY=
```

No server secrets.

## 10. Out of Scope / Designathon Notes

- No backend, no rate-limit, keys exposed is fine.
- No real streaming required.
- .db = JSON file is acceptable; can swap to Dexie later.

---

## TODO — Strike Through One-by-One

- [x] ~~**T1.** `src/lib/db.ts` + `public/data/db.json` seed (3 courses, localStorage wrapper)~~
- [x] ~~**T2.** `src/lib/assembly.ts` — direct AssemblyAI upload+transcribe client util~~
- [x] ~~**T3.** `src/lib/gemini.ts` — direct Gemini client util (non-streaming + fake stream helper)~~
- [x] ~~**T4.** `src/lib/tools.ts` — tool registry + executors (shared)~~
- [x] ~~**T5.** `/record` page — course picker, MediaRecorder/upload, transcript preview, agent decision log~~
- [x] ~~**T6.** Wire Study → use DB lectures + notes + Q generation (replace static Raft mock with real data)~~
- [x] ~~**T7.** Wire Agent Chat (`/agent`) — tool-aware Gemini calls, fake streaming UI~~
- [x] ~~**T8.** Make Calendar/Finance read from DB (agent-generated events show up)~~
- [x] ~~**T9.** Mock login (hardcoded Julian, localStorage flag) + route guard if needed~~
- [x] ~~**T10.** Demo polish — seed data, empty states, error toasts, `npm run build` green~~