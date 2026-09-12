"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { update, uid, type FinanceTx } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { fmtDate, isoDate, monthKey, relativeDay } from "@/lib/date";
import { money as fmtMoney, obligationStatus, payObligation } from "@/lib/tools";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, categorize } from "@/lib/nlp";
import { runTurn } from "@/lib/agents";
import { DatePicker } from "@/components/basecamp/DatePicker";
import { Markdown } from "@/components/basecamp/Markdown";
import { useToast } from "@/components/basecamp/Toast";
import { useShell } from "@/components/basecamp/shell/ShellProvider";
import { CashflowChart, PaceChart, Sparkline, type MonthBar } from "@/components/basecamp/finance/Charts";
import { AnimatedNumber, Button, EASE, Field, Icon, Modal, Segmented, Select, Toggle, inputCls, stagger } from "@/components/basecamp/ui";

const Donut3D = dynamic(() => import("@/components/basecamp/three/Donut3D"), { ssr: false, loading: () => <div className="w-full h-full bc-skeleton rounded-full opacity-40" /> });

const PALETTE = ["#8B4513", "#3F6377", "#E8846F", "#90402F", "#264B5F", "#C7A48D", "#71838E", "#7A2F1F", "#A7CBE3", "#DAC2B6"];
const colorFor = (cat: string) => PALETTE[Math.abs([...cat].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % PALETTE.length];

const card = "bg-surface-container-lowest rounded-[2px] shadow-sm border border-border/50";

function TxForm({ initial, onSubmit, submitLabel }: { initial?: FinanceTx; onSubmit: (t: Omit<FinanceTx, "id">, recurring: boolean) => void; submitLabel: string }) {
  const [type, setType] = useState<"expense" | "income">((initial?.type as "expense" | "income") ?? "expense");
  const [amt, setAmt] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [date, setDate] = useState(initial?.date ?? isoDate());
  const [desc, setDesc] = useState(initial?.description ?? "");
  const [recurring, setRecurring] = useState(false);
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const guess = desc ? categorize(desc, type) : "";
  const cat = category || (guess !== "Other" ? guess : cats[0]);
  const n = parseFloat(amt.replace(/[^\d.]/g, ""));
  const submit = () => {
    if (!n || n <= 0) return;
    onSubmit({ amount: Math.round(n * 100) / 100, type, category: cat, date, description: desc.trim() || undefined, createdBy: "user" }, recurring);
    if (!initial) {
      setAmt("");
      setDesc("");
      setCategory("");
      setRecurring(false);
    }
  };
  return (
    <form onSubmit={(e) => (e.preventDefault(), submit())} className="flex flex-col gap-4">
      <Field label="Transaction type">
        <Segmented layoutId={initial ? "tx-type-edit" : "finance-type-highlight"} stretch value={type} onChange={(v) => (setType(v), setCategory(""))} options={[{ id: "expense", label: "Expense", icon: "arrow_outward" }, { id: "income", label: "Income", icon: "south_west" }]} />
      </Field>
      <Field label="Amount">
        <div className="flex items-center bg-surface-container-low rounded-[2px] overflow-hidden shadow-inner border border-transparent focus-within:border-primary-container transition-colors">
          <span className="pl-3.5 pr-1 tabular-nums text-body-lg text-foreground-muted font-medium">$</span>
          <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="0.00" className="w-full py-2.5 bg-transparent tabular-nums text-body-lg text-secondary font-semibold focus:outline-none focus-visible:outline-none placeholder:text-foreground-muted" aria-label="Amount" />
        </div>
      </Field>
      <Field label="Description">
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Trader Joe's run" className={inputCls} />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={`Category${!category && guess && guess !== "Other" ? " · auto" : ""}`}>
          <Select value={cat} onChange={setCategory} options={cats.map((c) => ({ value: c, label: c, color: colorFor(c) }))} />
        </Field>
        <Field label="Date">
          <DatePicker value={date} onChange={setDate} />
        </Field>
      </div>
      {!initial && type === "expense" && (
        <label className="flex items-center justify-between gap-3 rounded-[2px] border border-border px-3 py-2 bg-surface-container-low/50 cursor-pointer">
          <span className="text-[13px] text-secondary flex items-center gap-2"><Icon name="event_repeat" className="text-[18px] text-foreground-muted" />Repeats monthly — remind me</span>
          <Toggle checked={recurring} onChange={setRecurring} label="Repeats monthly" />
        </label>
      )}
      <Button type="submit" variant="primary" icon={initial ? "check" : "add_circle"} disabled={!n} className="w-full !h-10">{submitLabel}</Button>
    </form>
  );
}

export default function FinanceClient() {
  const { db } = useDB();
  const push = useToast();
  const { act } = useShell();
  const tx = db.financeTx;
  const money = (n: number) => fmtMoney(n, db.settings.currency);
  const thisMonth = monthKey();
  const [month, setMonth] = useState(thisMonth);
  const [filter, setFilter] = useState<"all" | "expense" | "income">("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(10);
  const [editing, setEditing] = useState<FinanceTx | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [ask, setAsk] = useState("");
  const [asking, setAsking] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [billDraft, setBillDraft] = useState<{ title: string; amount: string; day: string } | null>(null);

  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: monthKey(d), label: d.toLocaleDateString("en-US", { month: "short" }), long: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }) };
    });
  }, []);

  const stats = useMemo(() => {
    const sum = (list: FinanceTx[], t: string) => list.filter((x) => x.type === t).reduce((s, x) => s + x.amount, 0);
    const balance = tx.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    const inMonth = tx.filter((t) => t.date.startsWith(month));
    const prevKey = monthKey(new Date(+month.slice(0, 4), +month.slice(5) - 2, 1));
    const prev = tx.filter((t) => t.date.startsWith(prevKey));
    const bars: MonthBar[] = months.map((m) => {
      const l = tx.filter((t) => t.date.startsWith(m.key));
      return { key: m.key, label: m.label, income: sum(l, "income"), expense: sum(l, "expense") };
    });
    // Balance at the end of each month, for the sparkline.
    const balances = months.map((m) => tx.filter((t) => t.date.slice(0, 7) <= m.key).reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0));
    const byCat = new Map<string, number>();
    for (const t of inMonth) if (t.type === "expense") byCat.set(t.category || "Other", (byCat.get(t.category || "Other") ?? 0) + t.amount);
    const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
    const [y, mo] = month.split("-").map(Number);
    const dim = new Date(y, mo, 0).getDate();
    const today = month === thisMonth ? new Date().getDate() : dim;
    const daily = Array.from({ length: dim }, () => 0);
    for (const t of inMonth) if (t.type === "expense") daily[+t.date.slice(8) - 1] += t.amount;
    const cumulative = daily.reduce<number[]>((a, v, i) => (a.push((a[i - 1] ?? 0) + v), a), []);
    return { balance, spent: sum(inMonth, "expense"), income: sum(inMonth, "income"), prevSpent: sum(prev, "expense"), bars, balances, cats, dim, today, cumulative };
  }, [tx, month, months, thisMonth]);

  // Expected cumulative spend by day: bills land on their due day, variable budgets accrue evenly.
  const expected = useMemo(() => {
    const variable = db.budgets.reduce((s, b) => s + b.limit, 0);
    const bills = db.obligations.filter((o) => o.active);
    return Array.from({ length: stats.dim }, (_, i) => {
      const day = i + 1;
      const fixed = bills.filter((o) => Math.min(o.dueDay, stats.dim) <= day).reduce((s, o) => s + o.amount, 0);
      return fixed + (variable * day) / stats.dim;
    });
  }, [db.budgets, db.obligations, stats.dim]);
  const spentDelta = stats.prevSpent ? (stats.spent - stats.prevSpent) / stats.prevSpent : 0;
  const savingsRate = stats.income ? (stats.income - stats.spent) / stats.income : 0;
  const slices = stats.cats.map(([label, value]) => ({ label, value, color: colorFor(label) }));

  const ledger = useMemo(
    () =>
      [...tx]
        .filter((t) => (month === "all" ? true : t.date.startsWith(month)))
        .filter((t) => filter === "all" || t.type === filter)
        .filter((t) => !query || `${t.description} ${t.category} ${t.amount}`.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    [tx, month, filter, query]
  );

  const add = (t: Omit<FinanceTx, "id">, recurring: boolean) => {
    const full: FinanceTx = { ...t, id: uid("tx") };
    update((d) => {
      d.financeTx.push(full);
      if (recurring && !d.obligations.some((o) => o.title.toLowerCase() === (t.description ?? "").toLowerCase()))
        d.obligations.push({ id: uid("ob"), title: t.description || t.category || "Bill", amount: t.amount, category: t.category || "Other", cadence: "monthly", dueDay: Math.min(28, +t.date.slice(8)), lastPaidPeriod: t.date.slice(0, 7), active: true, learnedFrom: "user" });
    });
    push(`${t.type === "income" ? "Income" : "Expense"} recorded · ${money(t.amount)}${recurring ? " · I'll remind you monthly" : ""}`, "success", { action: { label: "Undo", onClick: () => update((d) => void (d.financeTx = d.financeTx.filter((x) => x.id !== full.id))) } });
    setAddOpen(false);
  };
  const remove = (t: FinanceTx) => {
    update((d) => void (d.financeTx = d.financeTx.filter((x) => x.id !== t.id)));
    push(`Removed ${t.description ?? t.category}`, "success", { action: { label: "Undo", onClick: () => update((d) => void d.financeTx.push(t)) } });
  };

  const exportCsv = () => {
    const rows = [["date", "type", "category", "amount", "description"], ...tx.map((t) => [t.date, t.type, t.category ?? "", String(t.amount), t.description ?? ""])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "basecamp-finance.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const askAgent = async (text = ask) => {
    if (!text.trim()) return;
    setAsking(true);
    setReply(null);
    try {
      const r = await runTurn([], text, () => {}, "finance");
      setReply(r.reply);
      setAsk("");
    } finally {
      setAsking(false);
    }
  };

  const financeNotes = db.notifications.filter((n) => !n.dismissed && !n.resolved && (n.kind === "obligation" || n.kind === "finance") && n.actions?.length).slice(0, 2);

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="flex flex-col w-full gap-6 sm:gap-space-xl">
      <motion.div variants={stagger.item} className="flex flex-col md:flex-row md:items-end justify-between gap-space-sm">
        <div className="flex flex-col">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Personal Finance</span>
          <h1 className="font-headline-lg text-[32px] sm:text-headline-lg text-secondary tracking-tight">Finance</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select className="w-[170px]" value={month} onChange={setMonth} options={[...months].reverse().map((m) => ({ value: m.key, label: m.long, icon: "calendar_month" }))} label="Month" />
          <Button icon="file_download" onClick={exportCsv} disabled={!tx.length}><span className="hidden sm:inline">Export CSV</span></Button>
          <Button variant="primary" icon="add" className="lg:hidden" onClick={() => setAddOpen(true)}>Add</Button>
        </div>
      </motion.div>

      {/* Finance agent bar */}
      <motion.div variants={stagger.item} className={`${card} p-3 sm:p-4 flex flex-col gap-3`}>
        <form onSubmit={(e) => (e.preventDefault(), askAgent())} className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-[2px] bg-secondary-container text-on-secondary-fixed-variant flex items-center justify-center shrink-0">
            <Icon name={asking ? "progress_activity" : "account_balance_wallet"} className={`text-[19px] ${asking ? "animate-spin" : ""}`} />
          </span>
          <input value={ask} onChange={(e) => setAsk(e.target.value)} disabled={asking} placeholder="Tell the finance agent… “spent $12 on lunch”, “paid rent”, “set dining budget to $100”" className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] text-secondary placeholder:text-foreground-muted focus:outline-none focus-visible:outline-none" aria-label="Message the finance agent" />
          <Button type="submit" variant="primary" icon="send" disabled={asking || !ask.trim()} size="sm" />
        </form>
        <AnimatePresence>
          {reply && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
              <div className="flex items-start gap-2 pl-11 pr-2 text-[13.5px] text-on-surface leading-relaxed">
                <div className="flex-1 min-w-0"><Markdown compact>{reply}</Markdown></div>
                <button type="button" onClick={() => setReply(null)} aria-label="Dismiss" className="text-foreground-muted hover:text-secondary"><Icon name="close" className="text-[16px]" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex gap-1.5 overflow-x-auto pl-11 -mr-2 pr-2">
          {["How much did I spend on dining?", "Did I pay rent?", "Got paid $220 for tutoring", "What bills are unpaid?"].map((s) => (
            <button key={s} type="button" disabled={asking} onClick={() => askAgent(s)} className="shrink-0 px-2.5 py-1 rounded-[2px] border border-border/70 text-[12px] text-secondary hover:border-outline hover:text-primary transition-colors">“{s}”</button>
          ))}
        </div>
      </motion.div>

      {financeNotes.length > 0 && (
        <motion.div variants={stagger.item} className="grid gap-3 md:grid-cols-2">
          {financeNotes.map((n) => (
            <motion.div layout key={n.id} className="rounded-[2px] border border-[#E8846F]/40 bg-[linear-gradient(135deg,#fff2e2,#ffffff)] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="w-10 h-10 rounded-[2px] bg-secondary-container text-on-secondary-fixed-variant flex items-center justify-center shrink-0"><Icon name="payments" className="text-[20px]" /></span>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-secondary">{n.title}</p>
                <p className="text-[12.5px] text-on-surface-variant">{n.body}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {n.actions!.map((a) => (
                  <button key={a.label} type="button" onClick={() => act(n.id, a.action)} className={`h-8 px-3 rounded-[2px] text-[12px] font-medium whitespace-nowrap ${a.primary ? "bg-primary-container text-surface-container-high hover:bg-primary" : "border border-border bg-surface-container-lowest text-secondary hover:border-outline"}`}>{a.label}</button>
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Metrics */}
      <motion.div variants={stagger.item} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-space-lg">
        {[
          { k: "Current Balance", v: stats.balance, cls: stats.balance >= 0 ? "text-secondary" : "text-tertiary", extra: <Sparkline values={stats.balances} className="w-full h-8 mt-2" color="#3F6377" /> },
          { k: month === thisMonth ? "This Month — Spent" : "Spent", v: stats.spent, cls: "text-secondary", extra: stats.prevSpent ? <p className={`text-[11.5px] mt-1 flex items-center gap-1 ${spentDelta > 0 ? "text-tertiary" : "text-secondary"}`}><Icon name={spentDelta > 0 ? "trending_up" : "trending_down"} className="text-[15px]" />{Math.abs(Math.round(spentDelta * 100))}% vs last month</p> : null },
          { k: month === thisMonth ? "This Month — Income" : "Income", v: stats.income, cls: "text-primary", extra: <p className="text-[11.5px] mt-1 text-foreground-muted">{tx.filter((t) => t.type === "income" && t.date.startsWith(month)).length} deposits</p> },
          { k: "Savings Rate", v: savingsRate * 100, cls: savingsRate >= 0 ? "text-secondary" : "text-tertiary", pct: true, extra: <div className="mt-2 h-1.5 bg-surface-container rounded-[1px] overflow-hidden"><motion.div className={`h-full ${savingsRate >= 0 ? "bg-secondary" : "bg-tertiary"}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.abs(savingsRate) * 100)}%` }} transition={{ duration: 1, ease: EASE }} /></div> },
        ].map((m) => (
          <motion.div key={m.k} whileHover={{ y: -2 }} className={`${card} p-4 sm:p-5 flex flex-col`}>
            <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">{m.k}</span>
            <AnimatedNumber value={m.v} format={(n) => ("pct" in m ? `${Math.round(n)}%` : money(n))} className={`text-[22px] sm:text-headline-lg font-semibold tracking-tight leading-tight mt-1 ${m.cls}`} />
            {m.extra}
          </motion.div>
        ))}
      </motion.div>

      {/* Charts */}
      <motion.div variants={stagger.item} className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <section className={`${card} lg:col-span-7 p-5 sm:p-6 flex flex-col gap-3`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-space-xs">
              <Icon name="bar_chart" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm text-secondary">Cash Flow</h2>
            </div>
            <div className="flex items-center gap-3 text-[11.5px] text-foreground-muted">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-[#3F6377]" />Income</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-[#8B4513]" />Expenses</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-[#E8846F]" />Net</span>
            </div>
          </div>
          <CashflowChart data={stats.bars} money={money} />
        </section>

        <section className={`${card} lg:col-span-5 p-5 sm:p-6 flex flex-col gap-3`}>
          <div className="flex items-center gap-space-xs">
            <Icon name="donut_large" className="text-[20px] text-secondary" />
            <h2 className="font-headline-sm text-headline-sm text-secondary">Spending by Category</h2>
          </div>
          {slices.length === 0 ? (
            <div className="text-foreground-muted text-[14px] text-center py-16">No expenses recorded for this month.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] lg:grid-cols-1 xl:grid-cols-[1fr_1fr] gap-3 items-center">
              <div className="relative h-[220px]">
                <Donut3D slices={slices} hover={hover} setHover={setHover} className="absolute inset-0" />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <AnimatePresence mode="wait">
                    <motion.div key={hover ?? "total"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }} className="text-center bg-surface-container-lowest/70 backdrop-blur-sm px-2 py-1 rounded-[2px]">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-foreground-muted">{hover !== null ? slices[hover]?.label : "Total"}</p>
                      <p className="text-[18px] font-semibold tabular-nums text-secondary">{money(hover !== null ? slices[hover]?.value ?? 0 : stats.spent)}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              <ul className="flex flex-col gap-1.5">
                {slices.map((s, i) => {
                  const b = db.budgets.find((x) => x.category === s.label);
                  const pct = b ? s.value / b.limit : null;
                  return (
                    <li key={s.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={`rounded-[2px] px-2 py-1.5 transition-colors cursor-default ${hover === i ? "bg-surface-container" : ""}`}>
                      <div className="flex items-center gap-2 text-[12.5px]">
                        <span className="w-2.5 h-2.5 rounded-[1px] shrink-0" style={{ background: s.color }} />
                        <span className="flex-1 text-secondary truncate">{s.label}</span>
                        <span className="tabular-nums text-secondary font-medium">{money(s.value)}</span>
                        <span className="w-9 text-right tabular-nums text-foreground-muted text-[11px]">{Math.round((s.value / (stats.spent || 1)) * 100)}%</span>
                      </div>
                      {b && (
                        <div className="flex items-center gap-2 mt-1 pl-[18px]">
                          <div className="flex-1 h-1 bg-surface-container rounded-[1px] overflow-hidden">
                            <motion.div className={`h-full ${pct! > 1 ? "bg-tertiary" : pct! > 0.85 ? "bg-[#E8846F]" : "bg-secondary"}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct! * 100)}%` }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.05 }} />
                          </div>
                          <span className={`text-[10.5px] tabular-nums ${pct! > 1 ? "text-tertiary font-semibold" : "text-foreground-muted"}`}>of {money(b.limit)}</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        <section className={`${card} lg:col-span-7 p-5 sm:p-6 flex flex-col gap-3`}>
          <div className="flex items-center gap-space-xs">
            <Icon name="show_chart" className="text-[20px] text-secondary" />
            <h2 className="font-headline-sm text-headline-sm text-secondary">Month-to-date Pace</h2>
          </div>
          <PaceChart cumulative={stats.cumulative} expected={expected} daysInMonth={stats.dim} today={stats.today} money={money} />
        </section>

        <section className={`${card} lg:col-span-5 p-5 sm:p-6 flex flex-col gap-3`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-space-xs">
              <Icon name="event_repeat" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm text-secondary">Bills &amp; Obligations</h2>
            </div>
            <Button size="sm" variant="ghost" icon="add" onClick={() => setBillDraft({ title: "", amount: "", day: "1" })}>Add</Button>
          </div>
          <p className="text-[12px] text-foreground-muted -mt-1.5">The finance agent remembers these and asks each month whether you&apos;ve paid.</p>
          <ul className="flex flex-col divide-y divide-border/60">
            {db.obligations.filter((o) => o.active).map((o) => {
              const s = obligationStatus(o);
              return (
                <motion.li layout key={o.id} className="flex items-center gap-3 py-2.5">
                  <span className={`w-9 h-9 rounded-[2px] flex items-center justify-center shrink-0 ${s.paid ? "bg-secondary-container/70 text-on-secondary-container" : s.overdue ? "bg-tertiary-fixed text-tertiary" : "bg-primary-fixed/60 text-primary-container"}`}>
                    <Icon name={s.paid ? "task_alt" : s.overdue ? "priority_high" : "schedule"} className="text-[18px]" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] text-secondary font-medium truncate">{o.title}</p>
                    <p className="text-[11.5px] text-foreground-muted">{s.paid ? "Paid this month" : s.overdue ? `Overdue · was due ${fmtDate(s.due)}` : `Due ${relativeDay(s.due)}`}{o.learnedFrom === "agent" ? " · learned by agent" : ""}</p>
                  </div>
                  <span className="tabular-nums text-[13.5px] font-semibold text-secondary">{money(o.amount)}</span>
                  {!s.paid && (
                    <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={() => { payObligation(o.id); push(`${o.title} marked paid · ${money(o.amount)} logged`); }} className="h-7 px-2.5 rounded-[2px] bg-primary-container text-surface-container-high text-[11.5px] font-semibold hover:bg-primary whitespace-nowrap">
                      Mark paid
                    </motion.button>
                  )}
                </motion.li>
              );
            })}
          </ul>
        </section>
      </motion.div>

      {/* Ledger */}
      <motion.div variants={stagger.item} className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <section className={`${card} hidden lg:flex lg:col-span-5 p-6 flex-col gap-space-md self-start`}>
          <div className="flex items-center gap-space-xs pb-space-sm border-b border-border">
            <Icon name="edit_note" className="text-[20px] text-primary" />
            <h2 className="font-headline-sm text-headline-sm text-secondary">Record Transaction</h2>
          </div>
          <TxForm onSubmit={add} submitLabel="Add Transaction" />
        </section>

        <section className={`${card} lg:col-span-7 p-4 sm:p-6 flex flex-col gap-space-md`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-space-sm border-b border-border">
            <div className="flex items-center gap-space-xs">
              <Icon name="receipt_long" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm text-secondary">Transactions</h2>
              <span className="text-[11px] text-foreground-muted tabular-nums">{ledger.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-40">
                <Icon name="search" className="absolute left-2 top-1/2 -translate-y-1/2 text-[15px] text-foreground-muted" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className={`${inputCls} !pl-7 !py-1 !h-8 !text-[12.5px]`} aria-label="Search transactions" />
              </div>
              <Segmented layoutId="ledger-filter" size="sm" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "expense", label: "Out" }, { id: "income", label: "In" }]} />
            </div>
          </div>
          {ledger.length === 0 ? (
            <div className="text-foreground-muted text-[14px] py-10 text-center">No transactions match.</div>
          ) : (
            <ul className="flex flex-col">
              <AnimatePresence initial={false} mode="popLayout">
                {ledger.slice(0, limit).map((t) => (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="group flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-[2px] hover:bg-surface-container-low transition-colors border-b border-border/40 last:border-b-0"
                  >
                    <span className="w-8 h-8 rounded-[2px] shrink-0 flex items-center justify-center" style={{ background: `${colorFor(t.category ?? "Other")}1f`, color: colorFor(t.category ?? "Other") }}>
                      <Icon name={t.type === "income" ? "south_west" : "arrow_outward"} className="text-[16px]" />
                    </span>
                    <button type="button" onClick={() => setEditing(t)} className="flex-1 min-w-0 text-left">
                      <p className="text-[14px] text-secondary truncate flex items-center gap-1.5">
                        {t.description || (t.type === "income" ? "Income" : "Expense")}
                        {t.createdBy === "agent" && <Icon name="smart_toy" className="text-[13px] text-primary-container" />}
                        {t.obligationId && <Icon name="event_repeat" className="text-[13px] text-foreground-muted" />}
                      </p>
                      <p className="text-[11.5px] text-foreground-muted">
                        <span className="uppercase tracking-[0.12em] text-[10px]">{t.category ?? "—"}</span> · {fmtDate(t.date, { month: "short", day: "numeric" })}
                      </p>
                    </button>
                    <span className={`tabular-nums text-[14px] font-semibold ${t.type === "income" ? "text-primary" : "text-secondary"}`}>
                      {t.type === "income" ? "+" : "−"}{money(t.amount)}
                    </span>
                    <button onClick={() => remove(t)} type="button" className="p-1 rounded-[2px] text-foreground-muted hover:text-tertiary hover:bg-surface-container sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity" aria-label={`Delete ${t.description ?? "transaction"}`}>
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          {ledger.length > limit && (
            <button type="button" onClick={() => setLimit((l) => l + 15)} className="self-center text-[12.5px] text-primary-container hover:underline">
              Show {Math.min(15, ledger.length - limit)} more
            </button>
          )}
        </section>
      </motion.div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Record transaction" icon="edit_note">
        <TxForm onSubmit={add} submitLabel="Add Transaction" />
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit transaction" icon="receipt_long" kicker={editing?.createdBy === "agent" ? "Logged by finance agent" : "Transaction"}>
        {editing && (
          <div className="flex flex-col gap-4">
            <TxForm
              key={editing.id}
              initial={editing}
              submitLabel="Save changes"
              onSubmit={(t) => {
                update((d) => {
                  const i = d.financeTx.findIndex((x) => x.id === editing.id);
                  if (i >= 0) d.financeTx[i] = { ...d.financeTx[i], ...t, createdBy: d.financeTx[i].createdBy };
                });
                setEditing(null);
                push("Transaction updated");
              }}
            />
            <Button variant="ghost" icon="delete" className="!text-tertiary self-start" onClick={() => (remove(editing), setEditing(null))}>Delete transaction</Button>
          </div>
        )}
      </Modal>
      <Modal
        open={!!billDraft}
        onClose={() => setBillDraft(null)}
        title="Remember a monthly bill"
        icon="event_repeat"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBillDraft(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!billDraft?.title.trim() || !parseFloat(billDraft?.amount ?? "")}
              onClick={() => {
                const b = billDraft!;
                update((d) => void d.obligations.push({ id: uid("ob"), title: b.title.trim(), amount: parseFloat(b.amount), category: categorize(b.title, "expense"), cadence: "monthly", dueDay: Math.min(28, Math.max(1, +b.day || 1)), active: true, learnedFrom: "user" }));
                setBillDraft(null);
                push("I'll check in about it every month");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        {billDraft && (
          <div className="flex flex-col gap-4">
            <Field label="Name"><input value={billDraft.title} onChange={(e) => setBillDraft({ ...billDraft, title: e.target.value })} placeholder="e.g. Gym membership" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Amount"><input inputMode="decimal" value={billDraft.amount} onChange={(e) => setBillDraft({ ...billDraft, amount: e.target.value })} placeholder="0.00" className={inputCls} /></Field>
              <Field label="Due day"><Select value={billDraft.day} onChange={(v) => setBillDraft({ ...billDraft, day: v })} options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `Day ${i + 1}` }))} /></Field>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
}
