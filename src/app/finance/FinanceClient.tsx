"use client";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { addTransaction, deleteTransaction, type FinanceTx } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { useToast } from "@/components/basecamp/Toast";

const CATEGORIES = ["Tuition", "Housing", "Utilities", "Groceries", "Software", "Personal", "Other"];
const CHART_COLORS = ["#8B4513", "#3F6377", "#E8846F", "#90402F", "#71838E", "#264B5F", "#7A2F1F"];

function money(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export default function FinanceClient() {
  const { db, refresh } = useDB();
  const push = useToast();
  const tx = db.financeTx;

  const [amt, setAmt] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [desc, setDesc] = useState("");

  const balance = useMemo(
    () => tx.reduce((sum, t) => sum + (t.type === "income" ? t.amount : -t.amount), 0),
    [tx]
  );
  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthSpent = useMemo(
    () => tx.filter((t) => t.type === "expense" && t.date.startsWith(thisMonth)).reduce((s, t) => s + t.amount, 0),
    [tx, thisMonth]
  );
  const monthIncome = useMemo(
    () => tx.filter((t) => t.type === "income" && t.date.startsWith(thisMonth)).reduce((s, t) => s + t.amount, 0),
    [tx, thisMonth]
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tx) {
      if (t.type !== "expense") continue;
      const c = t.category || "Other";
      map.set(c, (map.get(c) ?? 0) + t.amount);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [tx]);
  const maxCategory = Math.max(1, ...byCategory.map((c) => c[1]));

  const add = () => {
    const n = parseFloat(amt);
    if (!n || n <= 0) return;
    addTransaction({ id: `tx-${Date.now()}`, amount: n, type, category, date, description: desc || undefined });
    push("Transaction recorded");
    setAmt("");
    setDesc("");
    refresh();
  };

  const remove = (id: string) => {
    deleteTransaction(id);
    push("Transaction removed");
    refresh();
  };

  const exportCsv = () => {
    const rows = [["date", "type", "category", "amount", "description"], ...tx.map((t) => [t.date, t.type, t.category ?? "", String(t.amount), t.description ?? ""])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "basecamp-finance.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const recent = [...tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <div className="flex flex-col w-full gap-space-xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between pb-space-sm gap-space-sm">
        <div className="flex flex-col">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Personal Finance</span>
          <h1 className="font-headline-lg text-headline-lg text-secondary tracking-tight">Finance</h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={tx.length === 0}
          className="flex items-center gap-1.5 px-space-md py-1.5 rounded-[2px] bg-surface-container-lowest text-secondary font-label-md text-label-md shadow-sm hover:bg-surface-variant transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[16px] text-foreground-muted">file_download</span>
          <span>Export CSV</span>
        </button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
        <div className="bg-surface-container-lowest rounded-[2px] p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Current Balance</span>
          <span className={`font-tabular-counter text-headline-lg font-semibold tracking-tight ${balance >= 0 ? "text-secondary" : "text-tertiary"}`}>{money(balance)}</span>
        </div>
        <div className="bg-surface-container-lowest rounded-[2px] p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">This Month — Spent</span>
          <span className="font-tabular-counter text-headline-lg text-secondary font-semibold tracking-tight">{money(monthSpent)}</span>
        </div>
        <div className="bg-surface-container-lowest rounded-[2px] p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">This Month — Income</span>
          <span className="font-tabular-counter text-headline-lg text-primary font-semibold tracking-tight">{money(monthIncome)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Add Transaction */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-[2px] p-6 shadow-sm flex flex-col gap-space-md">
          <div className="flex items-center gap-space-xs pb-space-sm border-b border-border">
            <span className="material-symbols-outlined text-[20px] text-primary">edit_note</span>
            <h2 className="font-headline-sm text-headline-sm text-secondary">Record Transaction</h2>
          </div>
          <div>
            <label className="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Transaction Type</label>
            <div className="relative grid grid-cols-2 gap-1 bg-surface-container p-1 rounded-[2px] border border-border shadow-sm">
              {(["expense", "income"] as const).map((t) => {
                const isActive = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className="relative flex items-center justify-center rounded-[2px] isolate py-1.5"
                  >
                    {isActive && (
                      <motion.div
                        layoutId="finance-type-highlight"
                        className="absolute inset-0 rounded-[2px] bg-surface-container-lowest shadow-sm border border-border/50"
                        transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }}
                      />
                    )}
                    <motion.span
                      animate={{ color: isActive ? "#3f6377" : "#71838E" }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="relative z-10 flex items-center justify-center gap-1.5 px-3 font-label-md text-label-md capitalize"
                    >
                      <span className="material-symbols-outlined text-[16px]">{t === "expense" ? "arrow_outward" : "south_west"}</span>
                      <span>{t}</span>
                    </motion.span>
                    {!isActive && <span className="absolute inset-0 rounded-[2px] hover:bg-surface-variant/40 transition-colors duration-200 -z-0" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Amount</label>
            <div className="flex items-center bg-surface-container-low rounded-[2px] overflow-hidden shadow-inner">
              <span className="pl-3.5 pr-1 font-tabular-counter text-body-lg text-foreground-muted font-medium">$</span>
              <input
                value={amt}
                onChange={(e) => setAmt(e.target.value)}
                placeholder="0.00"
                className="w-full py-2.5 bg-transparent font-tabular-counter text-body-lg text-secondary font-semibold focus:outline-none placeholder-foreground-muted"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
            <div>
              <label className="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-surface-container-low text-secondary font-body-sm text-body-sm py-2.5 px-3 rounded-[2px] focus:outline-none">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-surface-container-low text-secondary font-tabular-counter text-body-sm py-2.5 px-3 rounded-[2px] focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Description</label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Optional note" className="w-full bg-surface-container-low text-secondary font-body-sm text-body-sm py-2 px-3 rounded-[2px] focus:outline-none placeholder-foreground-muted" />
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!amt}
            className="mt-space-xs w-full py-2.5 px-space-md bg-primary-container hover:bg-primary text-surface-container-high rounded-[2px] shadow-sm font-label-lg text-label-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Add Transaction</span>
          </button>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-[2px] p-6 shadow-sm flex flex-col gap-space-md">
          <div className="flex items-center gap-space-xs pb-space-sm border-b border-border">
            <span className="material-symbols-outlined text-[20px] text-secondary">receipt_long</span>
            <h2 className="font-headline-sm text-headline-sm text-secondary">Recent Transactions</h2>
          </div>
          {recent.length === 0 ? (
            <div className="text-foreground-muted font-body-sm text-body-sm py-6 text-center">No transactions yet — add your first one.</div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-container-high/60 text-foreground-muted font-label-kicker text-label-kicker uppercase tracking-widest">
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <motion.tbody layout>
                  <AnimatePresence initial={false} mode="popLayout">
                    {recent.map((t) => (
                      <motion.tr
                        key={t.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8, transition: { duration: 0.24 } }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], layout: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                        className="hover:bg-surface-container-low transition-colors group"
                      >
                        <td className="py-3 px-3 font-body-md text-body-md text-secondary">{t.description || (t.type === "income" ? "Income" : "Expense")}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] font-label-kicker text-label-kicker uppercase bg-surface-container text-secondary font-medium">{t.category ?? "—"}</span>
                        </td>
                        <td className={`py-3 px-3 text-right font-tabular-counter text-body-md font-semibold ${t.type === "income" ? "text-primary" : "text-secondary"}`}>
                          {t.type === "income" ? "+" : "-"}
                          {money(t.amount)}
                        </td>
                        <td className="py-3 px-3 font-tabular-counter text-body-sm text-secondary">{t.date}</td>
                        <td className="py-3 px-2 text-right">
                          <button onClick={() => remove(t.id)} type="button" className="p-1 rounded-[2px] text-foreground-muted hover:text-tertiary hover:bg-surface-container opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:opacity-100 transition-opacity duration-200" title="Delete">
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </motion.tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Spending by Category chart */}
      <div className="flex flex-col gap-space-md">
        <div className="flex items-center gap-space-xs">
          <span className="material-symbols-outlined text-[20px] text-secondary">analytics</span>
          <h2 className="font-headline-md text-headline-md text-secondary tracking-tight">Spending by Category</h2>
        </div>
        <div className="bg-surface-container-lowest rounded-[2px] p-6 shadow-sm">
          {byCategory.length === 0 ? (
            <div className="text-foreground-muted font-body-sm text-body-sm text-center py-8">No expenses recorded yet.</div>
          ) : (
            <div className="flex items-end gap-space-lg h-52 pt-4">
              {byCategory.map(([cat, amount], i) => (
                <div key={cat} className="flex flex-col items-center gap-2 flex-1 h-full justify-end">
                  <span className="font-tabular-counter text-[11px] text-secondary font-semibold">{money(amount)}</span>
                  <div
                    className="w-full max-w-12 rounded-t"
                    style={{ height: `${Math.max(6, (amount / maxCategory) * 140)}px`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                  />
                  <span className="font-body-sm text-body-sm text-foreground-muted">{cat}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
