"use client";
// Multi-agent runtime. A router picks a specialist (study / finance / calendar / planner);
// the specialist calls shared tools and writes the reply. With a Gemini key the model plans
// tool calls (JSON protocol, works for Gemma too); without one a local rule engine does.

import { getDB, uid, type AgentId, type Attachment, type ChatMessage, type ToolStep } from "./db";
import { addDaysISO, daysBetween, fmtDate, fmtTime, isoDate, monthKey, relativeDay } from "./date";
import { EXPENSE_CATEGORIES, categorize, looksLikeIncome, looksRecurring, parseAmount, parseDate, parseTime, sentences, STOP } from "./nlp";
import { TOOLS, executeTool, financeSnapshot, money, obligationStatus, stripMd, type ToolResult } from "./tools";
import { chat, extractJSON, llmAvailable, modelLabel } from "./gemini";

export const AGENT_META: Record<AgentId, { name: string; short: string; icon: string; tint: string; blurb: string }> = {
  router: { name: "Router", short: "Router", icon: "hub", tint: "bg-surface-variant text-secondary", blurb: "Decides who should handle it" },
  study: { name: "Study agent", short: "Study", icon: "menu_book", tint: "bg-primary-fixed text-on-primary-fixed-variant", blurb: "Notes, quizzes, explanations, study plans" },
  finance: { name: "Finance agent", short: "Finance", icon: "account_balance_wallet", tint: "bg-secondary-container text-on-secondary-fixed-variant", blurb: "Expenses, income, budgets, recurring bills" },
  calendar: { name: "Calendar agent", short: "Calendar", icon: "calendar_month", tint: "bg-tertiary-fixed text-on-tertiary-fixed-variant", blurb: "Events, deadlines, free time" },
  planner: { name: "Planner", short: "Planner", icon: "auto_awesome", tint: "bg-surface-container-high text-primary", blurb: "Cross-agent overviews and priorities" },
  lecture: { name: "Lecture agent", short: "Lecture", icon: "graphic_eq", tint: "bg-error-container text-on-error-container", blurb: "Turns recordings into filed notes" },
};

export type TurnEvent =
  | { type: "route"; agent: AgentId; reason: string; live: boolean }
  | { type: "step"; step: ToolStep }
  | { type: "status"; label: string };

export type TurnResult = { agent: AgentId; reply: string; steps: ToolStep[]; attachments: Attachment[]; live: boolean; notice?: string };

/** Undo callbacks for steps taken this session (not persisted). */
export const undoRegistry = new Map<string, () => void>();

// ─── Routing ────────────────────────────────────────────────────────────────

const ROUTE_RULES: [Exclude<AgentId, "router" | "lecture">, RegExp, number][] = [
  ["finance", /\$|\b\d+(\.\d{2})?\s?(dollars|bucks)\b/, 3],
  ["finance", /\b(spent|spend|spending|paid|pay|bought|buy|purchase|expense|expenses|income|salary|stipend|paycheck|budget|balance|money|rent|bill|bills|cost|afford|savings|save|transaction|subscription|owe|cash|earned|refund|finance|financial|groceries|netflix|spotify)\b/, 2],
  ["calendar", /\b(schedule|calendar|event|meeting|appointment|remind me|reschedule|move|cancel|free time|free on|busy|agenda|what's on|whats on|when is|when's|when are|due|deadline|tomorrow|tonight|next week|this week|today)\b/, 2],
  ["calendar", /\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b\d{1,2}(:\d{2})?\s?(am|pm)\b/, 1],
  ["study", /\b(notes?|lecture|lectures|quiz me|test me|practice|questions?|flashcards?|explain|summari[sz]e|summary|recap|chapter|study|learn|concept|course|courses|understand|definition|define|what is|what are|how does|why does|revise|review)\b/, 2],
  ["planner", /\b(plan my|my week|my day|what should i|prioriti[sz]e|overview|how am i doing|catch me up|focus on|week ahead|everything|priorities)\b/, 4],
];

export function routeLocal(text: string): { agent: Exclude<AgentId, "router" | "lecture">; reason: string } {
  const t = text.toLowerCase();
  if (/\bstudy plan\b|\bplan (for|my) .*(exam|midterm|final|quiz|test)\b|\bprepare for\b/.test(t)) return { agent: "study", reason: "study planning" };
  if (/\b(quiz|test) me\b/.test(t)) return { agent: "study", reason: "practice request" };
  if (/\bwhen('s| is| are)\b.*\b(exam|midterm|final|quiz|test|due)\b/.test(t)) return { agent: "calendar", reason: "deadline lookup" };
  // "Add study group Thursday 4-6pm": a scheduling verb + a date/time (and no money) is a calendar job,
  // even when the event name mentions studying.
  const hasMoney = /\$|\b\d+(\.\d{2})?\s?(dollars|bucks)\b/.test(t) || /\b(spent|paid|bought|expense|income)\b/.test(t);
  if (!hasMoney && /\b(add|schedule|book|put|create|set up|block|move|reschedule|push|cancel|remind me)\b/.test(t) && (parseDate(text) || parseTime(text).start)) return { agent: "calendar", reason: "scheduling request" };
  if (/\b(free|available)\b.*\b(today|tomorrow|tonight|(mon|tues|wednes|thurs|fri|satur|sun)day)\b|\bwhen am i free\b/.test(t)) return { agent: "calendar", reason: "free-time lookup" };
  // "coffee 4.50": an amount next to something we can categorize is a ledger entry.
  if (parseAmount(text) != null && (categorize(text, "expense") !== "Other" || looksLikeIncome(text))) return { agent: "finance", reason: "money-related" };
  const scores: Record<string, number> = { finance: 0, calendar: 0, study: 0, planner: 0 };
  for (const [agent, re, w] of ROUTE_RULES) if (re.test(t)) scores[agent] += w;
  // Course vocabulary pulls toward study.
  const db = getDB();
  for (const l of db.lectures) for (const k of l.keyTerms ?? []) if (t.includes(k.term.toLowerCase())) scores.study += 2;
  if (db.courses.some((c) => t.includes(c.code.toLowerCase()))) scores.study += 1;
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] === 0) return { agent: "planner", reason: "general request" };
  const labels: Record<string, string> = { finance: "money-related", calendar: "schedule-related", study: "about your coursework", planner: "spans several areas" };
  return { agent: best[0] as "finance", reason: labels[best[0]] };
}

// ─── Turn runner ────────────────────────────────────────────────────────────

type Exec = (tool: string, args: Record<string, unknown>) => Promise<ToolResult>;

export async function runTurn(history: ChatMessage[], text: string, emit: (e: TurnEvent) => void, forceAgent?: AgentId): Promise<TurnResult> {
  const steps: ToolStep[] = [];
  const attachments: Attachment[] = [];
  const exec: Exec = async (tool, args) => {
    const def = TOOLS.find((t) => t.name === tool);
    emit({ type: "status", label: def ? `${def.label}…` : "Working…" });
    const r = await executeTool(tool, args);
    const step: ToolStep = { id: uid("step"), tool, label: def?.label ?? tool, args, ok: r.ok, summary: r.summary };
    if (r.undo) undoRegistry.set(step.id, r.undo);
    steps.push(step);
    if (r.attachment && !attachments.some((a) => JSON.stringify(a) === JSON.stringify(r.attachment))) attachments.push(r.attachment);
    emit({ type: "step", step });
    return r;
  };

  if (llmAvailable()) {
    try {
      return await runLLM(history, text, emit, exec, steps, attachments, forceAgent);
    } catch (e) {
      console.warn("LLM turn failed — falling back to local engine", e);
      // The model already changed data before failing: rerunning locally would apply the change twice.
      if (steps.some((s) => s.ok && !/^(get|list|search|next|find)/.test(s.tool))) {
        const agent = forceAgent && forceAgent !== "router" ? forceAgent : routeLocal(text).agent;
        return { agent, reply: steps.map((s) => s.summary).join("\n\n"), steps, attachments, live: true, notice: `Action completed, but ${modelLabel()} failed before replying: ${(e as Error).message.slice(0, 120)}` };
      }
      const r = await runLocalTurn(text, emit, exec, forceAgent);
      return { ...r, steps, attachments, notice: `Answered locally — ${modelLabel()} error: ${(e as Error).message.slice(0, 120)}` };
    }
  }
  const r = await runLocalTurn(text, emit, exec, forceAgent);
  return { ...r, steps, attachments };
}

async function runLocalTurn(text: string, emit: (e: TurnEvent) => void, exec: Exec, forceAgent?: AgentId) {
  const route = forceAgent && forceAgent !== "router" ? { agent: forceAgent, reason: "direct" } : routeLocal(text);
  emit({ type: "route", agent: route.agent, reason: route.reason, live: false });
  await new Promise((r) => setTimeout(r, 280)); // let the routing animation breathe
  const fn = { finance: financeLocal, calendar: calendarLocal, study: studyLocal, planner: plannerLocal, lecture: plannerLocal, router: plannerLocal }[route.agent];
  const reply = await fn(text, exec);
  return { agent: route.agent, reply, steps: [], attachments: [], live: false };
}

// ─── LLM planner ────────────────────────────────────────────────────────────

function contextBlock() {
  const db = getDB();
  const today = isoDate();
  const now = new Date();
  const week = Math.floor(daysBetween(db.settings.termStart, today) / 7) + 1;
  const upcoming = TOOLS.find((t) => t.name === "listEvents")!.run({ from: today, to: addDaysISO(today, 14) }) as ToolResult;
  const snap = financeSnapshot();
  return [
    `Today is ${now.toLocaleDateString("en-US", { weekday: "long" })} ${today}, local time ${now.toTimeString().slice(0, 5)}. Term started ${db.settings.termStart} (now week ${week}). Currency ${db.settings.currency}.`,
    `Student: ${db.user.name}.`,
    `Courses: ${db.courses.map((c) => `${c.id} = ${c.code} ${c.name}`).join("; ")}`,
    `Lectures (id | course | title | date): ${db.lectures.map((l) => `${l.id} | ${l.courseId} | ${l.title} | ${l.date}`).join("; ")}`,
    `Next 14 days (id | date time | title | type): ${((upcoming.data as { id: string; date: string; start?: string; title: string; type: string }[]) ?? []).map((e) => `${e.id} | ${e.date}${e.start ? " " + e.start : ""} | ${e.title} | ${e.type}`).join("; ") || "none"}`,
    `Study plans for exams: ${db.studyPlans.map((p) => p.examEventId).join(", ") || "none"}`,
    `Recurring bills (id | title | amount | status): ${db.obligations.filter((o) => o.active).map((o) => { const s = obligationStatus(o); return `${o.id} | ${o.title} | ${o.amount} | ${s.paid ? "paid" : `unpaid, due ${s.due}`}`; }).join("; ") || "none"}`,
    `Balance ${snap.balance.toFixed(2)}; this month spent ${snap.spent.toFixed(2)}, income ${snap.income.toFixed(2)}. Budgets: ${db.budgets.map((b) => `${b.category} ${b.limit}`).join(", ")}`,
    `Recent transactions (id | date | description | signed amount): ${[...db.financeTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10).map((t) => `${t.id} | ${t.date} | ${t.description ?? t.category} | ${t.type === "income" ? "+" : "-"}${t.amount}`).join("; ")}`,
  ].join("\n");
}

function systemPrompt(forceAgent?: AgentId) {
  const tools = TOOLS.map((t) => `- ${t.name}${t.params} — ${t.description} [${t.agents.join("/")}]`).join("\n");
  return `You are BaseCamp, a proactive assistant that coordinates specialist agents for a university student:
- study: notes, explanations grounded in lecture notes, quizzes, practice questions, study plans
- finance: expenses, income, balance, budgets, recurring bills
- calendar: events, deadlines, free time, rescheduling
- planner: cross-domain overviews and priorities
${forceAgent ? `The user is talking to the ${forceAgent} agent directly.` : "First choose the single best agent."}

Reply ONLY with one JSON object: {"agent":"study|finance|calendar|planner","calls":[{"tool":"toolName","args":{}}],"reply":"markdown text"}
Protocol:
- Use tools for every lookup or change. Never invent ids, amounts, dates or notes.
- If you need tool results before answering, return "calls" with an empty "reply"; results come back and you continue.
- When you have what you need, return "calls": [] and the final "reply".
- Resolve relative dates ("next Friday") to YYYY-MM-DD and times to HH:MM (24h) yourself.
- For concept questions, fetch notes first (getNotes/searchNotes) and answer from them; say so if the notes don't cover it.
- Replies: warm, concise (≤120 words), markdown (bold, short bullet lists). Address the student by first name occasionally.
- Be proactive: when relevant add ONE next step (e.g. "Want me to build a study plan?" or noting an unpaid recurring bill).
- Don't restate data that UI cards will show (transactions, events, quizzes appear as cards under your reply).

Tools:
${tools}

Context:
${contextBlock()}`;
}

type Plan = { agent?: string; calls?: { tool: string; args?: Record<string, unknown> }[]; reply?: string };

async function runLLM(history: ChatMessage[], text: string, emit: (e: TurnEvent) => void, exec: Exec, steps: ToolStep[], attachments: Attachment[], forceAgent?: AgentId): Promise<TurnResult> {
  const turns = history.slice(-10).map((m) => ({ role: m.role, text: m.role === "model" && m.steps?.length ? `${m.text}\n(actions taken: ${m.steps.map((s) => s.summary).join("; ")})` : m.text }));
  turns.push({ role: "user", text });
  let agent: AgentId = forceAgent && forceAgent !== "router" ? forceAgent : "planner";
  let routed = false;
  emit({ type: "status", label: "Routing…" });
  for (let i = 0; i < 4; i++) {
    const { text: raw } = await chat(turns, { systemInstruction: systemPrompt(forceAgent), json: true, temperature: 0.35 });
    const plan = extractJSON<Plan>(raw);
    if (!routed) {
      const a = (plan.agent ?? "").toLowerCase();
      if (!forceAgent && ["study", "finance", "calendar", "planner"].includes(a)) agent = a as AgentId;
      else if (!forceAgent) agent = routeLocal(text).agent;
      emit({ type: "route", agent, reason: "chosen by the model", live: true });
      routed = true;
    }
    const calls = (plan.calls ?? []).filter((c) => TOOLS.some((t) => t.name === c.tool)).slice(0, 5);
    if (!calls.length || i === 3) {
      const reply = plan.reply?.trim() || steps.map((s) => s.summary).join("\n") || "Done.";
      return { agent, reply, steps, attachments, live: true };
    }
    turns.push({ role: "model", text: JSON.stringify({ agent, calls }) });
    const results: string[] = [];
    for (const c of calls) {
      const r = await exec(c.tool, c.args ?? {});
      results.push(`${c.tool} → ${r.ok ? "ok" : "failed"}: ${r.summary}${r.data ? `\n${JSON.stringify(r.data).slice(0, 2500)}` : ""}`);
    }
    turns.push({ role: "user", text: `TOOL RESULTS:\n${results.join("\n\n")}\n\nContinue: return more calls, or calls: [] with the final reply.` });
  }
  return { agent, reply: steps.map((s) => s.summary).join("\n"), steps, attachments, live: true };
}

// ─── Local specialists ──────────────────────────────────────────────────────

const firstName = () => getDB().user.name.split(" ")[0];

function stripCommand(text: string, extra: RegExp[] = []) {
  let t = ` ${text} `;
  const pats = [
    /\b(hey|hi|please|pls|can you|could you|would you|i want to|i'd like to|i need to|help me|for me|thanks|thank you)\b/gi,
    /\$\s?\d[\d,]*(\.\d+)?|\b\d[\d,]*(\.\d+)?\s?(dollars?|bucks|usd)\b/gi,
    /\b(today|tonight|tomorrow|yesterday|day after tomorrow|next week|this week|next month|end of (the )?(week|month))\b/gi,
    /\b(on |this |next |by )?(mon|tues|wednes|thurs|fri|satur|sun)day\b/gi,
    /\b(at|from|by|until|til|till)\s+\d{1,2}(:\d{2})?\s?(am|pm)?(\s?(-|–|to)\s?\d{1,2}(:\d{2})?\s?(am|pm)?)?/gi,
    /\b\d{1,2}(:\d{2})?\s?(am|pm)?\s?(-|–)\s?\d{1,2}(:\d{2})?\s?(am|pm)\b/gi,
    /\b\d{1,2}(:\d{2})?\s?(am|pm)(\s?(-|–|to)\s?\d{1,2}(:\d{2})?\s?(am|pm))?\b/gi,
    /\bfor\s+(\d+|an?|one|two|three)\s+(hours?|hrs?|minutes?|mins?)\b/gi,
    /\b(on|by)\s+the\s+\d{1,2}(st|nd|rd|th)\b|\bin\s+\w+\s+(days?|weeks?)\b|\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/gi,
    /\b(on\s+|by\s+)?(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?)\.?\s+\d{1,2}(st|nd|rd|th)?(,?\s+\d{4})?\b/gi,
    /\b(noon|midnight|morning|afternoon|evening)\b/gi,
    ...extra,
  ];
  for (const p of pats) t = t.replace(p, " ");
  return t.replace(/\s+/g, " ").replace(/^[\s,.:;-]+|[\s,.:;?!-]+$/g, "").trim();
}

function topicOf(text: string) {
  const m = text.match(/\b(?:on|about|for|regarding|of|covering)\s+(.+)$/i);
  const raw = (m ? m[1] : text).replace(/[?.!]/g, "");
  const kept = raw.split(/\s+/).filter((w) => !STOP.has(w.toLowerCase()) && !/^(quiz|test|me|questions?|practice|notes?|summari[sz]e|summary|recap|explain|lecture|my|plan|study|flashcards?|generate|make|write|create|more)$/i.test(w));
  return kept.join(" ");
}

async function financeLocal(text: string, x: Exec): Promise<string> {
  const t = text.toLowerCase();
  const amount = parseAmount(text);
  const date = parseDate(text) ?? undefined;
  const db = getDB();
  const ob = db.obligations.find((o) => o.active && (t.includes(o.title.toLowerCase()) || t.includes(o.title.split(" ")[0].toLowerCase())));

  if (/\b(did|have) i (pay|paid)\b|\bis (my |the )?\w+ paid\b|\b(what|which) bills\b|\bunpaid\b|\brecurring\b/.test(t)) {
    const r = await x("listObligations", {});
    const list = r.data as ({ id: string; title: string; amount: number } & ReturnType<typeof obligationStatus>)[];
    const hit = ob ? list.find((o) => o.id === ob.id) : undefined;
    if (hit) return hit.paid ? `Yes — **${hit.title}** is marked paid for ${new Date().toLocaleDateString("en-US", { month: "long" })}. ✓` : `Not yet — **${hit.title}** (${money(hit.amount)}) was due ${relativeDay(hit.due)}. Say “paid ${hit.title.toLowerCase()}” and I'll log it.`;
    const unpaid = list.filter((o) => !o.paid);
    return unpaid.length ? `You have **${unpaid.length} unpaid** this month: ${unpaid.map((o) => `${o.title} (${money(o.amount)}, ${o.overdue ? "overdue" : `due ${relativeDay(o.due)}`})`).join(", ")}.` : "Every recurring bill is paid this month. Nice work.";
  }
  if (/\b(remove|delete|undo|take off|get rid of|scratch)\b/.test(t) && !/\bbudget\b/.test(t)) {
    const r = await x("removeTransaction", { query: stripCommand(text, [/\b(remove|delete|undo|take off|get rid of|scratch|the|my|last|expense|transaction|income|entry|charge|payment)\b/gi]), amount: amount ?? undefined, date });
    return r.ok ? `Done — ${r.summary.charAt(0).toLowerCase() + r.summary.slice(1)}. You can undo it from the step above.` : "I couldn't find a matching transaction — try including the amount or what it was for.";
  }
  if (/\bbudget\b/.test(t) && amount != null) {
    const cat = EXPENSE_CATEGORIES.find((c) => t.includes(c.toLowerCase())) ?? categorize(text, "expense");
    const r = await x("setBudget", { category: cat === "Other" ? stripCommand(text, [/\b(set|budget|my|a|to|of|limit|monthly|per month)\b/gi]) || "Other" : cat, limit: amount });
    const s = financeSnapshot();
    const spentCat = s.categories.find(([c]) => c.toLowerCase() === cat.toLowerCase())?.[1] ?? 0;
    return `${r.summary}. You've spent ${money(spentCat)} on it so far this month.`;
  }
  if (ob && /\b(paid|pay|payed|settled)\b/.test(t) && (amount == null || Math.abs(amount - ob.amount) < 1)) {
    const r = await x("markObligationPaid", { id: ob.id });
    return r.ok ? `Logged **${ob.title}** (${money(ob.amount)}) as paid for this month — I'll check in again next month.` : r.summary;
  }
  if (amount != null && /\b(every month|monthly|each month|a month|per month|remind me to pay|remember)\b/.test(t) && !/\b(spent|bought)\b/.test(t)) {
    const title = stripCommand(text, [/\b(remind me to pay|remember( that)?|my|is|every month|monthly|each month|a month|per month|on the|due|bill|costs?|pay)\b/gi, /\b\d{1,2}(st|nd|rd|th)\b/gi]) || "Bill";
    const day = text.match(/\b(\d{1,2})(st|nd|rd|th)\b/);
    const r = await x("addObligation", { title, amount, dueDay: day ? +day[1] : date ? +date.slice(8) : 1 });
    return `${r.summary}. When it's due I'll ask whether you've paid and offer to log it.`;
  }
  if (amount != null && !/\b(how much|what('s| is)|show|list)\b/.test(t)) {
    const income = looksLikeIncome(text);
    const description = cleanDescription(text) || (income ? "Income" : "Expense");
    const r = await x("addTransaction", { amount, type: income ? "income" : "expense", description, date, recurring: looksRecurring(text) });
    if (!r.ok) return r.summary;
    const d = r.data as { tx: { category: string; amount: number }; learnedObligation?: { title: string } | null; paidObligation?: string };
    let reply = income ? `Nice — added **${money(d.tx.amount)}** income (${d.tx.category}).` : `Logged **${money(d.tx.amount)}** for ${keepCase(description, text)} under ${d.tx.category}.`;
    if (d.paidObligation) reply += ` That covers **${d.paidObligation}** for this month.`;
    if (d.learnedObligation) reply += `\n\nLooks recurring, so I'll remember **${d.learnedObligation.title}** and check in when it's due next month.`;
    const b = getDB().budgets.find((bb) => bb.category === d.tx.category);
    if (b && !income) {
      const spent = financeSnapshot().categories.find(([c]) => c === b.category)?.[1] ?? 0;
      if (spent > b.limit * 0.85) reply += `\n\nHeads up: ${b.category} is at **${Math.round((spent / b.limit) * 100)}%** of its ${money(b.limit)} budget.`;
    }
    return reply;
  }
  if (/\b(spend|spent|spending|expenses?|purchases?|transactions?|income|earn|earned)\b/.test(t) && /\b(on|show|list|recent|last|what|how much|this month|last month)\b/.test(t)) {
    const cat = EXPENSE_CATEGORIES.find((c) => t.includes(c.toLowerCase())) ?? (categorize(text, "expense") !== "Other" ? categorize(text, "expense") : undefined);
    const last = /\blast month\b/.test(t);
    const month = last ? monthKey(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)) : /\b(all|ever|total)\b/.test(t) ? undefined : monthKey();
    const type = /\b(income|earn|earned)\b/.test(t) ? "income" : /\b(spend|spent|expenses?|purchases?)\b/.test(t) ? "expense" : undefined;
    const r = await x("listTransactions", { month, category: cat, type });
    const d = r.data as { count: number; total: number };
    return d.count ? `${cat ? `**${cat}**` : type === "income" ? "Income" : "Spending"} ${last ? "last month" : month ? "this month" : "overall"}: **${money(Math.abs(d.total))}** across ${d.count} transaction${d.count === 1 ? "" : "s"}.` : "Nothing recorded for that yet.";
  }
  const r = await x("getBalance", {});
  const s = r.data as ReturnType<typeof financeSnapshot>;
  const unpaid = getDB().obligations.filter((o) => o.active && !obligationStatus(o).paid);
  let reply = `You have **${money(s.balance)}** available. This month you've spent **${money(s.spent)}** and earned **${money(s.income)}** (net ${s.net >= 0 ? "+" : "−"}${money(Math.abs(s.net))}).`;
  if (s.categories.length) reply += `\n\nTop spending: ${s.categories.slice(0, 3).map(([c, v]) => `${c} ${money(v)}`).join(" · ")}.`;
  if (unpaid.length) reply += `\n\nStill unpaid this month: ${unpaid.map((o) => `**${o.title}** (${money(o.amount)})`).join(", ")}.`;
  return reply;
}

/** Lower-case the first letter only if the user typed it that way (keeps "Trader Joe's", lowers "Lunch"). */
function keepCase(desc: string, original: string) {
  const lower = desc.charAt(0).toLowerCase() + desc.slice(1);
  return original.includes(lower) ? lower : desc;
}

function cleanDescription(text: string) {
  const d = stripCommand(text, [
    /\b(i|i've|ive|just|spent|spend|paid|pay|bought|buy|got|get|received|earned|made|add|added|log|record|an?|the|my|expense|expenses|income|of|on|for|at|to|was|it|cost|costs|from|in|money|me|some|monthly|every month|recurring)\b/gi,
    /(?<![\w'])\d+(\.\d{1,2})?(?![\w'])/g, // a bare amount ("spent 12 on lunch")
  ]);
  return d ? d.charAt(0).toUpperCase() + d.slice(1) : "";
}

async function calendarLocal(text: string, x: Exec): Promise<string> {
  const t = text.toLowerCase();
  const db = getDB();
  const date = parseDate(text, { termStart: db.settings.termStart });
  const time = parseTime(text);

  if (/\bwhen('s| is| are| do)?\b|\bwhat('s| is) due\b|\bupcoming\b|\bdeadlines?\b|\bnext (exam|midterm|quiz|test)\b/.test(t) && /\b(exam|midterm|final|quiz|test|due|deadline|essay|problem set|assignment|project)s?\b/.test(t)) {
    const type = /\b(exam|midterm|final|quiz|test)\b/.test(t) && !/\bdue\b/.test(t) ? "exam" : undefined;
    const r = await x("nextDeadlines", { days: 45, type });
    let list = r.data as { id: string; title: string; date: string; start?: string; inDays: number; hasPlan: boolean; type: string }[];
    const q = stripCommand(text, [/\b(when|is|are|my|the|next|what's|whats|what|due|exam|test|upcoming|deadlines?|do i have|have)\b/gi]).toLowerCase();
    const filtered = q ? list.filter((e) => q.split(" ").some((w) => w.length > 2 && e.title.toLowerCase().includes(w))) : [];
    if (filtered.length) list = filtered;
    if (!list.length) return "Nothing like that on your calendar in the next few weeks. 🎉";
    const head = list[0];
    let reply = `Your ${list.length === 1 ? "next one" : "next"} is **${head.title}** — ${fmtDate(head.date, { weekday: "long", month: "short", day: "numeric" })}${head.start ? ` at ${fmtTime(head.start)}` : ""} (${relativeDay(head.date)}).`;
    if (list.length > 1) reply += `\n\nAfter that:\n${list.slice(1, 4).map((e) => `- ${e.title} — ${relativeDay(e.date)}`).join("\n")}`;
    const needsPlan = list.find((e) => e.type === "exam" && !e.hasPlan && e.inDays > 1);
    if (needsPlan) reply += `\n\nWant me to build a study plan for **${needsPlan.title}**? Just say “make a study plan”.`;
    else if (head.hasPlan) reply += `\n\nYour study plan for it is already on the calendar.`;
    return reply;
  }
  if (/\b(free|available|open slot|free time|when can i)\b/.test(t)) {
    const r = await x("findFreeTime", { date: date ?? isoDate(), duration: /\b(\d+)\s*(hours?|hrs?)\b/.test(t) ? +t.match(/\b(\d+)\s*(hours?|hrs?)\b/)![1] * 60 : 60 });
    const d = r.data as { date: string; slots: string[] };
    if (!d.slots.length) return `You're fully booked ${relativeDay(d.date)}.`;
    const windows = compressSlots(d.slots);
    return `You're free ${relativeDay(d.date)}: ${windows.map((w) => `**${w}**`).join(", ")}. Want me to block one of those?`;
  }
  if (/\b(cancel|delete|remove|clear|drop)\b/.test(t)) {
    const r = await x("deleteEvent", { query: stripCommand(text, [/\b(cancel|delete|remove|clear|drop|my|the|event|from|calendar|on)\b/gi]), date: date ?? undefined });
    return r.ok ? `${r.summary}. Undo is on the step above if that was a mistake.` : "I couldn't find that event — what's it called?";
  }
  if (/\b(move|reschedule|push|postpone|shift|change)\b/.test(t)) {
    const [before, after = ""] = text.split(/\bto\b(?!.*\bto\b)/i);
    const newDate = parseDate(after, { termStart: db.settings.termStart }) ?? undefined;
    const newTime = parseTime(after);
    const r = await x("updateEvent", { query: stripCommand(before, [/\b(move|reschedule|push|postpone|shift|change|my|the|event|back)\b/gi]), date: newDate, start: newTime.start, end: newTime.end });
    return r.ok ? `${r.summary}.` : "I couldn't find that event to move.";
  }
  if (/\b(schedule|add|create|book|set up|put|remind me|block|plan a|new event|meeting|appointment)\b/.test(t) || (date && time.start)) {
    const type = /\b(exam|midterm|final|quiz|test)\b/.test(t) ? "exam" : /\b(due|deadline|submit)\b/.test(t) ? "deadline" : /\b(study|review|revise)\b/.test(t) ? "study" : /\b(class|lecture|lab|seminar|tutorial)\b/.test(t) ? "class" : /\b(doctor|dentist|gym|haircut|call|dinner|lunch|party|birthday)\b/.test(t) ? "personal" : "event";
    let title = stripCommand(text, [/\b(schedule|add|create|book|set up|put|remind me( to)?|block( out)?|new|an?|event|to my calendar|on my calendar|in my calendar|my calendar|calendar|on|at|for)\b/gi]);
    title = title ? title.charAt(0).toUpperCase() + title.slice(1) : "New event";
    const course = db.courses.find((c) => t.includes(c.code.toLowerCase()));
    const r = await x("createEvent", { title, date: date ?? isoDate(), start: time.start, end: time.end, type, courseId: course?.id });
    if (!r.ok) return r.summary;
    const clash = time.start ? (await x("listEvents", { from: date ?? isoDate(), to: date ?? isoDate() })).data as { title: string; start?: string; end?: string }[] : [];
    const overlap = clash.filter((e) => e.title !== title && e.start && time.start && e.start <= time.start && (e.end ?? e.start) > time.start);
    return `Done — **${title}** is on your calendar ${relativeDay(date ?? isoDate())}${time.start ? ` at ${fmtTime(time.start)}` : ""}.${overlap.length ? `\n\nHeads up: it overlaps with **${overlap[0].title}**.` : ""}`;
  }
  const from = date ?? isoDate();
  const to = /\b(week|next few days|coming days)\b/.test(t) ? addDaysISO(from, 6) : from;
  const r = await x("listEvents", { from, to });
  const list = r.data as { title: string; date: string; start?: string; type: string }[];
  if (!list.length) return `Nothing scheduled ${from === to ? relativeDay(from) : "this week"} — a clear runway.`;
  return `${from === to ? `${relativeDay(from)[0].toUpperCase()}${relativeDay(from).slice(1)}` : "This week"} you have **${list.length}** thing${list.length === 1 ? "" : "s"}:\n${list.slice(0, 7).map((e) => `- ${from === to ? "" : `${fmtDate(e.date, { weekday: "short" })} · `}${e.start ? `${fmtTime(e.start)} ` : ""}${e.title}`).join("\n")}`;
}

function compressSlots(slots: string[]) {
  const toMin = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
  const out: string[] = [];
  let start = slots[0];
  let prev = slots[0];
  for (const s of [...slots.slice(1), "99:99"]) {
    if (toMin(s) - toMin(prev) !== 30) {
      out.push(start === prev ? `from ${fmtTime(start)}` : `${fmtTime(start)}–${fmtTime(`${String(Math.floor((toMin(prev) + 60) / 60)).padStart(2, "0")}:${String((toMin(prev) + 60) % 60).padStart(2, "0")}`)}`);
      start = s;
    }
    prev = s;
  }
  return out.slice(0, 4);
}

async function studyLocal(text: string, x: Exec): Promise<string> {
  const t = text.toLowerCase();
  const topic = topicOf(text);
  const course = getDB().courses.find((c) => t.includes(c.code.toLowerCase()) || t.includes(c.name.toLowerCase()));

  if (/\bstudy plan\b|\bplan (for|my)\b|\bprepare for\b|\bhelp me study for\b/.test(t)) {
    const r = await x("createStudyPlan", { query: topic || text, courseId: course?.id });
    if (!r.ok) return r.summary;
    const plan = r.data as { sessions: { focus: string }[]; title: string };
    return r.summary.startsWith("You already") ? `You already have a plan for that — it's below. Want me to quiz you on the first session's topic?` : `I blocked **${plan.sessions.length} sessions** on your calendar, spaced out so the final one is a mock exam the day before. Each links to the right notes.`;
  }
  if (/\b(quiz|test|drill) me\b|\bpractice (questions|quiz)\b|\bflashcards?\b|\bquiz\b/.test(t) && !/\bwhen\b/.test(t)) {
    const n = text.match(/\b(\d+)\s*(questions?|q)\b/);
    const r = await x("makeQuiz", { query: topic, courseId: course?.id, count: n ? +n[1] : 4 });
    return r.ok ? `Here's a quick quiz on **${(r.data as { title: string }).title}** — tap an answer to check it.` : r.summary;
  }
  if (/\b(generate|make|write|create|add) (more |some |new )?(practice )?questions\b/.test(t)) {
    const r = await x("generateQuestions", { query: topic, courseId: course?.id, count: 3 });
    return r.ok ? `${r.summary}. They're saved to the lecture's Practice tab too.` : r.summary;
  }
  if (/\b(what|which) (courses|classes)\b|\bmy (courses|classes)\b/.test(t)) {
    const r = await x("listCourses", {});
    const cs = r.data as { code: string; name: string; lectures: number; weeks: unknown[] }[];
    return `You're taking **${cs.length} courses**:\n${cs.map((c) => `- **${c.code}** ${c.name} — ${c.lectures} lecture${c.lectures === 1 ? "" : "s"} across ${c.weeks.length} week${c.weeks.length === 1 ? "" : "s"}`).join("\n")}`;
  }
  if (/\b(summari[sz]e|summary|recap|tl;?dr|notes? (on|for|about|from))\b/.test(t)) {
    const r = await x("getNotes", { query: topic || text, courseId: course?.id });
    if (!r.ok) return "I couldn't find a lecture on that. Try the lecture title or course code.";
    const d = r.data as { title: string; notes: string };
    const bullets = d.notes.split("\n").filter((l) => /^\s*-/.test(l)).slice(0, 5).join("\n");
    const summary = d.notes.match(/## Summary\n([^\n#]+)/)?.[1] ?? "";
    return `**${d.title}** in a nutshell: ${summary}\n\n${bullets}`;
  }
  // Grounded Q&A over notes (extractive).
  const r = await x("searchNotes", { query: topic || text });
  const hits = r.data as { id: string; title: string; notes: string }[];
  if (!hits.length) return "I couldn't find that in your notes yet. Record or upload the lecture and I'll file it — then I can answer from it.";
  const qWords = (topic || text).toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !STOP.has(w));
  const lec = getDB().lectures.find((l) => l.id === hits[0].id)!;
  const pool = [...stripMd(lec.notes).split("\n"), ...sentences(lec.transcript)].map((s) => s.trim()).filter((s) => s.length > 30 && !/^(summary|key points|key terms|mentioned deadlines|why it matters)$/i.test(s));
  const ranked = pool.map((s) => ({ s, score: qWords.reduce((a, w) => a + (s.toLowerCase().includes(w) ? 1 : 0), 0) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  const picked = [...new Set(ranked.slice(0, 3).map((x) => x.s))];
  const def = bestTerm(lec.keyTerms ?? [], qWords);
  return `${def ? `**${def.term}** — ${def.definition}\n\n` : ""}From your **${lec.title}** notes:\n${picked.map((s) => `- ${s}`).join("\n")}\n\nWant a quick quiz on this?`;
}

/** The key term sharing the most words with the question ("vector clock" beats "Lamport clock"). */
export function bestTerm(terms: { term: string; definition: string }[], qWords: string[]) {
  let best: { term: string; definition: string } | undefined;
  let bestScore = 0;
  for (const k of terms) {
    const tw = k.term.toLowerCase().split(/\W+/).filter(Boolean);
    const score = qWords.filter((w) => tw.some((x) => x === w || x.replace(/s$/, "") === w.replace(/s$/, ""))).length / tw.length;
    if (score > bestScore) {
      best = k;
      bestScore = score;
    }
  }
  return bestScore >= 0.5 ? best : undefined;
}

async function plannerLocal(text: string, x: Exec): Promise<string> {
  const t = text.toLowerCase().trim();
  if (/^(hi|hey|hello|yo|sup|good (morning|afternoon|evening))\b/.test(t) && t.split(" ").length < 5) {
    return `Hi ${firstName()}! I route your requests to the right agent. Try “log $12 lunch”, “when is my midterm?”, “quiz me on Raft”, or “plan my week”.`;
  }
  if (/^(thanks|thank you|thx|cheers|ty)\b/.test(t)) return "Anytime. I'll keep an eye on things and nudge you in Notifications.";
  const today = isoDate();
  const dl = (await x("nextDeadlines", { days: 10 })).data as { title: string; date: string; inDays: number; hasPlan: boolean; type: string }[];
  const ev = (await x("listEvents", { from: today, to: addDaysISO(today, 1) })).data as { title: string; date: string; start?: string; type: string }[];
  const obs = ((await x("listObligations", {})).data as { title: string; amount: number; paid: boolean; overdue: boolean; due: string }[]).filter((o) => !o.paid);
  const s = financeSnapshot();
  const pri: string[] = [];
  for (const d of dl.slice(0, 4)) pri.push(`**${d.title}** ${relativeDay(d.date)}${d.type === "exam" ? (d.hasPlan ? " — plan on calendar" : " — no study plan yet") : ""}`);
  for (const o of obs.filter((o) => o.overdue)) pri.push(`Pay **${o.title}** (${money(o.amount)}) — overdue`);
  const todays = ev.filter((e) => e.date === today);
  let reply = `Here's where things stand, ${firstName()}:\n\n**Priorities**\n${pri.length ? pri.map((p, i) => `${i + 1}. ${p}`).join("\n") : "Nothing urgent in the next 10 days."}`;
  reply += `\n\n**Today** — ${todays.length ? todays.slice(0, 4).map((e) => `${e.start ? fmtTime(e.start) + " " : ""}${e.title}`).join(" · ") : "nothing scheduled"}`;
  reply += `\n\n**Money** — ${money(s.balance)} available, ${money(s.spent)} spent this month${obs.length ? `; ${obs.length} bill${obs.length === 1 ? "" : "s"} unpaid` : ""}.`;
  const noPlan = dl.find((d) => d.type === "exam" && !d.hasPlan && d.inDays > 1);
  if (noPlan) reply += `\n\nSuggestion: let me build a study plan for **${noPlan.title}**.`;
  return reply;
}

export function sessionTitle(text: string) {
  const clean = text.replace(/[?!.]+$/, "").trim();
  const w = clean.split(/\s+/);
  const t = w.slice(0, 6).join(" ") + (w.length > 6 ? "…" : "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
