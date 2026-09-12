"use client";
import { useRef, useState } from "react";
import { chat, fakeStream } from "@/lib/gemini";
import { toolDeclarations, executeTool } from "@/lib/tools";
import { useDB } from "@/lib/useDB";

type Msg = { role: "user" | "model"; text: string };

const SUGGESTIONS = ["When is my test?", "Search notes for Raft", "What's my finance surplus this month?"];

export default function AgentClient() {
  const { db } = useDB();
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "model", text: "Hi Julian — ask about calendar, notes, or finance. I can call tools." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const send = async (text?: string) => {
    const value = text ?? input;
    if (!value.trim() || busy) return;
    const user: Msg = { role: "user", text: value };
    setMsgs((m) => [...m, user]);
    setInput("");
    setBusy(true);
    try {
      const { text: replyText, functionCalls } = await chat(
        [...msgs, user].map((m) => ({ role: m.role, text: m.text })),
        { tools: toolDeclarations as any }
      );
      let final = replyText;
      if (functionCalls.length) {
        const results: string[] = [];
        for (const fc of functionCalls) {
          const r = await executeTool(fc.name, fc.args);
          results.push(`${fc.name}: ${JSON.stringify(r).slice(0, 300)}`);
        }
        const follow = await chat(
          [...msgs, user, { role: "model", text: `Tool outputs:\n${results.join("\n")}` } as any].map((m) => ({
            role: m.role as any,
            text: m.text,
          })),
          {}
        );
        final = follow.text || final;
      }
      setMsgs((m) => [...m, { role: "model", text: "" }]);
      fakeStream(final, (c) =>
        setMsgs((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "model", text: c };
          return copy;
        })
      );
      await new Promise((r) => setTimeout(r, final.length * 14 + 50));
    } catch (e: any) {
      setMsgs((m) => [...m, { role: "model", text: `Error: ${e.message}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col w-full">
      <div className="flex items-center justify-between pb-space-lg mb-space-md">
        <div className="flex items-center gap-space-xs">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Workspace</span>
          <span className="text-foreground-muted font-body-sm">/</span>
          <span className="font-headline-sm text-headline-sm text-secondary">Agent</span>
        </div>
        <div className="relative group">
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Model switching — Soon"
            className="flex items-center gap-2 bg-surface-container pl-3 pr-2 py-1.5 rounded border border-border shadow-sm font-label-md text-label-md text-secondary opacity-90 cursor-not-allowed disabled:opacity-90 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-secondary">memory</span>
            <span>Gemma 4 31B IT</span>
            <span className="material-symbols-outlined text-[16px] text-foreground-muted">expand_more</span>
            <span className="ml-1 px-1.5 py-0.5 rounded bg-surface-variant border border-border font-tabular-counter text-[10px] leading-none tracking-wide text-foreground-muted">
              Soon
            </span>
          </button>
          <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 whitespace-nowrap px-2 py-1 rounded bg-on-surface text-surface text-[11px] opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            Model switching Soon
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-gutter items-start">
        {/* Left: Recent Dialogues */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-space-md">
          <button
            type="button"
            onClick={() => setMsgs([{ role: "model", text: "Hi Julian — ask about calendar, notes, or finance. I can call tools." }])}
            className="w-full flex items-center justify-center gap-space-sm bg-primary-container text-surface-container-high py-2.5 px-space-md rounded shadow-sm hover:brightness-105 active:scale-[0.99] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span className="font-label-lg text-label-lg tracking-tight">New Inquiry</span>
          </button>
          <div className="bg-surface-container-lowest rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
            <div className="flex items-center justify-between pb-space-xs">
              <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Recent Dialogues</span>
              <span className="font-tabular-counter text-tabular-counter text-foreground-muted">{db.chatSessions.length}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {db.chatSessions.length === 0 ? (
                <span className="font-body-sm text-body-sm text-foreground-muted p-2">No past dialogues yet.</span>
              ) : (
                db.chatSessions.map((s) => (
                  <div key={s.id} className="p-2.5 rounded hover:bg-surface-container-low/60 text-secondary transition-colors cursor-pointer group">
                    <span className="font-label-md text-label-md text-secondary group-hover:text-primary transition-colors truncate block">{s.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Thread */}
        <div className="col-span-12 lg:col-span-9 flex flex-col bg-surface-container-lowest rounded-xl shadow-md overflow-hidden">
          <div className="px-space-lg py-space-md bg-surface-container-low flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-space-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-container flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              </span>
              <div>
                <h2 className="font-headline-sm text-headline-sm text-secondary leading-tight">Agent Session</h2>
                <p className="font-body-sm text-body-sm text-foreground-muted">Tool-aware chat grounded in your courses, calendar &amp; finances</p>
              </div>
            </div>
          </div>

          <div ref={scrollRef} className="p-space-lg flex flex-col gap-space-lg overflow-y-auto max-h-[640px]">
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex flex-col items-end gap-1.5 ml-12">
                  <div className="bg-primary-container text-surface-container-high px-space-lg py-space-md rounded-2xl rounded-tr-xs shadow-sm max-w-2xl">
                    <p className="font-body-md text-body-md leading-relaxed">{m.text}</p>
                  </div>
                </div>
              ) : (
                <div key={i} className="flex items-start gap-space-md max-w-3xl mr-12">
                  <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 shadow-sm mt-1">
                    <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                  </div>
                  <div className="flex flex-col gap-1.5 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-label-md text-label-md text-secondary font-semibold">BaseCamp Intelligence</span>
                    </div>
                    <div className="bg-surface-container-lowest rounded-2xl rounded-tl-xs p-space-lg shadow-sm">
                      <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    </div>
                  </div>
                </div>
              )
            )}
            {busy && <span className="font-body-sm text-body-sm text-foreground-muted pl-12">Thinking…</span>}
          </div>

          <div className="p-space-lg bg-surface-container-low/70 flex flex-col gap-space-sm">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-nowrap">
              <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted shrink-0">Suggestions:</span>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={busy}
                  className="px-3 py-1 rounded-full bg-surface-container-lowest text-secondary hover:text-primary font-body-sm text-[12px] shadow-xs hover:shadow transition-all disabled:opacity-60"
                >
                  “{s}”
                </button>
              ))}
            </div>
            <div className="relative bg-surface-container-lowest rounded-lg shadow-sm p-2 flex flex-col gap-2 focus-within:shadow-md transition-shadow">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                className="w-full resize-none bg-transparent font-body-md text-body-md text-secondary placeholder:text-foreground-muted focus:outline-none px-space-sm"
                placeholder="Ask BaseCamp or delegate a task..."
                rows={2}
              />
              <div className="flex items-center justify-end px-space-sm pb-1">
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={busy}
                  className="flex items-center gap-1.5 bg-primary-container text-surface-container-high px-space-md py-1.5 rounded font-label-md text-label-md hover:brightness-105 active:scale-95 transition-all shadow-sm disabled:opacity-60"
                >
                  <span>{busy ? "Sending…" : "Send"}</span>
                  <span className="material-symbols-outlined text-[16px]">send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
