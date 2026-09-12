"use client";
// Lecture agent: transcript → notes → filed into course/week/chapter → calendar → questions → study plan.

import { getDB, update, uid, type Course, type KeyTerm, type Lecture, type Question, type Recording, type TranscriptSource } from "./db";
import { daysBetween, fmtDate, isoDate, relativeDay } from "./date";
import { buildLocalNotes, buildLocalQuestions, detectCourse, extractDeadlines, keyPhrases, originalCase, titleCase, topicFromText, type ExtractedDate } from "./nlp";
import { generateJSON, llmAvailable } from "./gemini";
import { assemblyAvailable, transcribeAudio } from "./assembly";
import { createStudyPlanFor, executeTool } from "./tools";
import { putAudio } from "./audioStore";
import { DEMO_TRANSCRIPTS } from "./demoTranscripts";

export type PipelineStepId = "transcribe" | "analyze" | "file" | "calendar" | "quiz" | "plan";
export const PIPELINE_STEPS: { id: PipelineStepId; label: string; icon: string }[] = [
  { id: "transcribe", label: "Transcribe audio", icon: "graphic_eq" },
  { id: "analyze", label: "Write notes", icon: "edit_note" },
  { id: "file", label: "File into course", icon: "folder_open" },
  { id: "calendar", label: "Extract deadlines", icon: "event_upcoming" },
  { id: "quiz", label: "Practice questions", icon: "quiz" },
  { id: "plan", label: "Study plan", icon: "local_library" },
];

export type StepState = { status: "pending" | "running" | "done" | "skipped" | "error"; detail?: string };
export type PipelineProgress = Record<PipelineStepId, StepState>;

export type LectureOptions = {
  courseId: string | "auto";
  title?: string;
  autoCalendar: boolean;
  makeQuestions: boolean;
  makePlan: boolean;
};

export type PipelineInput = {
  blob?: Blob;
  liveTranscript?: string;
  manualTranscript?: string;
  durationSec: number;
  peaks: number[];
  source: "recording" | "upload";
  fileName?: string;
  options: LectureOptions;
};

export type PipelineResult = {
  lecture: Lecture;
  recording: Recording;
  courseCode: string;
  location: string; // "CS301 › Week 03 › Chapter 3: …"
  eventIds: string[];
  planId?: string;
  transcriptSource: TranscriptSource;
};

type Analysis = {
  title: string;
  topic: string;
  summary: string;
  notes: string;
  keyTerms: KeyTerm[];
  questions: Question[];
  deadlines: ExtractedDate[];
  suggestions: string[];
  courseId?: string;
};

function weekIndexFor(date: string) {
  return Math.max(1, Math.floor(daysBetween(getDB().settings.termStart, date) / 7) + 1);
}

async function analyze(transcript: string, course: Course | undefined, date: string, qCount: number, wantQuestions: boolean): Promise<Analysis> {
  const db = getDB();
  const ctx = { ref: new Date(), termStart: db.settings.termStart, courseCode: course?.code };
  const localDeadlines = extractDeadlines(transcript, ctx);

  if (llmAvailable()) {
    try {
      const r = await generateJSON<{
        title: string; topic: string; courseId?: string; summary: string; notes: string;
        keyTerms: KeyTerm[]; questions: { question: string; options: string[]; answerIndex: number; explanation?: string }[];
        deadlines: { title: string; date: string; start?: string; type: "exam" | "deadline" | "event"; sentence?: string }[];
        suggestions: string[];
      }>(
        `You are the Lecture agent for a university student. Turn this lecture transcript into study material.
Today is ${isoDate()} (${new Date().toLocaleDateString("en-US", { weekday: "long" })}). The lecture was recorded ${date}. Term started ${db.settings.termStart} (weeks start Monday).
Courses: ${db.courses.map((c) => `${c.id}=${c.code} ${c.name}`).join("; ")}. ${course ? `The student says this is ${course.code}.` : "Pick the best matching courseId."}

Return ONLY JSON:
{"title": short lecture title (max 6 words),
 "topic": 2-4 word topic for the chapter folder,
 "courseId": one of the ids above,
 "summary": 2 sentences,
 "notes": markdown study notes with sections "## Summary", "## Key points" (5-8 bullets, bold key terms), "## Key terms" (bullets "**term** — definition"), and "## Mentioned deadlines" only if any,
 "keyTerms": [{"term","definition"}] (3-8),
 "questions": ${wantQuestions ? `${qCount} multiple-choice questions [{"question","options":[4 strings],"answerIndex":0-3,"explanation"}]` : "[]"},
 "deadlines": every exam/quiz/assignment/reading date mentioned, resolved to absolute dates [{"title": include course code e.g. "CS301 Midterm","date":"YYYY-MM-DD","start":"HH:MM" or null,"type":"exam"|"deadline","sentence": quote}],
 "suggestions": 1-3 short proactive suggestions for the student}

Transcript:
${transcript.slice(0, 24000)}`,
        { temperature: 0.3 }
      );
      const questions = (r.questions ?? []).filter((q) => q.options?.length === 4 && q.answerIndex >= 0 && q.answerIndex < 4).map((q) => ({ ...q, id: uid("q") }));
      return {
        title: r.title || topicFromText(transcript),
        topic: r.topic || r.title,
        courseId: db.courses.some((c) => c.id === r.courseId) ? r.courseId : undefined,
        summary: r.summary ?? "",
        notes: r.notes ?? "",
        keyTerms: (r.keyTerms ?? []).filter((k) => k.term && k.definition),
        questions,
        deadlines: (r.deadlines ?? []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date)).map((d) => ({ ...d, type: d.type === "exam" ? "exam" : "deadline", sentence: d.sentence ?? "" })),
        suggestions: r.suggestions ?? [],
      };
    } catch (e) {
      console.warn("LLM analysis failed — using local analysis", e);
    }
  }

  const { summary, notes, keyTerms } = buildLocalNotes(transcript, localDeadlines);
  const pool = [...db.lectures].sort((a, b) => Number(b.courseId === course?.id) - Number(a.courseId === course?.id)).flatMap((l) => l.keyTerms ?? []);
  const phrases = keyPhrases(transcript, 3);
  return {
    // A multi-word key phrase makes a clean title on its own ("Byzantine Fault Tolerance").
    title: !phrases.length ? "Untitled lecture" : phrases[0].includes(" ") || phrases.length < 2 ? originalCase(phrases[0], transcript) : `${originalCase(phrases[0], transcript)} & ${originalCase(phrases[1], transcript)}`,
    topic: topicFromText(transcript),
    summary,
    notes,
    keyTerms,
    questions: wantQuestions ? buildLocalQuestions(keyTerms, transcript, pool, qCount) : [],
    deadlines: localDeadlines,
    suggestions: [],
  };
}

/** Find or create Week NN and a chapter for this lecture's topic. */
function fileInto(courseId: string, date: string, topic: string): { weekId: string; chapterId: string; location: string } {
  const idx = weekIndexFor(date);
  let weekId = "";
  let chapterId = "";
  let location = "";
  update((db) => {
    const c = db.courses.find((x) => x.id === courseId)!;
    let w = c.weeks.find((x) => x.index === idx);
    if (!w) {
      w = { id: uid(`${c.id}-w${String(idx).padStart(2, "0")}`), index: idx, title: `Week ${String(idx).padStart(2, "0")}: ${titleCase(topic)}`, chapters: [] };
      c.weeks.push(w);
      c.weeks.sort((a, b) => a.index - b.index);
    }
    const chapterNo = c.weeks.reduce((n, x) => n + x.chapters.length, 0) + 1;
    const topicLc = topic.toLowerCase();
    let ch = w.chapters.find((x) => x.title.toLowerCase().includes(topicLc));
    if (!ch) {
      ch = { id: uid(`${c.id}-c`), title: `Chapter ${chapterNo}: ${titleCase(topic)}` };
      w.chapters.push(ch);
    }
    weekId = w.id;
    chapterId = ch.id;
    location = `${c.code} › ${w.title.split(":")[0]} › ${ch.title}`;
  });
  return { weekId, chapterId, location };
}

export async function runLecturePipeline(input: PipelineInput, onProgress: (p: PipelineProgress) => void): Promise<PipelineResult> {
  const progress = Object.fromEntries(PIPELINE_STEPS.map((s) => [s.id, { status: "pending" } as StepState])) as PipelineProgress;
  const set = (id: PipelineStepId, s: StepState) => {
    progress[id] = s;
    onProgress({ ...progress });
  };
  const db = getDB();
  const date = isoDate();
  const recId = uid("rec");

  // Persist the audio + a "processing" recording right away so nothing is lost if a later step fails.
  if (input.blob) await putAudio(recId, input.blob).catch(() => undefined);
  const baseCourse = input.options.courseId !== "auto" ? input.options.courseId : db.courses[0]?.id;
  const recording: Recording = {
    id: recId, courseId: baseCourse, title: input.options.title || input.fileName || `Lecture · ${fmtDate(date)}`,
    createdAt: Date.now(), durationSec: Math.round(input.durationSec), mime: input.blob?.type || "audio/webm", size: input.blob?.size ?? 0,
    peaks: input.peaks, status: "processing", hasAudio: !!input.blob,
  };
  update((d) => void d.recordings.unshift(recording));

  try {
    // 1 · Transcribe
    set("transcribe", { status: "running", detail: assemblyAvailable() && input.blob ? "AssemblyAI" : input.liveTranscript ? "Live captions" : "Preparing" });
    let transcript = input.manualTranscript?.trim() ?? "";
    let tSource: TranscriptSource = "manual";
    if (!transcript && input.blob && assemblyAvailable()) {
      try {
        transcript = await transcribeAudio(input.blob, (s, pct) => set("transcribe", { status: "running", detail: `AssemblyAI · ${s}${pct ? ` ${pct}%` : ""}` }));
        tSource = "assemblyai";
      } catch (e) {
        console.warn("AssemblyAI failed", e);
      }
    }
    if (!transcript && input.liveTranscript && input.liveTranscript.split(/\s+/).length > 12) {
      transcript = input.liveTranscript;
      tSource = "live";
    }
    if (!transcript) {
      // No key and no captured speech — use a course-matched demo lecture so the pipeline can be shown end to end.
      const cid = input.options.courseId === "auto" ? baseCourse : input.options.courseId;
      transcript = (DEMO_TRANSCRIPTS[cid] ?? DEMO_TRANSCRIPTS.default)();
      tSource = "demo";
    }
    set("transcribe", { status: "done", detail: { assemblyai: "AssemblyAI", live: "Live captions", demo: "Demo transcript", manual: "Provided text" }[tSource] + ` · ${transcript.split(/\s+/).length} words` });

    // Course: explicit, else detect from content.
    let courseId = input.options.courseId;
    if (courseId === "auto") courseId = detectCourse(transcript, db.courses, db.lectures)?.courseId ?? baseCourse;
    let course = getDB().courses.find((c) => c.id === courseId);

    // 2 · Analyze
    set("analyze", { status: "running", detail: llmAvailable() ? "Gemini" : "Local engine" });
    const a = await analyze(transcript, course, date, getDB().settings.questionsPerLecture, input.options.makeQuestions);
    if (input.options.courseId === "auto" && a.courseId) {
      courseId = a.courseId;
      course = getDB().courses.find((c) => c.id === courseId);
    }
    set("analyze", { status: "done", detail: `${a.keyTerms.length} key terms` });

    // 3 · File
    set("file", { status: "running" });
    const { weekId, chapterId, location } = fileInto(courseId, date, a.topic);
    const lecture: Lecture = {
      id: uid("lec"), courseId, weekId, chapterId, title: input.options.title || a.title, date, transcript, notes: a.notes, summary: a.summary,
      keyTerms: a.keyTerms, questions: a.questions, recordingId: recId, source: input.source, transcriptSource: tSource, createdAt: Date.now(),
    };
    update((d) => {
      d.lectures.push(lecture);
      const r = d.recordings.find((x) => x.id === recId);
      if (r) Object.assign(r, { lectureId: lecture.id, courseId, title: lecture.title, transcriptSource: tSource });
    });
    set("file", { status: "done", detail: location });

    // 4 · Calendar
    const eventIds: string[] = [];
    if (input.options.autoCalendar && a.deadlines.length) {
      set("calendar", { status: "running" });
      for (const dl of a.deadlines) {
        if (dl.date < date) continue;
        const r = await executeTool("createEvent", { title: dl.title, date: dl.date, start: dl.start, type: dl.type, courseId, sourceLectureId: lecture.id, notes: dl.sentence });
        const id = (r.data as { id?: string } | undefined)?.id ?? (r.attachment?.kind === "events" ? r.attachment.ids[0] : undefined);
        if (r.ok && id) eventIds.push(id);
      }
      set("calendar", { status: "done", detail: eventIds.length ? `${eventIds.length} event${eventIds.length === 1 ? "" : "s"} added` : "Already on calendar" });
    } else set("calendar", { status: "skipped", detail: input.options.autoCalendar ? "No dates mentioned" : "Off" });

    // 5 · Questions
    set("quiz", a.questions.length ? { status: "done", detail: `${a.questions.length} questions` } : { status: "skipped", detail: input.options.makeQuestions ? "Not enough material" : "Off" });

    // 6 · Study plan for any exam in the course that doesn't have one yet
    let planId: string | undefined;
    if (input.options.makePlan) {
      const exam = getDB().calendarEvents
        .filter((e) => e.type === "exam" && e.courseId === courseId && e.date > date && daysBetween(date, e.date) <= 21 && !getDB().studyPlans.some((p) => p.examEventId === e.id))
        .sort((x, y) => x.date.localeCompare(y.date))[0];
      if (exam) {
        set("plan", { status: "running" });
        const plan = createStudyPlanFor(exam.id);
        planId = plan?.id;
        set("plan", plan ? { status: "done", detail: `${plan.sessions.length} sessions before ${exam.title}` } : { status: "skipped", detail: "Exam too close" });
      } else set("plan", { status: "skipped", detail: "No new exams" });
    } else set("plan", { status: "skipped", detail: "Off" });

    update((d) => {
      const r = d.recordings.find((x) => x.id === recId);
      if (r) r.status = "ready";
      d.notifications.unshift({
        id: uid("ntf"), kind: "lecture", createdAt: Date.now(), read: false,
        title: `“${lecture.title}” filed to ${course?.code}`,
        body: `${location}. ${eventIds.length ? `${eventIds.length} deadline${eventIds.length === 1 ? "" : "s"} added to your calendar. ` : ""}${a.questions.length ? `${a.questions.length} practice questions ready.` : ""}${a.suggestions[0] ? ` ${a.suggestions[0]}` : ""}`,
        actions: [
          { label: "Open notes", primary: true, action: { type: "navigate", href: `/study?lecture=${lecture.id}` } },
          ...(a.questions.length ? [{ label: "Quiz me", action: { type: "navigate" as const, href: `/study?lecture=${lecture.id}&tab=questions` } }] : []),
        ],
      });
      for (const id of eventIds) {
        const ev = d.calendarEvents.find((e) => e.id === id);
        if (ev && ev.type === "exam" && !planId) {
          d.notifications.unshift({
            id: uid("ntf"), kind: "study", createdAt: Date.now() + 1, read: false, dedupeKey: `plan:${ev.id}`,
            title: `${ev.title} ${relativeDay(ev.date)}`,
            body: "I spotted this exam in the lecture. Want me to spread a few review sessions before it?",
            actions: [{ label: "Build study plan", primary: true, action: { type: "createStudyPlan", examEventId: ev.id } }, { label: "Not now", action: { type: "dismiss" } }],
          });
        }
      }
    });

    return { lecture, recording: { ...recording, lectureId: lecture.id, courseId, status: "ready" }, courseCode: course?.code ?? "", location, eventIds, planId, transcriptSource: tSource };
  } catch (e) {
    update((d) => {
      const r = d.recordings.find((x) => x.id === recId);
      if (r) Object.assign(r, { status: "error", error: (e as Error).message });
    });
    for (const s of PIPELINE_STEPS) if (progress[s.id].status === "running") set(s.id, { status: "error", detail: (e as Error).message });
    throw e;
  }
}
