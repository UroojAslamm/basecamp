"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { update, uid, type AgentId, type ChatMessage, type ChatSession, type ToolStep } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { AGENT_META, runTurn, sessionTitle, undoRegistry, type TurnEvent } from "@/lib/agents";
import { fakeStream, llmAvailable, modelLabel } from "@/lib/gemini";
import { greeting, timeAgo } from "@/lib/date";
import { obligationStatus } from "@/lib/tools";
import { Markdown } from "@/components/basecamp/Markdown";
import { Attachments } from "@/components/basecamp/agent/Attachments";
import { SplitLayout, PanelToggle } from "@/components/basecamp/SplitLayout";
import { EASE, Icon, Select, SOFT, stagger } from "@/components/basecamp/ui";
import { useShell } from "@/components/basecamp/shell/ShellProvider";
import { useRecorder } from "@/components/basecamp/recorder/RecorderProvider";
import { useToast } from "@/components/basecamp/Toast";

import { AgentScene } from "@/components/basecamp/three/AgentScene";

type Spec = "study" | "finance" | "calendar" | "planner";
const SUGGESTIONS: Record<Spec, string[]> = {
  finance: ["Log $14 lunch at the campus café", "Did I pay rent this month?", "How much did I spend on dining?"],
  calendar: ["When is my next exam?", "Add study group Thursday 4-6pm", "When am I free tomorrow?"],
  study: ["Quiz me on Raft leader election", "Explain the Lucas critique", "Make a study plan for my midterm"],
  planner: ["Plan my week", "What should I focus on today?", "Catch me up on everything"],
};

type Pending = { route?: { agent: AgentId; reason: string; live: boolean }; status?: string; steps: ToolStep[] };

function StepList({ steps, collapsible = true }: { steps: ToolStep[]; collapsible?: boolean }) {
  const [open, setOpen] = useState(true);
  const [undone, setUndone] = useState<Set<string>>(new Set());
  const push = useToast();
  if (!steps.length) return null;
  return (
    <div className="mb-2.5">
      {collapsible && steps.length > 2 && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="text-[11.5px] text-foreground-muted hover:text-secondary flex items-center gap-1 mb-1.5">
          <Icon name={open ? "expand_less" : "expand_more"} className="text-[15px]" />
          {steps.length} actions
        </button>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: EASE }} className="flex flex-col gap-1 overflow-hidden">
            {steps.map((s) => {
              const canUndo = undoRegistry.has(s.id) && !undone.has(s.id);
              return (
                <motion.li key={s.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={SOFT} className={`group flex items-center gap-2 text-[12px] ${undone.has(s.id) ? "opacity-50 line-through" : ""}`}>
                  <span className={`w-4 h-4 rounded-[2px] flex items-center justify-center shrink-0 ${s.ok ? "bg-secondary-container text-on-secondary-fixed-variant" : "bg-tertiary-fixed text-tertiary"}`}>
                    <Icon name={s.ok ? "check" : "priority_high"} className="text-[12px]" />
                  </span>
                  <span className="font-medium text-secondary shrink-0">{s.label}</span>
                  <span className="text-foreground-muted truncate">· {s.summary}</span>
                  {canUndo && (
                    <button
                      type="button"
                      onClick={() => {
                        undoRegistry.get(s.id)?.();
                        undoRegistry.delete(s.id);
                        setUndone((u) => new Set(u).add(s.id));
                        push("Undone", "info", { icon: "undo" });
                      }}
                      className="ml-auto shrink-0 px-1.5 h-5 rounded-[2px] text-[11px] text-primary-container hover:bg-primary-fixed/60 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      Undo
                    </button>
                  )}
                </motion.li>
              );
            })}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

function AgentAvatar({ agent, pulse = false }: { agent: AgentId; pulse?: boolean }) {
  const m = AGENT_META[agent] ?? AGENT_META.planner;
  return (
    <motion.div layout className={`relative w-9 h-9 rounded-[2px] flex items-center justify-center shrink-0 shadow-sm mt-0.5 ${m.tint}`}>
      {pulse && <span className="absolute inset-0 rounded-[2px] ring-2 ring-primary-container/40 animate-ping" />}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={agent} initial={{ scale: 0.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 22 }} className="material-symbols-outlined text-[19px]">
          {m.icon}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}

function ModelMessage({ m, streamingText }: { m: ChatMessage; streamingText?: string }) {
  const agent = m.agent ?? "planner";
  const meta = AGENT_META[agent];
  const isStreaming = streamingText !== undefined;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="flex items-start gap-3 sm:gap-space-md max-w-3xl sm:mr-12">
      <AgentAvatar agent={agent} />
      <div className="flex flex-col gap-1.5 flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-label-md text-label-md text-secondary font-semibold">{meta.name}</span>
          <span className="text-[11px] text-foreground-muted">via Router{m.live ? ` · ${modelLabel()}` : " · local"} · {timeAgo(m.ts)}</span>
        </div>
        <div className="bg-surface-container-lowest border border-border/60 rounded-[2px] p-4 sm:p-space-lg shadow-sm">
          {m.steps && <StepList steps={m.steps} />}
          <Markdown compact>{isStreaming ? streamingText + " ▍" : m.text}</Markdown>
          {!isStreaming && m.attachments && m.attachments.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.05 }}>
              <Attachments items={m.attachments} />
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PendingMessage({ p }: { p: Pending }) {
  const agent = p.route?.agent;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex items-start gap-3 sm:gap-space-md max-w-3xl sm:mr-12">
      <AgentAvatar agent={agent ?? "router"} pulse />
      <div className="flex flex-col gap-2 flex-1 min-w-0 pt-1">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-[2px] bg-surface-variant text-secondary">
            <Icon name="hub" className="text-[14px]" /> Router
          </span>
          <AnimatePresence>
            {agent && (
              <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: EASE }} className="inline-flex items-center gap-2">
                <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.35, ease: EASE }} className="block w-6 h-px bg-primary-container origin-left" />
                <span className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-[2px] font-medium ${AGENT_META[agent].tint}`}>
                  <Icon name={AGENT_META[agent].icon} className="text-[14px]" /> {AGENT_META[agent].name}
                </span>
                <span className="text-foreground-muted hidden sm:inline">· {p.route?.reason}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {p.steps.length > 0 && <StepList steps={p.steps} collapsible={false} />}
        <div className="flex items-center gap-2 text-[12.5px] text-foreground-muted">
          <span className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-primary-container" animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }} />
            ))}
          </span>
          <span>{p.status ?? "Thinking…"}</span>
        </div>
      </div>
    </motion.div>
  );
}

function groupSessions(list: ChatSession[]) {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const groups: { label: string; items: ChatSession[] }[] = [
    { label: "Today", items: [] },
    { label: "Previous 7 days", items: [] },
    { label: "Earlier", items: [] },
  ];
  for (const s of [...list].sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (s.updatedAt >= startToday) groups[0].items.push(s);
    else if (s.updatedAt >= startToday - 7 * 86400000) groups[1].items.push(s);
    else groups[2].items.push(s);
  }
  return groups.filter((g) => g.items.length);
}

export default function AgentClient({ initialSession, initialPrompt }: { initialSession?: string; initialPrompt?: string }) {
  const { db } = useDB();
  const { openSettings } = useShell();
  const rec = useRecorder();
  const [sessionId, setSessionId] = useState<string | null>(initialSession && db.chatSessions.some((s) => s.id === initialSession) ? initialSession : null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [streaming, setStreaming] = useState<{ id: string; text: string } | null>(null);
  const [force, setForce] = useState<AgentId | "auto">("auto");
  const [drawer, setDrawer] = useState(false);
  // Specialists drift into the core while you type or hover a prompt — the scene "listens".
  const converge = useRef(0);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nearBottom = useRef(true);
  const sentInitial = useRef<string | undefined>(undefined);

  const session = db.chatSessions.find((s) => s.id === sessionId);
  const messages = useMemo(() => session?.messages ?? [], [session]);
  const busy = !!pending || !!streaming;
  const lastAgent = [...messages].reverse().find((m) => m.agent)?.agent as Spec | undefined;
  const proactive = db.notifications.filter((n) => !n.dismissed && !n.resolved && n.actions?.length).slice(0, 3);

  useEffect(() => {
    converge.current = input.trim() ? 0.35 : 0;
  }, [input]);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el && nearBottom.current) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);
  useEffect(() => {
    if (messages.length || pending) scrollToBottom();
    else scrollRef.current?.scrollTo({ top: 0 });
  }, [messages.length, pending, scrollToBottom]);
  useEffect(() => {
    if (streaming) scrollToBottom(false);
  }, [streaming, scrollToBottom]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (sessionId) url.searchParams.set("session", sessionId);
    else url.searchParams.delete("session");
    url.searchParams.delete("prompt");
    window.history.replaceState(null, "", url.toString());
  }, [sessionId]);

  const adjustHeight = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const max = 5 * 24 + 16;
    el.style.height = Math.min(el.scrollHeight, max) + "px";
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  };

  const send = useCallback(
    async (text?: string) => {
      const value = (text ?? input).trim();
      if (!value || busy) return;
      setInput("");
      setNotice(null);
      if (inputRef.current) inputRef.current.style.height = "auto";
      nearBottom.current = true;
      let sid = sessionId;
      const userMsg: ChatMessage = { id: uid("msg"), role: "user", text: value, ts: Date.now() };
      const history = messages;
      update((d) => {
        let s = d.chatSessions.find((x) => x.id === sid);
        if (!s) {
          sid = uid("chat");
          s = { id: sid, title: sessionTitle(value), createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
          d.chatSessions.unshift(s);
        }
        s.messages.push(userMsg);
        s.updatedAt = Date.now();
      });
      setSessionId(sid);
      setPending({ steps: [] });
      const emit = (e: TurnEvent) =>
        setPending((p) => {
          const cur = p ?? { steps: [] };
          if (e.type === "route") return { ...cur, route: { agent: e.agent, reason: e.reason, live: e.live } };
          if (e.type === "status") return { ...cur, status: e.label };
          return { ...cur, steps: [...cur.steps, e.step] };
        });
      try {
        const r = await runTurn(history, value, emit, force === "auto" ? undefined : force);
        const msg: ChatMessage = { id: uid("msg"), role: "model", text: r.reply, ts: Date.now(), agent: r.agent, steps: r.steps, attachments: r.attachments, live: r.live };
        update((d) => {
          const s = d.chatSessions.find((x) => x.id === sid);
          if (s) {
            s.messages.push(msg);
            s.updatedAt = Date.now();
          }
        });
        if (r.notice) setNotice(r.notice);
        setPending(null);
        setStreaming({ id: msg.id, text: "" });
        await new Promise<void>((resolve) => {
          fakeStream(r.reply, (chunk) => {
            setStreaming({ id: msg.id, text: chunk });
            if (chunk.length >= r.reply.length) resolve();
          });
        });
      } catch (e) {
        update((d) => {
          const s = d.chatSessions.find((x) => x.id === sid);
          s?.messages.push({ id: uid("msg"), role: "model", text: `Something went wrong: ${(e as Error).message}`, ts: Date.now(), agent: "planner" });
        });
      } finally {
        setPending(null);
        setStreaming(null);
        inputRef.current?.focus();
      }
    },
    [input, busy, sessionId, messages, force]
  );

  useEffect(() => {
    if (initialPrompt && sentInitial.current !== initialPrompt) {
      sentInitial.current = initialPrompt;
      setSessionId(null);
      setTimeout(() => send(initialPrompt), 300);
    }
  }, [initialPrompt, send]);

  const newChat = () => {
    setSessionId(null);
    setDrawer(false);
    setNotice(null);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const specCounts: Record<Spec, string> = {
    study: `${db.lectures.length} lectures · ${db.lectures.reduce((n, l) => n + l.questions.length, 0)} questions`,
    finance: `${db.obligations.filter((o) => o.active).length} bills · ${db.obligations.filter((o) => o.active && !obligationStatus(o).paid).length} unpaid`,
    calendar: `${db.calendarEvents.filter((e) => e.type === "exam" && e.date >= new Date().toISOString().slice(0, 10)).length} exams ahead`,
    planner: "Sees everything",
  };

  const panel = (
    <div className="flex flex-col h-full p-5 gap-5 overflow-hidden">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
        <div className="flex items-center gap-2">
          <Icon name="history" className="text-primary text-[22px]" />
          <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">History</h2>
        </div>
        <button type="button" aria-label="New conversation" title="New conversation" onClick={newChat} className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:bg-primary-container hover:text-surface-container-high hover:border-primary-container transition-colors shadow-sm">
          <Icon name="add" className="text-[18px]" />
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto bc-scroll -mr-2 pr-2 flex flex-col gap-4">
        <div className="flex flex-col rounded-[2px] bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-3 py-2.5 bg-surface-variant/50">
            <span className="font-label-lg text-label-lg font-semibold text-secondary">Recent Dialogues</span>
            <span className="font-tabular-counter text-[11px] text-foreground-muted">{db.chatSessions.length}</span>
          </div>
          <div className="flex flex-col px-2 py-2 border-t border-border/50 bg-surface-container-lowest">
            {db.chatSessions.length === 0 ? (
              <span className="text-[13px] text-foreground-muted p-2">No past dialogues yet.</span>
            ) : (
              groupSessions(db.chatSessions).map((g) => (
                <div key={g.label} className="mb-1.5 last:mb-0">
                  <p className="px-2 pt-1.5 pb-1 text-[10px] uppercase tracking-[0.2em] text-foreground-muted">{g.label}</p>
                  <AnimatePresence initial={false}>
                    {g.items.map((s) => {
                      const agents = [...new Set(s.messages.map((m) => m.agent).filter(Boolean))] as AgentId[];
                      const active = s.id === sessionId;
                      return (
                        <motion.div key={s.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }} className="overflow-hidden">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setSessionId(s.id);
                              setDrawer(false);
                              nearBottom.current = true;
                            }}
                            onKeyDown={(e) => e.key === "Enter" && setSessionId(s.id)}
                            className={`group flex items-center gap-2 p-2 rounded-[2px] cursor-pointer transition-colors ${active ? "bg-surface-container text-primary border-l-2 border-primary" : "hover:bg-surface-variant/60"}`}
                          >
                            <div className="flex-1 min-w-0">
                              <span className={`block text-[13px] truncate ${active ? "text-primary font-medium" : "text-secondary group-hover:text-primary"}`}>{s.title}</span>
                              <span className="flex items-center gap-1 mt-0.5">
                                {agents.slice(0, 3).map((a) => (
                                  <Icon key={a} name={AGENT_META[a].icon} className="text-[12px] text-foreground-muted" />
                                ))}
                                <span className="text-[10.5px] text-foreground-muted ml-0.5">{timeAgo(s.updatedAt)}</span>
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete “${s.title}”`}
                              onClick={(e) => {
                                e.stopPropagation();
                                update((d) => void (d.chatSessions = d.chatSessions.filter((x) => x.id !== s.id)));
                                if (active) setSessionId(null);
                              }}
                              className="w-6 h-6 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-tertiary hover:bg-surface-container sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                            >
                              <Icon name="delete" className="text-[15px]" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-[2px] bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-3 py-2.5 bg-surface-variant/50">
            <span className="font-label-lg text-label-lg font-semibold text-secondary">Specialists</span>
            <span className="text-[10.5px] text-foreground-muted">tap to talk directly</span>
          </div>
          <div className="flex flex-col p-2 gap-1 border-t border-border/50 bg-surface-container-lowest">
            {(["study", "finance", "calendar", "planner"] as Spec[]).map((a) => {
              const m = AGENT_META[a];
              const on = force === a;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => {
                    setForce(on ? "auto" : a);
                    setDrawer(false);
                    inputRef.current?.focus();
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-[2px] text-left transition-colors ${on ? "bg-primary-fixed/50 ring-1 ring-primary-container/40" : "hover:bg-surface-variant/60"}`}
                >
                  <span className={`w-8 h-8 rounded-[2px] flex items-center justify-center shrink-0 ${m.tint}`}>
                    <Icon name={m.icon} className="text-[17px]" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13px] font-medium text-secondary">{m.name}</span>
                    <span className="block text-[11px] text-foreground-muted truncate">{specCounts[a]}</span>
                  </span>
                  {on && <Icon name="check" className="text-[16px] text-primary-container" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <button type="button" onClick={() => openSettings("ai")} className="flex items-center gap-2 px-2 py-1.5 rounded-[2px] hover:bg-surface-variant/50 transition-colors text-left">
        <span className={`w-2 h-2 rounded-[2px] ${llmAvailable() ? "bg-primary-container animate-pulse" : "bg-foreground-muted"}`} />
        <span className="font-tabular-counter text-tabular-counter text-foreground-muted tracking-tight">{llmAvailable() ? `${modelLabel()} · live` : "Local engine · add a Gemini key"}</span>
      </button>
    </div>
  );

  const suggestionsRow = lastAgent && lastAgent !== "planner" ? [...SUGGESTIONS[lastAgent], SUGGESTIONS.planner[0]] : [SUGGESTIONS.planner[0], SUGGESTIONS.finance[1], SUGGESTIONS.calendar[0], SUGGESTIONS.study[0]];

  return (
    <SplitLayout panel={panel} drawerOpen={drawer} onDrawerClose={() => setDrawer(false)} label="Conversation history">
      <div className="flex-1 min-h-0 p-3 sm:p-6 flex flex-col gap-3 sm:gap-6 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border pb-3 sm:pb-5">
          <PanelToggle onClick={() => setDrawer(true)} icon="history" label="Open history" />
          <div className="flex-1 min-w-0">
            <span className="hidden sm:block font-label-kicker text-label-kicker uppercase text-foreground-muted">Multi-agent assistant</span>
            <AnimatePresence mode="wait">
              <motion.h1 key={session?.title ?? "agent"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.28, ease: EASE }} className="font-headline-md text-[22px] sm:text-headline-md text-secondary tracking-tight truncate">
                {session?.title ?? "Agent"}
              </motion.h1>
            </AnimatePresence>
          </div>
          {session && (
            <button type="button" onClick={newChat} className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-[2px] border border-border bg-surface-container-lowest text-secondary text-[13px] hover:border-outline hover:text-primary shadow-sm">
              <Icon name="edit_square" className="text-[17px]" /> New
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 flex flex-col bg-surface-container-lowest rounded-[2px] shadow-md overflow-hidden border border-border/50">
          <div
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
            }}
            className="flex-1 min-h-0 px-3 py-4 sm:p-space-lg flex flex-col gap-5 sm:gap-space-lg overflow-y-auto bc-scroll"
          >
            {messages.length === 0 && !pending ? (
              <motion.div variants={stagger.container} initial="hidden" animate="show" className="flex flex-col items-center gap-5 py-2 sm:py-6 max-w-3xl w-full mx-auto">
                <motion.div variants={stagger.item} className="w-full h-56 sm:h-80 -mb-6 -mt-4">
                  <AgentScene className="w-full h-full" progress={converge} density={0.4} />
                </motion.div>
                <motion.div variants={stagger.item} className="text-center">
                  <h2 className="font-headline-md text-[26px] sm:text-headline-md text-secondary">{greeting()}, {db.user.name.split(" ")[0]}.</h2>
                  <p className="text-[14px] text-foreground-muted mt-1">Ask anything — the router hands it to the right specialist, who acts for you.</p>
                </motion.div>
                {proactive.length > 0 && (
                  <motion.div variants={stagger.item} className="w-full grid gap-2.5 sm:grid-cols-2">
                    {proactive.slice(0, 2).map((n) => (
                      <ProactiveCard key={n.id} id={n.id} />
                    ))}
                  </motion.div>
                )}
                <motion.div variants={stagger.item} className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(["finance", "calendar", "study", "planner"] as Spec[]).map((a) => (
                    <div key={a} onMouseEnter={() => (converge.current = 0.2)} onMouseLeave={() => (converge.current = input.trim() ? 0.35 : 0)} className="rounded-[2px] border border-border/70 bg-surface-container-low/40 p-3 hover:border-border hover:bg-surface-container-low/80 transition-colors">
                      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-foreground-muted mb-2">
                        <Icon name={AGENT_META[a].icon} className="text-[14px]" /> {AGENT_META[a].short}
                      </p>
                      <div className="flex flex-col gap-1">
                        {SUGGESTIONS[a].slice(0, 2).map((s) => (
                          <button key={s} type="button" onClick={() => send(s)} className="group text-left text-[13px] text-secondary hover:text-primary flex items-center justify-between gap-2 py-1">
                            <span>“{s}”</span>
                            <Icon name="arrow_forward" className="text-[15px] text-foreground-muted opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            ) : (
              <>
                {messages.map((m) =>
                  m.role === "user" ? (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: EASE }} className="flex flex-col items-end gap-1.5 ml-8 sm:ml-12">
                      <div className="bg-primary-container text-surface-container-high px-4 sm:px-space-lg py-3 sm:py-space-md rounded-[2px] shadow-sm max-w-2xl">
                        <p className="font-body-md text-[14.5px] sm:text-body-md leading-relaxed whitespace-pre-wrap">{m.text}</p>
                      </div>
                    </motion.div>
                  ) : (
                    <ModelMessage key={m.id} m={m} streamingText={streaming?.id === m.id ? streaming.text : undefined} />
                  )
                )}
                <AnimatePresence>{pending && <PendingMessage p={pending} />}</AnimatePresence>
                {notice && <p className="text-[11.5px] text-foreground-muted pl-12 flex items-center gap-1"><Icon name="info" className="text-[14px]" />{notice}</p>}
              </>
            )}
          </div>

          <div className="p-3 sm:p-space-lg bg-surface-container-low/70 flex flex-col gap-2 sm:gap-space-sm shrink-0 border-t border-border/50">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-nowrap -mx-1 px-1">
              <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted shrink-0 hidden sm:inline">Suggestions:</span>
              {suggestionsRow.map((s) => (
                <motion.button whileTap={{ scale: 0.96 }} key={s} type="button" onClick={() => send(s)} disabled={busy} className="px-3 py-1 rounded-[2px] bg-surface-container-lowest text-secondary hover:text-primary text-[12px] shadow-xs hover:shadow border border-border/50 transition-all disabled:opacity-60 shrink-0">
                  “{s}”
                </motion.button>
              ))}
            </div>
            <div className="relative bg-surface-container-lowest rounded-[2px] shadow-sm p-2 flex items-end gap-2 border border-border/60 focus-within:border-primary-container/60 focus-within:shadow-md transition-all">
              <button type="button" aria-label="Attach lecture audio" title="Attach lecture audio" onClick={() => rec.openSetup({ mode: "upload" })} className="shrink-0 w-8 h-8 mb-1 rounded-[2px] border border-border bg-surface-container text-secondary hover:text-primary hover:border-outline flex items-center justify-center transition-colors">
                <Icon name="attach_file" className="text-[18px]" />
              </button>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  adjustHeight();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                className="flex-1 resize-none bg-transparent font-body-md text-[15px] text-secondary placeholder:text-foreground-muted focus:outline-none focus-visible:outline-none px-1 sm:px-space-sm py-2 leading-6 min-h-[40px] max-h-[136px]"
                placeholder={force === "auto" ? "Ask or delegate a task…" : `Message the ${AGENT_META[force].name.toLowerCase()}…`}
                rows={1}
                aria-label="Message"
              />
              <div className="shrink-0 flex items-center gap-2 mb-0.5">
                <Select
                  className="hidden sm:block w-[150px]"
                  buttonClassName="!py-1.5 !text-[12px] bg-surface-container"
                  align="right"
                  label="Route to"
                  value={force}
                  onChange={(v) => setForce(v as AgentId | "auto")}
                  options={[{ value: "auto", label: "Auto-route", icon: "hub" }, ...(["study", "finance", "calendar", "planner"] as Spec[]).map((a) => ({ value: a, label: AGENT_META[a].short, icon: AGENT_META[a].icon }))]}
                />
                <button type="button" onClick={() => openSettings("ai")} title="Model settings" className="hidden md:flex items-center gap-1.5 bg-surface-container pl-2.5 pr-2 py-1.5 rounded-[2px] border border-border shadow-sm text-[12px] text-secondary hover:border-outline transition-colors">
                  <Icon name="memory" className="text-[14px]" />
                  <span className="hidden xl:inline">{llmAvailable() ? modelLabel() : "Local engine"}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${llmAvailable() ? "bg-primary-container" : "bg-foreground-muted"}`} />
                </button>
                <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => send()} disabled={busy || !input.trim()} aria-label="Send" className="flex items-center gap-1.5 bg-primary-container text-surface-container-high px-space-md py-2 rounded-[2px] text-[12px] hover:brightness-105 transition-all shadow-sm disabled:opacity-50 shrink-0">
                  <Icon name={busy ? "progress_activity" : "send"} className={`text-[16px] ${busy ? "animate-spin" : ""}`} />
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SplitLayout>
  );
}

function ProactiveCard({ id }: { id: string }) {
  const { db } = useDB();
  const { act } = useShell();
  const n = db.notifications.find((x) => x.id === id);
  if (!n) return null;
  return (
    <motion.div layout className="relative rounded-[2px] border border-[#E8846F]/40 bg-[linear-gradient(135deg,#fff2e2,#ffffff)] p-3.5 overflow-hidden">
      <span className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#E8846F]/10" aria-hidden />
      <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-tertiary mb-1">
        <Icon name="auto_awesome" className="text-[13px]" /> Proactive
      </p>
      <p className="text-[13.5px] font-semibold text-secondary leading-5">{n.title}</p>
      <p className="text-[12px] text-on-surface-variant leading-5 mt-0.5 line-clamp-2">{n.body}</p>
      {n.resolved ? (
        <p className="mt-2 text-[12px] text-primary-container font-medium flex items-center gap-1"><Icon name="check_circle" className="text-[14px]" filled /> {n.resolved}</p>
      ) : (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {n.actions?.map((a) => (
            <button key={a.label} type="button" onClick={() => act(n.id, a.action)} className={`h-7 px-2.5 rounded-[2px] text-[12px] font-medium transition-colors ${a.primary ? "bg-primary-container text-surface-container-high hover:bg-primary" : "border border-border bg-surface-container-lowest text-secondary hover:border-outline"}`}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
