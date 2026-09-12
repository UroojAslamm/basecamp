// Local, dependency-free language helpers. They power the agents when no LLM key is set
// (and pre-parse obvious things like amounts and dates even when one is).

import type { Course, KeyTerm, Lecture, Question } from "./db";
import { addDays, isoDate, parseISODate } from "./date";

export const STOP = new Set(
  (
    "a an the and or but if then so of to in on at by for with from as is are was were be been being it its this that these those there here " +
    "i you he she we they me him her us them my your his our their what which who whom whose when where why how all any both each few more most " +
    "other some such no nor not only own same than too very can will just should now also into over under again further once do does did doing " +
    "have has had having would could might must shall may okay ok yeah right um uh like really actually basically going gonna get got let lets " +
    "know think want say said see look thing things stuff way lot kind sort today class lecture chapter week time good great well something " +
    "anything everyone everybody people person first second next last one two three new make makes made use used using call called means mean " +
    "because about just out up down off still even much many every between through during before after above below while until against why " +
    "remember read reading important question questions example examples minute minutes start started let's we're it's that's you're don't " +
    "can't isn't won't there's here's i'm we'll you'll they're goes go come comes take takes give gives case cases part point points " +
    "classic result results idea ideas everyone today's moving move pick picked kinds sorts talk talking bit little whole"
  ).split(/\s+/)
);

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  a: 1, an: 1, couple: 2, few: 3, fifteen: 15, twenty: 20, thirty: 30,
};
const ORD_WORDS: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15 };
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const WD_RE = "(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

function wdIndex(s: string) {
  const k = s.toLowerCase().slice(0, 3);
  return WEEKDAYS.findIndex((w) => w.startsWith(k));
}
function toNum(s: string): number | null {
  const k = s.toLowerCase();
  if (/^\d+$/.test(k)) return parseInt(k, 10);
  return NUM_WORDS[k] ?? ORD_WORDS[k] ?? null;
}

// ─── Amounts ────────────────────────────────────────────────────────────────

export function parseAmount(text: string): number | null {
  const t = text.replace(/,(?=\d{3})/g, "");
  const m =
    t.match(/\$\s?(\d+(?:\.\d{1,2})?)/) ||
    t.match(/(\d+(?:\.\d{1,2})?)\s?(?:\$|dollars?|bucks|usd|eur|euros?|pounds?)\b/i) ||
    t.match(/(\d+(?:\.\d{1,2})?)\s?k\b/i);
  if (m) {
    const v = parseFloat(m[1]);
    return /k\b/i.test(m[0]) && !m[0].includes("$") ? v * 1000 : v;
  }
  // Bare number that isn't a time, date, ordinal or count of days.
  const bare = [...t.matchAll(/(?<![\d/:.-])(\d+(?:\.\d{1,2})?)(?![\d/:]|\s?(?:am|pm|st|nd|rd|th|days?|weeks?|months?|hours?|hrs?|mins?|minutes?|o'?clock|%)\b)/gi)];
  for (const b of bare) {
    const before = t.slice(Math.max(0, (b.index ?? 0) - 12), b.index).toLowerCase();
    if (/(at|week|chapter|lecture|problem set|ps|room|q)\s*$/.test(before)) continue;
    return parseFloat(b[1]);
  }
  return null;
}

// ─── Dates & times ──────────────────────────────────────────────────────────

export type DateParseCtx = { ref?: Date; termStart?: string };

/** Parse a natural-language date. Returns YYYY-MM-DD or null. */
export function parseDate(text: string, ctx: DateParseCtx = {}): string | null {
  const ref = ctx.ref ? new Date(ctx.ref.getFullYear(), ctx.ref.getMonth(), ctx.ref.getDate()) : new Date(new Date().setHours(0, 0, 0, 0));
  const t = ` ${text.toLowerCase().replace(/[,]/g, " ")} `;
  let m: RegExpMatchArray | null;

  if ((m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))) return `${m[1]}-${m[2]}-${m[3]}`;

  // "Thursday of week four" / "week 4 friday" — anchored to the term calendar.
  if (ctx.termStart && (m = t.match(new RegExp(`(?:${WD_RE}\\s+(?:of\\s+)?)?week\\s+(\\w+)(?:\\s+(?:on\\s+)?${WD_RE})?`)))) {
    const n = toNum(m[2]);
    if (n && n < 30) {
      const wd = m[1] ?? m[3];
      const base = addDays(parseISODate(ctx.termStart), (n - 1) * 7);
      const off = wd ? (wdIndex(wd) + 6) % 7 : 0; // term weeks start Monday
      return isoDate(addDays(base, off));
    }
  }

  if (/\bday after tomorrow\b/.test(t)) return isoDate(addDays(ref, 2));
  if (/\b(tomorrow|tmrw|tmr)\b/.test(t)) return isoDate(addDays(ref, 1));
  if (/\b(today|tonight|this evening|this afternoon|this morning|now)\b/.test(t)) return isoDate(ref);
  if (/\byesterday\b/.test(t)) return isoDate(addDays(ref, -1));

  if ((m = t.match(/\bin\s+(\w+)\s+(day|week|month)s?\b/))) {
    const n = toNum(m[1]) ?? 1;
    const d = m[2] === "day" ? n : m[2] === "week" ? n * 7 : n * 30;
    return isoDate(addDays(ref, d));
  }
  if ((m = t.match(new RegExp(`\\b(?:a|one|two)\\s+weeks?\\s+from\\s+${WD_RE}`)))) {
    const weeks = /two/.test(m[0]) ? 2 : 1;
    return isoDate(addDays(nextWeekday(ref, wdIndex(m[1]), false), 7 * weeks));
  }
  if ((m = t.match(new RegExp(`\\b(next|this|coming|on|by|until|before)?\\s*${WD_RE}\\b`)))) {
    const idx = wdIndex(m[2]);
    if (idx >= 0) {
      const base = nextWeekday(ref, idx, m[1] === "this");
      return isoDate(m[1] === "next" && daysBetweenDates(ref, base) < 3 ? addDays(base, 7) : base);
    }
  }
  if (/\bnext week\b/.test(t)) return isoDate(addDays(ref, 7));
  if (/\bend of (the )?week\b/.test(t)) return isoDate(nextWeekday(ref, 5, true));
  if (/\bend of (the )?month\b/.test(t)) return isoDate(new Date(ref.getFullYear(), ref.getMonth() + 1, 0));
  if (/\bnext month\b/.test(t)) return isoDate(new Date(ref.getFullYear(), ref.getMonth() + 1, 1));

  if ((m = t.match(new RegExp(`\\b${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+(\\d{4}))?\\b`)))) return monthDay(ref, m[1], +m[2], m[3]);
  if ((m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE}(?:\\s+(\\d{4}))?\\b`)))) return monthDay(ref, m[2], +m[1], m[3]);
  if ((m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : undefined;
    return rollForward(ref, +m[1] - 1, +m[2], y);
  }
  if ((m = t.match(/\bthe\s+(\d{1,2})(?:st|nd|rd|th)\b/))) {
    const d = +m[1];
    const cand = new Date(ref.getFullYear(), ref.getMonth(), d);
    return isoDate(cand < ref ? new Date(ref.getFullYear(), ref.getMonth() + 1, d) : cand);
  }
  return null;
}

function daysBetweenDates(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
function nextWeekday(ref: Date, idx: number, allowToday: boolean) {
  let diff = (idx - ref.getDay() + 7) % 7;
  if (diff === 0 && !allowToday) diff = 7;
  return addDays(ref, diff);
}
function monthDay(ref: Date, mon: string, day: number, year?: string) {
  const mi = MONTHS.indexOf(mon.slice(0, 3));
  return rollForward(ref, mi, day, year ? +year : undefined);
}
function rollForward(ref: Date, month: number, day: number, year?: number) {
  if (year) return isoDate(new Date(year, month, day));
  const cand = new Date(ref.getFullYear(), month, day);
  // Dates more than ~2 months in the past probably mean next year.
  return isoDate(cand.getTime() < ref.getTime() - 60 * 86400000 ? new Date(ref.getFullYear() + 1, month, day) : cand);
}

/** Parse a time or time range. */
export function parseTime(text: string): { start?: string; end?: string } {
  const t = text.toLowerCase();
  const fmt = (h: number, m = 0) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const to24 = (h: number, ap?: string) => (ap === "pm" && h < 12 ? h + 12 : ap === "am" && h === 12 ? 0 : h);
  let m: RegExpMatchArray | null;
  if ((m = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/))) {
    const ap2 = m[6];
    const ap1 = m[3] ?? (+m[1] > +m[4] && ap2 === "pm" ? "am" : ap2);
    return { start: fmt(to24(+m[1], ap1), +(m[2] ?? 0)), end: fmt(to24(+m[4], ap2), +(m[5] ?? 0)) };
  }
  let start: string | undefined;
  if ((m = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/))) start = fmt(to24(+m[1], m[3]), +(m[2] ?? 0));
  else if ((m = t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/))) start = fmt(+m[1], +m[2]);
  else if ((m = t.match(/\bat\s+(\d{1,2})\b(?!\s*(?:st|nd|rd|th|\/))/))) {
    const h = +m[1];
    start = fmt(h < 8 ? h + 12 : h); // "at 4" means 4pm for a student
  } else if (/\bnoon\b/.test(t)) start = "12:00";
  else if (/\bmidnight\b/.test(t)) start = "23:59";
  else if (/\bmorning\b/.test(t)) start = "09:00";
  else if (/\bafternoon\b/.test(t)) start = "14:00";
  else if (/\b(evening|tonight)\b/.test(t)) start = "19:00";
  if (!start) return {};
  let end: string | undefined;
  if ((m = t.match(/\bfor\s+(\w+|\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?)\b/))) {
    const n = parseFloat(m[1]) || toNum(m[1]) || 1;
    const mins = /^h/.test(m[2]) ? n * 60 : n;
    const [h, mm] = start.split(":").map(Number);
    const total = Math.min(23 * 60 + 59, h * 60 + mm + mins);
    end = fmt(Math.floor(total / 60), total % 60);
  }
  return { start, end };
}

// ─── Finance categorization ─────────────────────────────────────────────────

const CATEGORY_WORDS: [string, RegExp][] = [
  ["Housing", /\b(rent|landlord|lease|housing|dorm|apartment|mortgage)\b/],
  ["Utilities", /\b(electric|electricity|power bill|water bill|gas bill|internet|wifi|phone|utility|utilities|mobile plan)\b/],
  ["Groceries", /\b(grocer(y|ies)|supermarket|trader joe|whole foods|costco|aldi|market|produce)\b/],
  ["Dining", /\b(coffee|lunch|dinner|breakfast|restaurant|pizza|burger|sushi|cafe|café|takeout|doordash|uber eats|starbucks|boba|food|drinks?|bar)\b/],
  ["Transport", /\b(uber|lyft|bus|train|metro|subway|gas|fuel|parking|taxi|transit|flight|bike)\b/],
  ["Education", /\b(textbooks?|books?|tuition|course|lab|printing|stationery|notebook|calculator|exam fee|school)\b/],
  ["Software", /\b(spotify|netflix|subscription|software|app|icloud|adobe|chatgpt|notion|github|youtube premium|hulu|disney)\b/],
  ["Health", /\b(gym|pharmacy|doctor|dentist|medicine|health|therapy|vitamins)\b/],
  ["Personal", /\b(haircut|clothes|clothing|shoes|gift|concert|movie|cinema|game|shopping|amazon)\b/],
];
const INCOME_WORDS: [string, RegExp][] = [
  ["Salary", /\b(salary|paycheck|pay ?check|stipend|wage|wages|paid me|payroll|job|work|shift)\b/],
  ["Tutoring", /\b(tutor|tutoring|lesson)\b/],
  ["Scholarship", /\b(scholarship|grant|bursary|financial aid)\b/],
  ["Gift", /\b(gift|birthday|parents|mom|dad|family sent)\b/],
  ["Refund", /\b(refund|reimburse|reimbursement|cashback)\b/],
];
export const EXPENSE_CATEGORIES = ["Housing", "Utilities", "Groceries", "Dining", "Transport", "Education", "Software", "Health", "Personal", "Other"];
export const INCOME_CATEGORIES = ["Salary", "Tutoring", "Scholarship", "Gift", "Refund", "Savings", "Other"];

export function categorize(text: string, type: "income" | "expense"): string {
  const t = text.toLowerCase();
  for (const [cat, re] of type === "income" ? INCOME_WORDS : CATEGORY_WORDS) if (re.test(t)) return cat;
  return "Other";
}
export function looksLikeIncome(text: string) {
  return /\b(got paid|earned|received|income|salary|paycheck|stipend|scholarship|refund|made \$|got \$|deposit|sold|tutoring paid|parents sent|reimburs)/i.test(text);
}
export function looksRecurring(text: string) {
  return /\b(rent|monthly|every month|subscription|phone bill|internet|utilities|netflix|spotify|insurance|membership|per month|\/mo)\b/i.test(text);
}

// ─── Text analysis ──────────────────────────────────────────────────────────

export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-Za-z"“(])/)) {
    const s = raw.trim();
    const w = s.split(" ");
    if (w.length <= 45) {
      out.push(s);
      continue;
    }
    // Unpunctuated speech (live captions): chunk at discourse markers, ~12–30 words each.
    let cur: string[] = [];
    for (const word of w) {
      if (cur.length >= 12 && /^(so|now|and|but|okay|because|which|then)$/i.test(word)) {
        out.push(cur.join(" "));
        cur = [];
      }
      cur.push(word);
      if (cur.length >= 30) {
        out.push(cur.join(" "));
        cur = [];
      }
    }
    if (cur.length) out.push(cur.join(" "));
  }
  return out.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).filter((s) => s.split(" ").length >= 4);
}

function words(s: string) {
  return s.toLowerCase().match(/[a-z][a-z'-]+/g) ?? [];
}

export function titleCase(s: string) {
  return s.replace(/\w[\w'-]*/g, (w, i: number) => (i > 0 && /^(a|an|the|of|and|or|in|on|to|vs|for)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)));
}

/** Frequency-ranked key phrases (bigrams preferred). */
export function keyPhrases(text: string, n = 8): string[] {
  const uni = new Map<string, number>();
  const bi = new Map<string, number>();
  const tri = new Map<string, number>();
  const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const s of sentences(text)) {
    const w = words(s);
    for (let i = 0; i < w.length; i++) {
      const a = w[i];
      if (STOP.has(a) || a.length < 4) continue;
      inc(uni, a);
      const b = w[i + 1];
      if (b && !STOP.has(b) && b.length > 2) {
        inc(bi, `${a} ${b}`);
        const c = w[i + 2];
        if (c && !STOP.has(c) && c.length > 2) inc(tri, `${a} ${b} ${c}`);
      }
    }
  }
  const out: string[] = [];
  // Trigrams first ("byzantine fault tolerance"), then bigrams not already covered by one.
  for (const [p] of [...tri.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1])) {
    if (out.length >= Math.ceil(n / 3)) break;
    out.push(p);
  }
  const bigrams = [...bi.entries()].filter(([p, c]) => c >= 2 && !out.some((t) => t.includes(p))).sort((a, b) => b[1] - a[1]);
  for (const [p] of bigrams) {
    if (out.length >= Math.ceil(n / 2)) break;
    out.push(p);
  }
  const used = new Set(out.flatMap((p) => p.split(" ")));
  for (const [w, c] of [...uni.entries()].sort((a, b) => b[1] - a[1])) {
    if (out.length >= n || c < 2) break;
    if (!used.has(w) && !used.has(w.replace(/s$/, ""))) out.push(w);
  }
  return out;
}

function scoreSentences(text: string) {
  const ss = sentences(text);
  const freq = new Map<string, number>();
  for (const w of words(text)) if (!STOP.has(w) && w.length > 3) freq.set(w, (freq.get(w) ?? 0) + 1);
  return ss.map((s, i) => {
    const w = words(s).filter((x) => !STOP.has(x) && x.length > 3);
    const score = w.reduce((a, x) => a + (freq.get(x) ?? 0), 0) / Math.max(4, w.length) + (i < 2 ? 0.4 : 0) + (/\b(is|are|means|called|defined)\b/.test(s) ? 0.5 : 0) - (/\?$/.test(s) ? 1 : 0);
    return { s, i, score };
  });
}

const FILLER = /^(okay|ok|so|now|alright|all right|right|and|well|um|uh|anyway|also|basically)[,\s]+/i;
export function cleanSentence(s: string) {
  let out = s.trim();
  for (let i = 0; i < 3; i++) out = out.replace(FILLER, "");
  out = out.charAt(0).toUpperCase() + out.slice(1);
  if (!/[.!?…:]$/.test(out)) out += ".";
  return out.length > 220 ? out.slice(0, 217).replace(/\s+\S*$/, "") + "…" : out;
}

export function summarize(text: string, count = 3): string[] {
  return scoreSentences(text)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .sort((a, b) => a.i - b.i)
    .map((x) => cleanSentence(x.s));
}

export function extractDefinitions(text: string): KeyTerm[] {
  const out: KeyTerm[] = [];
  const seen = new Set<string>();
  for (const raw of sentences(text)) {
    if (EXAM_RE.test(raw) || DUE_RE.test(raw)) continue;
    const s = cleanSentence(raw).replace(/\b(\w+)\s+(?:which|that|who)\s+(is|are)\b/i, "$1 $2");
    const m =
      s.match(/^(?:an?\s+|the\s+)?([A-Za-z][\w-]*(?:\s+[\w-]+){0,3}?)\s+(?:is|are|refers to|means|is defined as|describes)\s+(?:just\s+)?(?:an?\s+|the\s+)?(.{12,180}?)[.!]?$/i) ||
      s.match(/(?:called|known as)\s+(?:an?\s+|the\s+)?([A-Za-z][\w-]*(?:\s+[\w-]+){0,2})[,.]/i);
    if (!m) continue;
    const term = m[1].trim();
    const lower = term.toLowerCase();
    if (words(lower).every((w) => STOP.has(w)) || lower.split(" ").length > 4 || seen.has(lower) || /^(it|this|that|there|what|which|he|she|they|we|you|one|each|every)\b/.test(lower)) continue;
    // "X is committed…" is passive voice, not a definition.
    if (m[2] && /^(\w+ed|only|also|just|not|then|now|still|very|really|going|done)\b/i.test(m[2].trim())) continue;
    seen.add(lower);
    const definition = m[2] ? cleanSentence(m[2]).replace(/[.]$/, "") : cleanSentence(s);
    out.push({ term: originalCase(term, text), definition });
  }
  return out;
}

/** Recover how a phrase was written in the source ("AppendEntries", "Raft") instead of naive title case. */
export function originalCase(term: string, text: string) {
  const m = text.match(new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));
  const found = m?.[0] ?? term;
  return /[A-Z]/.test(found.slice(1)) ? found : titleCase(found);
}

export function topicFromText(text: string): string {
  const phrases = keyPhrases(text, 3);
  return phrases.length ? titleCase(phrases[0]) : "Lecture";
}

// ─── Deadline / obligation extraction ───────────────────────────────────────

export type ExtractedDate = { title: string; date: string; start?: string; type: "exam" | "deadline" | "event"; sentence: string };

const EXAM_RE = /\b(midterm|final exam|final|exam|quiz|test)\b/i;
const DUE_RE = /\b(due|deadline|submit|hand in|turn in)\b/i;
const THING_RE = /\b(problem set \w+|problem set|ps\s?\d+|assignment \w+|assignment|homework \w+|homework|essay(?: draft)?|project(?: proposal)?|lab report|report|presentation|paper|reading response)\b/i;

export function extractDeadlines(text: string, ctx: DateParseCtx & { courseCode?: string }): ExtractedDate[] {
  const out: ExtractedDate[] = [];
  for (const s of sentences(text)) {
    const exam = s.match(EXAM_RE);
    const due = DUE_RE.test(s);
    const thing = s.match(THING_RE);
    if (!exam && !(due && thing) && !(due && /\bdue\b/i.test(s))) continue;
    // Split compound sentences ("X is due Tuesday, and the quiz is Friday") so each gets its own date.
    const parts = s.split(/,?\s+and\s+(?=(?:we'll|we will|there|the|a|an|our|your)\b)/i);
    for (const part of parts) {
      const date = parseDate(part, ctx);
      if (!date) continue;
      const e = part.match(EXAM_RE);
      const th = part.match(THING_RE);
      const reading = part.match(/\bread(?:ing)?\s+((?:chapter|section|the|pages?)\s+[\w\s-]{1,30}?)\s+(?:before|by|for)\b/i);
      if (!e && !DUE_RE.test(part) && !reading) continue;
      const isExam = !!e && !(DUE_RE.test(part) && th);
      const code = ctx.courseCode ? `${ctx.courseCode} ` : "";
      if (!isExam && !th && reading) {
        const title = `${code}Reading: ${reading[1].trim()}`;
        if (!out.some((o) => o.title === title)) out.push({ title, date, type: "deadline", sentence: cleanSentence(part) });
        continue;
      }
      const label = isExam ? titleCase(e![1] === "final" ? "Final exam" : e![1]) : th ? titleCase(th[1]) : "Assignment";
      const title = isExam ? `${code}${label}` : `${code}${label} due`;
      const { start } = parseTime(part);
      if (!out.some((o) => o.title === title && o.date === date)) out.push({ title, date, start, type: isExam ? "exam" : "deadline", sentence: cleanSentence(part) });
    }
  }
  return out;
}

// ─── Notes & questions ──────────────────────────────────────────────────────

export function buildLocalNotes(transcript: string, deadlines: ExtractedDate[]) {
  const summary = summarize(transcript, 2);
  const summarySet = new Set(summary);
  const points = scoreSentences(transcript)
    .sort((a, b) => b.score - a.score)
    .map((x) => ({ ...x, s: cleanSentence(x.s) }))
    .filter((x) => !summarySet.has(x.s) && !DUE_RE.test(x.s) && !EXAM_RE.test(x.s))
    .slice(0, 6)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);
  const defs = extractDefinitions(transcript);
  const phrases = keyPhrases(transcript, 10);
  const keyTerms: KeyTerm[] = [...defs];
  const usedSentences = new Set<string>();
  const all = sentences(transcript).filter((s) => !DUE_RE.test(s) && !EXAM_RE.test(s));
  for (const p of phrases) {
    if (keyTerms.length >= 6) break;
    if (keyTerms.some((k) => k.term.toLowerCase().includes(p) || p.includes(k.term.toLowerCase()))) continue;
    // One sentence per term, so questions never have two identical "definitions".
    const ctxSentence = all.find((s) => s.toLowerCase().includes(p) && !usedSentences.has(s));
    if (!ctxSentence) continue;
    usedSentences.add(ctxSentence);
    keyTerms.push({ term: originalCase(p, transcript), definition: cleanSentence(ctxSentence) });
  }
  const bold = (s: string) => {
    let out = s;
    for (const k of keyTerms.slice(0, 6)) {
      const re = new RegExp(`\\b(${k.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
      if (!/\*\*/.test(out)) out = out.replace(re, "**$1**");
    }
    return out;
  };
  let md = `## Summary\n${summary.join(" ")}\n\n## Key points\n${points.map((p) => `- ${bold(p)}`).join("\n")}`;
  if (keyTerms.length) md += `\n\n## Key terms\n${keyTerms.map((k) => `- **${k.term}** — ${k.definition}`).join("\n")}`;
  if (deadlines.length) md += `\n\n## Mentioned deadlines\n${deadlines.map((d) => `- **${d.title}** — ${d.sentence}`).join("\n")}`;
  return { summary: summary.join(" "), notes: md, keyTerms };
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Build multiple-choice questions from key terms, drawing distractors from a wider pool. */
export function buildLocalQuestions(keyTerms: KeyTerm[], transcript: string, pool: KeyTerm[], count: number, seed = Date.now()): Question[] {
  const qs: Question[] = [];
  // Distractors come from the same lecture first, then the (course-ordered) pool — plausible wrong answers.
  const extra = pool.filter((p) => !keyTerms.some((k) => k.term.toLowerCase() === p.term.toLowerCase()));
  const pick = <T,>(near: T[], far: T[], ok: (x: T) => boolean, salt: number) => [...shuffle(near.filter(ok), seed + salt), ...far.filter(ok)].slice(0, 3);
  const distractTerms = (answer: string) => pick(keyTerms.map((k) => k.term), extra.map((k) => k.term), (t) => t.toLowerCase() !== answer.toLowerCase(), answer.length);
  const distractDefs = (answer: string) => pick(keyTerms.map((k) => k.definition), extra.map((k) => k.definition), (d) => d !== answer, answer.length);
  const mk = (question: string, correct: string, wrong: string[], explanation: string): Question | null => {
    if (wrong.length < 2) return null;
    const options = shuffle([correct, ...wrong], seed + question.length);
    return { id: `q-${Math.random().toString(36).slice(2, 9)}`, question, options, answerIndex: options.indexOf(correct), explanation };
  };
  keyTerms.forEach((k, i) => {
    const q =
      i % 2 === 0
        ? mk(`Which term best matches this description: “${k.definition.replace(/\.$/, "")}”?`, k.term, distractTerms(k.term), `${k.term}: ${k.definition}`)
        : mk(`What best describes “${k.term}”?`, k.definition, distractDefs(k.definition), `${k.term} — ${k.definition}`);
    if (q) qs.push(q);
  });
  // Cloze questions from the strongest sentences.
  for (const { s } of scoreSentences(transcript).sort((a, b) => b.score - a.score)) {
    if (qs.length >= count) break;
    const k = keyTerms.find((t) => s.toLowerCase().includes(t.term.toLowerCase()));
    if (!k) continue;
    const blanked = cleanSentence(s).replace(new RegExp(k.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), "_____");
    if (qs.some((q) => q.question.includes(blanked))) continue;
    const q = mk(`Fill in the blank: ${blanked}`, k.term, distractTerms(k.term), cleanSentence(s));
    if (q) qs.push(q);
  }
  return qs.slice(0, count);
}

// ─── Course detection ───────────────────────────────────────────────────────

export function detectCourse(text: string, courses: Course[], lectures: Lecture[]): { courseId: string; confidence: number } | null {
  const hay = text.toLowerCase();
  let best: { courseId: string; score: number } | null = null;
  let total = 0;
  for (const c of courses) {
    let score = hay.includes(c.code.toLowerCase()) ? 6 : 0;
    const vocab = new Set<string>();
    for (const w of words(`${c.name} ${c.weeks.map((w) => w.title + " " + w.chapters.map((ch) => ch.title).join(" ")).join(" ")}`)) if (!STOP.has(w) && w.length > 3) vocab.add(w);
    for (const l of lectures.filter((x) => x.courseId === c.id)) for (const k of l.keyTerms ?? []) for (const w of words(k.term)) if (!STOP.has(w) && w.length > 3) vocab.add(w);
    for (const w of vocab) if (hay.includes(w)) score += 1;
    total += score;
    if (!best || score > best.score) best = { courseId: c.id, score };
  }
  if (!best || best.score < 2) return null;
  return { courseId: best.courseId, confidence: total ? best.score / total : 0 };
}
