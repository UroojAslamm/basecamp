"use client";
import { useRef, useState } from "react";
import { chat, fakeStream } from "@/lib/gemini";
import { toolDeclarations, executeTool } from "@/lib/tools";
import { useDB } from "@/lib/useDB";
import { useSidebarWidth } from "@/lib/useSidebarWidth";

type Msg = { role: "user" | "model"; text: string };

const SUGGESTIONS = ["When is my test?", "Search notes for Raft", "What's my finance surplus this month?"];

export default function AgentClient() {
  const { db } = useDB();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { width: sidebarWidth, setWidth: setSidebarWidth } = useSidebarWidth();
  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: MouseEvent) => setSidebarWidth(startW + ev.clientX - startX);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const adjustHeight = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const max = 5 * 24 + 16; // ~5 lines
    el.style.height = Math.min(el.scrollHeight, max) + "px";
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  };

  const send = async (text?: string) => {
    const value = text ?? input;
    if (!value.trim() || busy) return;
    const user: Msg = { role: "user", text: value };
    setMsgs((m) => [...m, user]);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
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
    <div className="flex -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
      {/* Left: History — synced width with Study */}
      <aside style={{ width: sidebarWidth }} className="shrink-0 bg-surface-container-high/60 border-r border-border p-5 flex flex-col gap-6 overflow-hidden">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">history</span>
            <h2 className="font-headline-sm text-headline-sm text-secondary tracking-tight">History</h2>
          </div>
          <button
            type="button"
            aria-label="New Inquiry"
            title="New Inquiry"
            onClick={() => setMsgs([])}
            className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] border border-border bg-surface-container-lowest text-secondary hover:bg-primary-container hover:text-surface-container-high hover:border-primary-container transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 font-body-sm text-body-sm select-none">
          <div className="flex flex-col rounded-[2px] bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-3 py-2.5 bg-surface-variant/50">
              <span className="font-label-lg text-label-lg font-semibold text-secondary">Recent Dialogues</span>
              <span className="font-tabular-counter text-[11px] text-foreground-muted">{db.chatSessions.length}</span>
            </div>
            <div className="flex flex-col pl-2 pr-2.5 py-2 space-y-1 border-t border-border/50 bg-surface-container-lowest">
              {db.chatSessions.length === 0 ? (
                <span className="font-body-sm text-body-sm text-foreground-muted p-2">No past dialogues yet.</span>
              ) : (
                db.chatSessions.map((s) => (
                  <div key={s.id} className="group flex items-center justify-between p-2 rounded-[2px] hover:bg-surface-variant/60 text-secondary transition-colors cursor-pointer">
                    <span className="font-body-sm text-body-sm text-secondary group-hover:text-primary transition-colors truncate block">{s.title}</span>
                    <span className="material-symbols-outlined text-[15px] text-foreground-muted group-hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </aside>
      <div onMouseDown={startDrag} role="separator" aria-orientation="vertical" title="Drag to resize" className="w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-primary/15 active:bg-primary/20 transition-colors border-r border-border/50" />

        {/* Right: Thread — p-6 bg-background like Study, text bar locked to bottom */}
        <section className="flex-1 min-w-0 flex flex-col bg-background h-[calc(100vh-4rem)] overflow-hidden">
          <div className="flex-1 min-h-0 p-6 flex flex-col gap-6 overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-border pb-5">
              <h1 className="font-headline-md text-headline-md text-secondary tracking-tight">Agent</h1>
            </div>
            <div className="flex-1 min-h-0 flex flex-col bg-surface-container-lowest rounded-[2px] shadow-md overflow-hidden">
          <div ref={scrollRef} className="flex-1 min-h-0 p-space-lg flex flex-col gap-space-lg overflow-y-auto">
            {msgs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-foreground-muted">
                <span className="material-symbols-outlined text-[28px]">chat_bubble</span>
                <span className="font-body-sm text-body-sm">Start a conversation — ask anything.</span>
              </div>
            ) : (
              msgs.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex flex-col items-end gap-1.5 ml-12">
                    <div className="bg-primary-container text-surface-container-high px-space-lg py-space-md rounded-[2px] shadow-sm max-w-2xl">
                      <p className="font-body-md text-body-md leading-relaxed">{m.text}</p>
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex items-start gap-space-md max-w-3xl mr-12">
                    <div className="w-9 h-9 rounded-[2px] bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 shadow-sm mt-1">
                      <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-label-md text-label-md text-secondary font-semibold">BaseCamp Intelligence</span>
                      </div>
                      <div className="bg-surface-container-lowest rounded-[2px] p-space-lg shadow-sm">
                        <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-wrap">{m.text}</p>
                      </div>
                    </div>
                  </div>
                )
              )
            )}
            {busy && <span className="font-body-sm text-body-sm text-foreground-muted pl-12">Thinking…</span>}
          </div>

          <div className="p-space-lg bg-surface-container-low/70 flex flex-col gap-space-sm shrink-0 sticky bottom-0 border-t border-border/50">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-nowrap">
              <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted shrink-0">Suggestions:</span>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={busy}
                  className="px-3 py-1 rounded-[2px] bg-surface-container-lowest text-secondary hover:text-primary font-body-sm text-[12px] shadow-xs hover:shadow transition-all disabled:opacity-60"
                >
                  “{s}”
                </button>
              ))}
            </div>
            <div className="relative bg-surface-container-lowest rounded-[2px] shadow-sm p-2 flex items-end gap-2 focus-within:shadow-md transition-shadow">
              <button
                type="button"
                aria-label="Attach"
                title="Attach — Soon"
                disabled
                className="shrink-0 w-8 h-8 rounded-[2px] border border-border bg-surface-container text-secondary flex items-center justify-center opacity-60 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">attach_file</span>
              </button>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  adjustHeight();
                }}
                onInput={adjustHeight}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                className="flex-1 resize-none bg-transparent font-body-md text-body-md text-secondary placeholder:text-foreground-muted focus:outline-none px-space-sm py-2 leading-6 min-h-[40px] max-h-[136px]"
                placeholder="Ask BaseCamp or delegate a task..."
                rows={1}
              />
              <div className="shrink-0 flex items-center gap-2">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Model switching — Soon"
                  className="hidden sm:flex items-center gap-1.5 bg-surface-container pl-2.5 pr-2 py-1.5 rounded-[2px] border border-border shadow-sm font-label-md text-label-md text-secondary opacity-90 cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[14px] text-secondary">memory</span>
                  <span className="hidden lg:inline">Gemma 4 31B IT</span>
                  <span className="material-symbols-outlined text-[16px] text-foreground-muted">expand_more</span>
                  <span className="px-1 py-0.5 rounded-[2px] bg-surface-variant border border-border font-tabular-counter text-[9px]">Soon</span>
                </button>
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={busy || !input.trim()}
                  className="flex items-center gap-1.5 bg-primary-container text-surface-container-high px-space-md py-2 rounded-[2px] font-label-md text-label-md hover:brightness-105 active:scale-95 transition-all shadow-sm disabled:opacity-50 shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">send</span>
                </button>
              </div>
            </div>
            </div>
          </div>
          </div>
        </section>
      </div>
  );
}
