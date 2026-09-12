"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { Attachment, DB } from "@/lib/db";
import { useDB } from "@/lib/useDB";
import { fmtDate, fmtTime, relativeDay } from "@/lib/date";
import { expandEvents, typeIcon, typeStyle } from "@/lib/calendar";
import { financeSnapshot, money, obligationStatus, payObligation } from "@/lib/tools";
import { EASE, Icon } from "../ui";
import { Quiz } from "../study/Quiz";

const card = "rounded-[2px] border border-border bg-surface-container-lowest overflow-hidden";
const head = "flex items-center justify-between gap-2 px-3.5 py-2 border-b border-border/70 bg-surface-container-low/60";

function TxCard({ ids, db }: { ids: string[]; db: DB }) {
  const list = ids.map((id) => db.financeTx.find((t) => t.id === id)).filter(Boolean) as DB["financeTx"];
  if (!list.length) return <p className="text-[12px] text-foreground-muted italic">Transaction removed.</p>;
  return (
    <div className={card}>
      <div className={head}>
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Ledger</span>
        <Link href="/finance" className="text-[11.5px] text-primary-container hover:underline">Open Finance →</Link>
      </div>
      <ul className="divide-y divide-border/60">
        {list.map((t) => (
          <li key={t.id} className="group flex items-center gap-3 px-3.5 py-2.5">
            <span className={`w-7 h-7 rounded-[2px] shrink-0 flex items-center justify-center ${t.type === "income" ? "bg-primary-fixed text-primary-container" : "bg-surface-container text-secondary"}`}>
              <Icon name={t.type === "income" ? "south_west" : "arrow_outward"} className="text-[16px]" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[13.5px] text-secondary truncate">{t.description || t.category}</p>
              <p className="text-[11.5px] text-foreground-muted">{t.category} · {fmtDate(t.date, { month: "short", day: "numeric" })}</p>
            </div>
            <span className={`tabular-nums text-[14px] font-semibold ${t.type === "income" ? "text-primary-container" : "text-secondary"}`}>
              {t.type === "income" ? "+" : "−"}
              {money(t.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EventsCard({ ids, db }: { ids: string[]; db: DB }) {
  const all = expandEvents(db, "1970-01-01", "2999-12-31");
  const list = ids.map((id) => all.find((e) => e.id === id) ?? db.calendarEvents.find((e) => e.id === id.split("@")[0])).filter(Boolean) as DB["calendarEvents"];
  if (!list.length) return <p className="text-[12px] text-foreground-muted italic">Event removed.</p>;
  return (
    <div className={card}>
      <div className={head}>
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Calendar</span>
        <Link href="/calendar" className="text-[11.5px] text-primary-container hover:underline">Open Calendar →</Link>
      </div>
      <ul className="divide-y divide-border/60">
        {list.slice(0, 6).map((e) => {
          const st = typeStyle(e.type);
          const d = new Date(e.date + "T00:00");
          return (
            <li key={e.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <div className="w-10 shrink-0 text-center rounded-[2px] bg-surface-container-high py-1">
                <p className="text-[9px] uppercase tracking-[0.15em] text-foreground-muted leading-none">{d.toLocaleDateString("en-US", { weekday: "short" })}</p>
                <p className="font-headline-sm text-[17px] text-secondary leading-5">{d.getDate()}</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] text-secondary truncate">{e.title}</p>
                <p className="text-[11.5px] text-foreground-muted">{e.start ? `${fmtTime(e.start)}${e.end ? `–${fmtTime(e.end)}` : ""}` : "All day"} · {relativeDay(e.date)}</p>
              </div>
              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold uppercase tracking-wide ${st.soft}`}>
                <Icon name={typeIcon(e.type)} className="text-[12px]" />
                {e.type}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BalanceCard() {
  const s = financeSnapshot();
  const max = Math.max(1, ...s.categories.map((c) => c[1]));
  return (
    <div className={card}>
      <div className="grid grid-cols-3 divide-x divide-border/70">
        {[
          { k: "Balance", v: s.balance, c: "text-secondary" },
          { k: "Spent", v: s.spent, c: "text-secondary" },
          { k: "Income", v: s.income, c: "text-primary-container" },
        ].map((m) => (
          <div key={m.k} className="px-3.5 py-3">
            <p className="font-label-kicker text-label-kicker uppercase text-foreground-muted">{m.k}</p>
            <p className={`tabular-nums text-[18px] font-semibold ${m.c}`}>{money(m.v)}</p>
          </div>
        ))}
      </div>
      {s.categories.length > 0 && (
        <div className="px-3.5 py-3 border-t border-border/70 flex flex-col gap-1.5">
          {s.categories.slice(0, 4).map(([c, v], i) => (
            <div key={c} className="flex items-center gap-2 text-[12px]">
              <span className="w-20 text-secondary truncate">{c}</span>
              <div className="flex-1 h-1.5 bg-surface-container rounded-[1px] overflow-hidden">
                <motion.div className="h-full bg-primary-container" style={{ opacity: 1 - i * 0.18 }} initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.06 }} />
              </div>
              <span className="w-16 text-right tabular-nums text-foreground-muted">{money(v)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({ planId, db }: { planId: string; db: DB }) {
  const plan = db.studyPlans.find((p) => p.id === planId);
  if (!plan) return null;
  const exam = db.calendarEvents.find((e) => e.id === plan.examEventId);
  return (
    <div className={card}>
      <div className={head}>
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Study plan · {exam?.title}</span>
        <Link href="/calendar" className="text-[11.5px] text-primary-container hover:underline">View →</Link>
      </div>
      <ol className="relative px-3.5 py-3 flex flex-col gap-3">
        <span className="absolute left-[27px] top-5 bottom-5 w-px bg-border" aria-hidden />
        {plan.sessions.map((s, i) => {
          const ev = db.calendarEvents.find((e) => e.id === s.eventId);
          if (!ev) return null;
          return (
            <motion.li key={s.eventId} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08, duration: 0.35, ease: EASE }} className="relative flex items-start gap-3">
              <span className="relative z-10 w-6 h-6 shrink-0 rounded-full bg-[#E8846F] text-white text-[11px] font-semibold flex items-center justify-center ring-4 ring-surface-container-lowest">{i + 1}</span>
              <div className="min-w-0">
                <p className="text-[13.5px] text-secondary">{ev.title}</p>
                <p className="text-[11.5px] text-foreground-muted">{fmtDate(ev.date, { weekday: "short", month: "short", day: "numeric" })} · {fmtTime(ev.start)}–{fmtTime(ev.end)}</p>
              </div>
            </motion.li>
          );
        })}
        {exam && (
          <li className="relative flex items-start gap-3">
            <span className="relative z-10 w-6 h-6 shrink-0 rounded-full bg-primary-container text-surface-container-high flex items-center justify-center ring-4 ring-surface-container-lowest">
              <Icon name="flag" className="text-[13px]" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-secondary">{exam.title}</p>
              <p className="text-[11.5px] text-foreground-muted">{fmtDate(exam.date, { weekday: "short", month: "short", day: "numeric" })}{exam.start ? ` · ${fmtTime(exam.start)}` : ""}</p>
            </div>
          </li>
        )}
      </ol>
    </div>
  );
}

function ObligationsCard({ ids, db }: { ids: string[]; db: DB }) {
  const list = ids.map((id) => db.obligations.find((o) => o.id === id)).filter(Boolean) as DB["obligations"];
  return (
    <div className={card}>
      <div className={head}>
        <span className="font-label-kicker text-label-kicker uppercase text-foreground-muted">Recurring bills</span>
      </div>
      <ul className="divide-y divide-border/60">
        {list.map((o) => {
          const s = obligationStatus(o);
          return (
            <li key={o.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${s.paid ? "bg-secondary" : s.overdue ? "bg-tertiary" : "bg-[#E8846F]"}`} />
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] text-secondary">{o.title} <span className="text-foreground-muted tabular-nums">· {money(o.amount)}</span></p>
                <p className="text-[11.5px] text-foreground-muted">{s.paid ? "Paid this month" : s.overdue ? `Overdue since ${fmtDate(s.due)}` : `Due ${relativeDay(s.due)}`}</p>
              </div>
              {!s.paid && (
                <button type="button" onClick={() => payObligation(o.id)} className="h-7 px-2.5 rounded-[2px] bg-primary-container text-surface-container-high text-[11.5px] font-semibold hover:bg-primary">
                  Mark paid
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LecturesCard({ ids, db }: { ids: string[]; db: DB }) {
  const list = ids.map((id) => db.lectures.find((l) => l.id === id)).filter(Boolean) as DB["lectures"];
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((l) => {
        const c = db.courses.find((x) => x.id === l.courseId);
        return (
          <Link key={l.id} href={`/study?lecture=${l.id}`} className="group inline-flex items-center gap-2 h-8 pl-2 pr-3 rounded-[2px] border border-border bg-surface-container-lowest hover:border-primary-container transition-colors">
            <span className="w-1.5 h-4 rounded-[1px]" style={{ background: c?.color }} />
            <span className="text-[12px] text-foreground-muted">{c?.code}</span>
            <span className="text-[12.5px] text-secondary group-hover:text-primary">{l.title}</span>
            <Icon name="north_east" className="text-[14px] text-foreground-muted group-hover:text-primary" />
          </Link>
        );
      })}
    </div>
  );
}

export function Attachments({ items }: { items: Attachment[] }) {
  const { db } = useDB();
  return (
    <div className="flex flex-col gap-2.5 mt-3">
      {items.map((a, i) => {
        const key = `${a.kind}-${i}`;
        switch (a.kind) {
          case "tx":
            return <TxCard key={key} ids={a.ids} db={db} />;
          case "events":
            return <EventsCard key={key} ids={a.ids} db={db} />;
          case "balance":
            return <BalanceCard key={key} />;
          case "plan":
            return <PlanCard key={key} planId={a.planId} db={db} />;
          case "obligations":
            return <ObligationsCard key={key} ids={a.ids} db={db} />;
          case "lectures":
            return <LecturesCard key={key} ids={a.ids} db={db} />;
          case "quiz": {
            const lec = db.lectures.find((l) => l.id === a.lectureId);
            const qs = a.questionIds.map((id) => lec?.questions.find((q) => q.id === id)).filter(Boolean) as NonNullable<typeof lec>["questions"];
            return lec && qs.length ? <Quiz key={key} lectureId={lec.id} questions={qs} compact /> : null;
          }
        }
      })}
    </div>
  );
}
