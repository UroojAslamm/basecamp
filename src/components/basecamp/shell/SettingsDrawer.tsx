"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { getDB, importDB, resetDB, update, type Settings } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { MODEL_OPTIONS, testConnection } from "@/lib/gemini";
import { clearAudio } from "@/lib/audioStore";
import { money } from "@/lib/tools";
import { EXPENSE_CATEGORIES } from "@/lib/nlp";
import { DatePicker } from "../DatePicker";
import { useToast } from "../Toast";
import { Button, Drawer, EASE, Icon, Modal, Select, Toggle, inputCls } from "../ui";
import { useShell } from "./ShellProvider";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: "person" },
  { id: "assistant", label: "Assistant", icon: "auto_awesome" },
  { id: "ai", label: "AI & transcription", icon: "memory" },
  { id: "study", label: "Study", icon: "menu_book" },
  { id: "finance", label: "Finance", icon: "account_balance_wallet" },
  { id: "data", label: "Data", icon: "database" },
];

function Section({ id, title, icon, children, desc }: { id: string; title: string; icon: string; children: ReactNode; desc?: string }) {
  return (
    <section id={`settings-${id}`} className="scroll-mt-4 flex flex-col gap-3">
      <div className="flex items-center gap-2 pt-2">
        <Icon name={icon} className="text-[18px] text-primary-container" />
        <h3 className="font-headline-sm text-[19px] text-secondary">{title}</h3>
      </div>
      {desc && <p className="text-[12.5px] text-foreground-muted -mt-1.5">{desc}</p>}
      <div className="rounded-[2px] border border-border bg-surface-container-lowest divide-y divide-border/60">{children}</div>
    </section>
  );
}

function Row({ label, hint, children, stack = false }: { label: string; hint?: string; children: ReactNode; stack?: boolean }) {
  return (
    <div className={`px-4 py-3 flex ${stack ? "flex-col gap-2" : "items-center justify-between gap-4"}`}>
      <div className="min-w-0">
        <p className="text-[13.5px] text-secondary font-medium">{label}</p>
        {hint && <p className="text-[12px] text-foreground-muted leading-snug mt-0.5">{hint}</p>}
      </div>
      <div className={stack ? "" : "shrink-0"}>{children}</div>
    </div>
  );
}

function KeyInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder={placeholder} className={`${inputCls} pr-10 font-mono text-[13px]`} autoComplete="off" spellCheck={false} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide key" : "Show key"} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary">
        <Icon name={show ? "visibility_off" : "visibility"} className="text-[17px]" />
      </button>
    </div>
  );
}

export function SettingsDrawer() {
  const { settingsOpen, closeSettings, settingsSection } = useShell();
  const { db } = useDB();
  const push = useToast();
  const s = db.settings;
  const set = (patch: Partial<Settings>) => update((d) => void Object.assign(d.settings, patch));
  const [testing, setTesting] = useState<null | "run" | { ok: boolean; message: string }>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [newBudget, setNewBudget] = useState({ category: "Health", limit: "" });
  const body = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settingsOpen && settingsSection) setTimeout(() => body.current?.querySelector(`#settings-${settingsSection}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
  }, [settingsOpen, settingsSection]);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(getDB(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `basecamp-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    push("Exported your BaseCamp data");
  };

  return (
    <>
      <Drawer open={settingsOpen} onClose={closeSettings} label="Settings" width={520}>
        <div className="px-5 pt-5 pb-3 border-b border-border flex items-center justify-between shrink-0">
          <div>
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Preferences</span>
            <h2 className="font-headline-md text-[26px] leading-8 text-secondary">Settings</h2>
          </div>
          <button type="button" onClick={closeSettings} aria-label="Close settings" className="w-9 h-9 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-secondary hover:bg-surface-container">
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        <nav className="px-5 py-2.5 border-b border-border flex gap-1 overflow-x-auto shrink-0" aria-label="Settings sections">
          {SECTIONS.map((x) => (
            <button key={x.id} type="button" onClick={() => body.current?.querySelector(`#settings-${x.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="shrink-0 h-8 px-2.5 rounded-[2px] text-[12px] text-secondary hover:bg-surface-container flex items-center gap-1.5 transition-colors">
              <Icon name={x.icon} className="text-[15px] text-foreground-muted" />
              {x.label}
            </button>
          ))}
        </nav>
        <motion.div ref={body} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1, duration: 0.3, ease: EASE }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 flex flex-col gap-7">
          <Section id="profile" title="Profile" icon="person">
            <Row label="Name" stack>
              <input value={db.user.name} onChange={(e) => update((d) => void (d.user.name = e.target.value))} className={inputCls} />
            </Row>
            <Row label="Email" stack>
              <input value={db.user.email ?? ""} onChange={(e) => update((d) => void (d.user.email = e.target.value))} className={inputCls} />
            </Row>
            <Row label="School" stack>
              <input value={db.user.school ?? ""} onChange={(e) => update((d) => void (d.user.school = e.target.value))} className={inputCls} />
            </Row>
          </Section>

          <Section id="assistant" title="Assistant" icon="auto_awesome" desc="How proactive your agents are.">
            <Row label="Proactive suggestions" hint="Bill check-ins, study-plan offers, deadline nudges, budget warnings.">
              <Toggle checked={s.proactive} onChange={(v) => set({ proactive: v })} label="Proactive suggestions" />
            </Row>
            <Row label="Confirm before deleting" hint="Ask before removing events and transactions from the UI.">
              <Toggle checked={s.confirmDeletes} onChange={(v) => set({ confirmDeletes: v })} label="Confirm deletes" />
            </Row>
            <Row label="Desktop notifications" hint="Also show system notifications when BaseCamp is in the background.">
              <Toggle
                checked={s.desktopNotifications}
                onChange={async (v) => {
                  if (v && typeof Notification !== "undefined") {
                    const p = await Notification.requestPermission();
                    if (p !== "granted") return push("Notifications are blocked in your browser", "error");
                  }
                  set({ desktopNotifications: v });
                }}
                label="Desktop notifications"
              />
            </Row>
          </Section>

          <Section id="ai" title="AI & transcription" icon="memory" desc="Keys are stored only in this browser. Without them, a local engine handles everything.">
            <Row label="Gemini API key" hint="Powers routing, notes, explanations and question writing." stack>
              <KeyInput value={s.geminiKey} onChange={(v) => set({ geminiKey: v })} placeholder="AIza…" />
              <div className="flex items-center gap-2 flex-wrap">
                <Select className="flex-1 min-w-[180px]" value={s.geminiModel} onChange={(v) => set({ geminiModel: v })} options={MODEL_OPTIONS.map((m) => ({ value: m.id, label: m.label, icon: "memory" }))} label="Model" />
                <Button
                  size="md"
                  icon="bolt"
                  disabled={!s.geminiKey || testing === "run"}
                  onClick={async () => {
                    setTesting("run");
                    setTesting(await testConnection());
                  }}
                >
                  {testing === "run" ? "Testing…" : "Test"}
                </Button>
              </div>
              {testing && testing !== "run" && (
                <p className={`text-[12px] flex items-start gap-1.5 ${testing.ok ? "text-primary-container" : "text-tertiary"}`}>
                  <Icon name={testing.ok ? "check_circle" : "error"} className="text-[15px] mt-px" filled />
                  {testing.message}
                </p>
              )}
            </Row>
            <Row label="AssemblyAI API key" hint="High-quality transcription of recordings and uploads." stack>
              <KeyInput value={s.assemblyKey} onChange={(v) => set({ assemblyKey: v })} placeholder="Paste your AssemblyAI key" />
            </Row>
            <Row label="Live captions by default" hint="Browser speech recognition while recording (Chrome/Edge). Used as the transcript when there's no AssemblyAI key.">
              <Toggle checked={s.liveCaptions} onChange={(v) => set({ liveCaptions: v })} label="Live captions" />
            </Row>
            <div className="px-4 py-3 flex flex-wrap gap-2">
              {[
                { on: !!s.geminiKey || !!process.env.NEXT_PUBLIC_GEMINI_API_KEY, label: "Gemini", off: "Local engine" },
                { on: !!s.assemblyKey || !!process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY, label: "AssemblyAI", off: "Captions / demo" },
              ].map((b) => (
                <span key={b.label} className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-[2px] text-[11px] font-medium ${b.on ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-surface-container text-foreground-muted"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${b.on ? "bg-primary-container" : "bg-foreground-muted"}`} />
                  {b.label}: {b.on ? "live" : b.off}
                </span>
              ))}
            </div>
          </Section>

          <Section id="study" title="Study" icon="menu_book">
            <Row label="Term start" hint="New lectures are filed into Week NN counted from here." stack>
              <DatePicker value={s.termStart} onChange={(v) => set({ termStart: v })} />
            </Row>
            <Row label="Questions per lecture">
              <Select value={String(s.questionsPerLecture)} onChange={(v) => set({ questionsPerLecture: +v })} options={[3, 5, 8].map((n) => ({ value: String(n), label: `${n} questions` }))} align="right" />
            </Row>
            <Row label="Week starts on">
              <Select value={String(s.weekStartsOn)} onChange={(v) => set({ weekStartsOn: +v as 0 | 1 })} options={[{ value: "0", label: "Sunday" }, { value: "1", label: "Monday" }]} align="right" />
            </Row>
          </Section>

          <Section id="finance" title="Finance" icon="account_balance_wallet">
            <Row label="Currency">
              <Select value={s.currency} onChange={(v) => set({ currency: v })} options={["USD", "EUR", "GBP", "CAD", "AUD", "INR", "AED", "SGD"].map((c) => ({ value: c, label: c }))} align="right" />
            </Row>
            <Row label="Monthly budgets" stack>
              <ul className="flex flex-col gap-1.5">
                {db.budgets.map((b) => (
                  <li key={b.category} className="flex items-center gap-2">
                    <span className="flex-1 text-[13px] text-secondary">{b.category}</span>
                    <input
                      inputMode="decimal"
                      value={b.limit}
                      onChange={(e) => update((d) => void d.budgets.forEach((x) => x.category === b.category && (x.limit = +e.target.value.replace(/[^\d.]/g, "") || 0)))}
                      className={`${inputCls} !w-28 text-right tabular-nums`}
                      aria-label={`${b.category} budget`}
                    />
                    <button type="button" aria-label={`Remove ${b.category} budget`} onClick={() => update((d) => void (d.budgets = d.budgets.filter((x) => x.category !== b.category)))} className="w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-tertiary hover:bg-surface-container">
                      <Icon name="remove_circle_outline" className="text-[18px]" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex items-center gap-2 pt-1">
                <Select className="flex-1" value={newBudget.category} onChange={(v) => setNewBudget((n) => ({ ...n, category: v }))} options={EXPENSE_CATEGORIES.filter((c) => !db.budgets.some((b) => b.category === c)).map((c) => ({ value: c, label: c }))} />
                <input inputMode="decimal" placeholder="Limit" value={newBudget.limit} onChange={(e) => setNewBudget((n) => ({ ...n, limit: e.target.value }))} className={`${inputCls} !w-28 text-right`} />
                <Button
                  icon="add"
                  disabled={!+newBudget.limit}
                  onClick={() => {
                    update((d) => void d.budgets.push({ category: newBudget.category, limit: +newBudget.limit }));
                    setNewBudget({ category: EXPENSE_CATEGORIES.find((c) => c !== newBudget.category && !db.budgets.some((b) => b.category === c)) ?? "Other", limit: "" });
                  }}
                />
              </div>
            </Row>
            <Row label="Recurring bills the agent remembers" hint="It checks in each month when these are due." stack>
              <ul className="flex flex-col divide-y divide-border/50">
                {db.obligations.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className={`text-[13px] ${o.active ? "text-secondary" : "text-foreground-muted line-through"}`}>{o.title}</p>
                      <p className="text-[11.5px] text-foreground-muted">{money(o.amount)} · day {o.dueDay} · {o.learnedFrom === "agent" ? "learned by agent" : "added by you"}</p>
                    </div>
                    <Toggle checked={o.active} onChange={(v) => update((d) => void d.obligations.forEach((x) => x.id === o.id && (x.active = v)))} label={`Track ${o.title}`} />
                    <button type="button" aria-label={`Forget ${o.title}`} onClick={() => update((d) => void (d.obligations = d.obligations.filter((x) => x.id !== o.id)))} className="w-8 h-8 rounded-[2px] flex items-center justify-center text-foreground-muted hover:text-tertiary hover:bg-surface-container">
                      <Icon name="delete" className="text-[17px]" />
                    </button>
                  </li>
                ))}
              </ul>
            </Row>
          </Section>

          <Section id="data" title="Data" icon="database" desc="Everything lives in this browser (localStorage + IndexedDB for audio).">
            <div className="px-4 py-3 flex flex-wrap gap-2">
              <Button icon="download" onClick={exportData}>Export JSON</Button>
              <Button icon="upload" onClick={() => importRef.current?.click()}>Import</Button>
              <input
                ref={importRef}
                type="file"
                accept="application/json"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    importDB(await f.text());
                    push("Imported your data");
                  } catch (err) {
                    push((err as Error).message, "error");
                  }
                  e.target.value = "";
                }}
              />
              <Button variant="danger" icon="restart_alt" onClick={() => setConfirmReset(true)}>Reset demo data</Button>
            </div>
          </Section>
          <p className="text-center text-[11px] text-foreground-muted pb-4">BaseCamp Neural v3.2 · {db.lectures.length} lectures · {db.financeTx.length} transactions · {db.calendarEvents.length} events</p>
        </motion.div>
      </Drawer>
      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        size="sm"
        title="Reset demo data?"
        icon="restart_alt"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                const keys = { geminiKey: getDB().settings.geminiKey, assemblyKey: getDB().settings.assemblyKey };
                resetDB();
                update((d) => void Object.assign(d.settings, keys));
                await clearAudio();
                setConfirmReset(false);
                push("Demo data restored — your API keys were kept");
              }}
            >
              Reset
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-on-surface-variant leading-relaxed">This replaces all lectures, recordings, events, transactions and chats with the original demo data. API keys are kept.</p>
      </Modal>
    </>
  );
}
