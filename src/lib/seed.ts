import content from "../../public/data/db.json";
import type { CalendarEvent, DB, FinanceTx, Lecture, Obligation, Recording, StudyPlan } from "./db";
import { addDays, isoDate, startOfWeek } from "./date";

// Deterministic PRNG so the server and client build byte-identical seeds on the same day.
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type SeedLecture = Omit<Lecture, "date"> & { termDay: number };

/**
 * The demo is always "week 3 of term": the term starts on the Monday two weeks back,
 * so every deadline mentioned in the seeded lectures lands a few days in the future.
 */
export function termStartFor(today: Date) {
  return startOfWeek(addDays(today, -14), 1);
}

export function buildSeed(now: Date): DB {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const T = isoDate(today);
  const term = termStartFor(today);
  const termDay = (n: number) => isoDate(addDays(term, n));
  const inDays = (n: number) => isoDate(addDays(today, n));
  const rand = mulberry32(20260912);

  const lectures: Lecture[] = (content.lectures as unknown as SeedLecture[]).map(({ termDay: d, ...l }) => ({
    ...l,
    date: termDay(d),
    source: "seed",
    transcriptSource: "manual",
    createdAt: addDays(term, d).getTime() + 11 * 3600_000,
  }));

  const until = termDay(7 * 15);
  const cls = (id: string, title: string, day: number, start: string, end: string, courseId: string, location: string): CalendarEvent => ({
    id, title, date: termDay(day), start, end, type: "class", courseId, location, repeat: "weekly", until, createdBy: "seed",
  });

  const midterm = termDay(24);
  const events: CalendarEvent[] = [
    cls("evt-cls-cs301-mon", "CS301 · Distributed Systems", 0, "10:00", "11:15", "cs301", "Gates Hall 104"),
    cls("evt-cls-cs301-wed", "CS301 · Distributed Systems", 2, "10:00", "11:15", "cs301", "Gates Hall 104"),
    cls("evt-cls-econ210-tue", "ECON210 · Behavioral Macro", 1, "13:00", "14:15", "econ210", "Hayek Auditorium"),
    cls("evt-cls-econ210-thu", "ECON210 · Behavioral Macro", 3, "13:00", "14:15", "econ210", "Hayek Auditorium"),
    cls("evt-cls-phil140-fri", "PHIL140 · Epistemology", 4, "09:00", "10:30", "phil140", "Humanities 2B"),
    { id: "evt-cs301-midterm", title: "CS301 Midterm", date: midterm, start: "10:00", end: "12:00", type: "exam", courseId: "cs301", sourceLectureId: "lec-cs301-03", location: "Gates Hall 104", createdBy: "agent", notes: "Covers clocks, leader election and log replication." },
    { id: "evt-econ210-ps2", title: "ECON210 Problem Set 2 due", date: termDay(22), start: "23:59", type: "deadline", courseId: "econ210", sourceLectureId: "lec-econ210-02", createdBy: "agent" },
    { id: "evt-econ210-quiz", title: "ECON210 Quiz: Expectations", date: termDay(25), start: "13:00", end: "13:30", type: "exam", courseId: "econ210", sourceLectureId: "lec-econ210-02", createdBy: "agent" },
    { id: "evt-phil140-essay", title: "PHIL140 Essay draft due", date: termDay(28), type: "deadline", courseId: "phil140", sourceLectureId: "lec-phil140-01", createdBy: "agent", notes: "~1,500 words on a response to Gettier." },
    { id: "evt-study-1", title: "Review: Lamport clocks", date: inDays(1), start: "14:00", end: "15:00", type: "study", courseId: "cs301", studyPlanId: "plan-cs301-midterm", createdBy: "agent" },
    { id: "evt-study-2", title: "Review: Leader election", date: inDays(2), start: "16:00", end: "17:00", type: "study", courseId: "cs301", studyPlanId: "plan-cs301-midterm", createdBy: "agent" },
    { id: "evt-study-3", title: "Mock exam: Log replication", date: termDay(23), start: "18:00", end: "19:30", type: "study", courseId: "cs301", studyPlanId: "plan-cs301-midterm", createdBy: "agent" },
    { id: "evt-dentist", title: "Dentist", date: inDays(3), start: "11:30", end: "12:15", type: "personal", location: "Campus Health", createdBy: "seed" },
    { id: "evt-careerfair", title: "Engineering career fair", date: inDays(6), type: "event", location: "Student Union", createdBy: "seed" },
  ];

  const studyPlans: StudyPlan[] = [
    {
      id: "plan-cs301-midterm",
      courseId: "cs301",
      examEventId: "evt-cs301-midterm",
      title: "CS301 Midterm plan",
      createdAt: today.getTime() - 3 * 86400_000,
      sessions: [
        { eventId: "evt-study-1", focus: "Lamport clocks", lectureIds: ["lec-cs301-01"] },
        { eventId: "evt-study-2", focus: "Leader election", lectureIds: ["lec-cs301-02"] },
        { eventId: "evt-study-3", focus: "Mock exam: log replication", lectureIds: ["lec-cs301-03"] },
      ],
    },
  ];

  // ── Finance: six months of believable student cash-flow ──
  const tx: FinanceTx[] = [];
  let n = 0;
  const push = (monthsBack: number, day: number, amount: number, type: "income" | "expense", category: string, description: string, obligationId?: string) => {
    const d = new Date(today.getFullYear(), today.getMonth() - monthsBack, day);
    if (d > today) return;
    tx.push({ id: `tx-seed-${++n}`, amount: Math.round(amount * 100) / 100, type, category, description, date: isoDate(d), obligationId, createdBy: "seed" });
  };
  push(5, 1, 2400, "income", "Savings", "Summer savings transfer");
  for (let m = 5; m >= 0; m--) {
    push(m, 1, 1450, "income", "Salary", "TA stipend");
    push(m, 16, 180 + Math.round(rand() * 140), "income", "Tutoring", "Tutoring — calculus");
    if (m > 0) push(m, 1, 950, "expense", "Housing", "Rent", "ob-rent");
    push(m, 2, 45, "expense", "Transport", "Monthly bus pass");
    push(m, 5, 35, "expense", "Utilities", "Phone plan", "ob-phone");
    push(m, 10, 5.99, "expense", "Software", "Spotify Student", "ob-spotify");
    if (m > 0) push(m, 15, 58 + Math.round(rand() * 14), "expense", "Utilities", "Electricity & internet", "ob-utilities");
    for (const day of [3, 10, 17, 24]) push(m, day, 38 + rand() * 48, "expense", "Groceries", ["Trader Joe's", "Campus Market", "Whole Foods", "Farmers market"][Math.floor(rand() * 4)]);
    const dining = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < dining; i++) push(m, 4 + Math.floor(rand() * 24), 7 + rand() * 22, "expense", "Dining", ["Blue Bottle Coffee", "Thai Basil", "Late-night pizza", "Campus café", "Sushi with Maya"][Math.floor(rand() * 5)]);
    if (rand() > 0.4) push(m, 6 + Math.floor(rand() * 20), 12 + rand() * 60, "expense", "Personal", ["Haircut", "Gym day pass", "Bookstore", "Concert ticket"][Math.floor(rand() * 4)]);
  }
  push(1, 22, 186.4, "expense", "Education", "Textbooks — fall term");
  push(0, 8, 64, "expense", "Education", "Lab kit");

  const prevPeriod = isoDate(new Date(today.getFullYear(), today.getMonth() - 1, 1)).slice(0, 7);
  const thisPeriod = T.slice(0, 7);
  const obligations: Obligation[] = [
    { id: "ob-rent", title: "Rent", amount: 950, category: "Housing", cadence: "monthly", dueDay: 1, lastPaidPeriod: prevPeriod, active: true, learnedFrom: "agent" },
    { id: "ob-phone", title: "Phone plan", amount: 35, category: "Utilities", cadence: "monthly", dueDay: 5, lastPaidPeriod: today.getDate() >= 5 ? thisPeriod : prevPeriod, active: true, learnedFrom: "agent" },
    { id: "ob-spotify", title: "Spotify Student", amount: 5.99, category: "Software", cadence: "monthly", dueDay: 10, lastPaidPeriod: today.getDate() >= 10 ? thisPeriod : prevPeriod, active: true, learnedFrom: "agent" },
    { id: "ob-utilities", title: "Electricity & internet", amount: 65, category: "Utilities", cadence: "monthly", dueDay: 15, lastPaidPeriod: prevPeriod, active: true, learnedFrom: "agent" },
  ];

  const recordings: Recording[] = [
    {
      id: "rec-cs301-03",
      lectureId: "lec-cs301-03",
      courseId: "cs301",
      title: "Log Replication & Safety",
      createdAt: lectures.find((l) => l.id === "lec-cs301-03")!.createdAt!,
      durationSec: 3120,
      mime: "audio/webm",
      size: 0,
      peaks: Array.from({ length: 64 }, (_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)) * (0.6 + rand() * 0.4)),
      status: "ready",
      transcriptSource: "manual",
      hasAudio: false,
    },
  ];
  lectures.find((l) => l.id === "lec-cs301-03")!.recordingId = "rec-cs301-03";

  return {
    version: 2,
    user: content.user,
    settings: {
      currency: "USD",
      proactive: true,
      confirmDeletes: true,
      termStart: isoDate(term),
      weekStartsOn: 0,
      geminiKey: "",
      geminiModel: "gemma-4-31b-it",
      assemblyKey: "",
      liveCaptions: true,
      questionsPerLecture: 5,
      desktopNotifications: false,
    },
    courses: content.courses,
    lectures,
    recordings,
    chatSessions: [],
    calendarEvents: events,
    financeTx: tx,
    budgets: [
      { category: "Groceries", limit: 300 },
      { category: "Dining", limit: 110 },
      { category: "Transport", limit: 60 },
      { category: "Personal", limit: 90 },
      { category: "Education", limit: 150 },
      { category: "Software", limit: 25 },
    ],
    obligations,
    notifications: [
      {
        id: "ntf-welcome",
        kind: "system",
        title: "Welcome back, Julian",
        body: "Your agents are watching your schedule, notes and spending. Suggestions will show up here.",
        createdAt: today.getTime(),
        read: false,
        dedupeKey: "welcome",
      },
    ],
    studyPlans,
    quizStats: {},
  };
}
