"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "../ui";

const fmtK = (n: number) => (Math.abs(n) >= 1000 ? `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `$${Math.round(n)}`);

export type MonthBar = { key: string; label: string; income: number; expense: number };

/** Grouped income/expense bars with a net line; hover a month for details. */
export function CashflowChart({ data, money }: { data: MonthBar[]; money: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 240;
  const pad = { l: 44, r: 12, t: 16, b: 30 };
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const niceMax = Math.ceil(max / 500) * 500;
  const cw = (W - pad.l - pad.r) / data.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / niceMax);
  const bw = Math.min(22, cw * 0.28);
  const net = data.map((d, i) => [pad.l + cw * i + cw / 2, y(Math.max(0, d.income - d.expense))] as const);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => niceMax * t);
  const h = hover !== null ? data[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Income versus expenses over the last six months" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeOpacity={t === 0 ? 1 : 0.45} strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-foreground-muted" fontSize="10.5">{fmtK(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + cw * i + cw / 2;
          return (
            <g key={d.key} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + cw * i} y={pad.t} width={cw} height={H - pad.t - pad.b} fill={hover === i ? "var(--color-surface-container)" : "transparent"} opacity={0.6} />
              <motion.rect x={cx - bw - 2} width={bw} rx={1.5} fill="#3F6377" initial={{ y: y(0), height: 0 }} animate={{ y: y(d.income), height: y(0) - y(d.income) }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.06 }} opacity={hover === null || hover === i ? 1 : 0.4} />
              <motion.rect x={cx + 2} width={bw} rx={1.5} fill="#8B4513" initial={{ y: y(0), height: 0 }} animate={{ y: y(d.expense), height: y(0) - y(d.expense) }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.06 + 0.05 }} opacity={hover === null || hover === i ? 1 : 0.4} />
              <text x={cx} y={H - 10} textAnchor="middle" fontSize="11" className={hover === i ? "fill-secondary font-semibold" : "fill-foreground-muted"}>{d.label}</text>
            </g>
          );
        })}
        <motion.path d={net.map(([x, yy], i) => `${i ? "L" : "M"}${x},${yy}`).join(" ")} fill="none" stroke="#E8846F" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE, delay: 0.4 }} style={{ pointerEvents: "none" }} />
        {net.map(([x, yy], i) => (
          <motion.circle key={i} cx={x} cy={yy} r={hover === i ? 4.5 : 3} fill="#fff" stroke="#E8846F" strokeWidth={2} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.08 }} style={{ pointerEvents: "none" }} />
        ))}
      </svg>
      <AnimatePresence>
        {h && hover !== null && (
          <motion.div
            key="tip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, left: `${((pad.l + cw * hover + cw / 2) / W) * 100}%` }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute top-0 -translate-x-1/2 pointer-events-none bg-inverse-surface text-inverse-on-surface rounded-[2px] px-3 py-2 text-[12px] shadow-lg whitespace-nowrap"
          >
            <p className="font-semibold mb-0.5">{h.label}</p>
            <p className="tabular-nums"><span className="inline-block w-2 h-2 bg-[#3F6377] mr-1.5" />In {money(h.income)}</p>
            <p className="tabular-nums"><span className="inline-block w-2 h-2 bg-[#8B4513] mr-1.5" />Out {money(h.expense)}</p>
            <p className={`tabular-nums mt-0.5 ${h.income - h.expense >= 0 ? "text-primary-fixed-dim" : "text-tertiary-fixed-dim"}`}>Net {h.income - h.expense >= 0 ? "+" : "−"}{money(Math.abs(h.income - h.expense))}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Round an axis maximum up to a friendly number (100, 250, 500, 1k, 2.5k…). */
function niceCeil(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, v))));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/**
 * Cumulative spend this month against the expected pace: fixed bills step up on their due day,
 * variable budgets accrue evenly. A dotted line projects the current daily rate to month end.
 */
export function PaceChart({ cumulative, expected, daysInMonth, today, money }: { cumulative: number[]; expected: number[]; daysInMonth: number; today: number; money: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 220;
  const pad = { l: 48, r: 18, t: 14, b: 28 };
  const spent = cumulative[today - 1] ?? 0;
  const pace = expected[today - 1] ?? 0;
  const budget = expected[daysInMonth - 1] ?? 0;
  const perDay = today ? spent / today : 0;
  const projected = today < daysInMonth ? spent + perDay * (daysInMonth - today) : spent;
  const top = niceCeil(Math.max(budget, projected, spent, 1) * 1.05);
  const x = (d: number) => pad.l + ((W - pad.l - pad.r) * (d - 1)) / Math.max(1, daysInMonth - 1);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const actual = cumulative.slice(0, today);
  const line = actual.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = actual.length ? `${line} L${x(actual.length).toFixed(1)},${y(0)} L${x(1).toFixed(1)},${y(0)} Z` : "";
  // Expected pace holds its value until the next day, then steps (bills land on a specific day).
  const paceD = expected.map((v, i) => (i === 0 ? `M${x(1)},${y(v)}` : `L${x(i + 1)},${y(expected[i - 1])} L${x(i + 1)},${y(v)}`)).join(" ");
  const ticks = [0, top / 2, top];
  const hv = hover !== null ? { d: hover, v: cumulative[hover - 1] ?? 0, e: expected[hover - 1] ?? 0 } : null;
  const over = spent > pace;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 min-h-[42px]">
        <div>
          <p className="text-[11px] text-foreground-muted">{hv ? `Day ${hv.d}` : "Spent so far"}</p>
          <p className="text-[20px] font-semibold tabular-nums text-secondary leading-7">{money(hv ? hv.v : spent)}</p>
        </div>
        <div className="flex gap-4 sm:gap-5 text-right">
          <div>
            <p className="text-[11px] text-foreground-muted">{hv ? "Expected by then" : "vs. pace"}</p>
            <p className={`text-[13px] font-semibold tabular-nums ${!hv && over ? "text-tertiary" : "text-secondary"}`}>{hv ? money(hv.e) : `${money(Math.abs(spent - pace))} ${over ? "over" : "under"}`}</p>
          </div>
          <div>
            <p className="text-[11px] text-foreground-muted">Projected</p>
            <p className={`text-[13px] font-semibold tabular-nums ${projected > budget ? "text-tertiary" : "text-secondary"}`}>{money(projected)}</p>
          </div>
          <div>
            <p className="text-[11px] text-foreground-muted">Budget</p>
            <p className="text-[13px] font-semibold tabular-nums text-secondary">{money(budget)}</p>
          </div>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none"
        role="img"
        aria-label="Cumulative spending this month against the expected pace"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const d = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (daysInMonth - 1)) + 1;
          setHover(d >= 1 && d <= today ? d : null);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="pace-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8B4513" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#8B4513" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeOpacity={t ? 0.5 : 1} strokeDasharray={t ? "3 4" : undefined} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="10.5" className="fill-foreground-muted">{fmtK(t)}</text>
          </g>
        ))}
        <path d={paceD} fill="none" stroke="#3F6377" strokeWidth={1.5} strokeDasharray="5 4" strokeLinejoin="round" />
        {today < daysInMonth && actual.length > 0 && <line x1={x(today)} y1={y(spent)} x2={x(daysInMonth)} y2={y(projected)} stroke="#8B4513" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="1.5 4" strokeLinecap="round" />}
        {today < daysInMonth && (
          <g>
            <line x1={x(today)} x2={x(today)} y1={pad.t + 12} y2={y(0)} stroke="var(--color-outline-variant)" strokeDasharray="2 3" />
            <text x={x(today)} y={pad.t + 6} textAnchor="middle" fontSize="9.5" className="fill-foreground-muted" style={{ letterSpacing: "0.14em" }}>TODAY</text>
          </g>
        )}
        <motion.path key={`a-${today}-${daysInMonth}`} d={area} fill="url(#pace-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }} />
        <motion.path key={`l-${today}-${daysInMonth}`} d={line} fill="none" stroke="#8B4513" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: EASE }} />
        {actual.length > 0 && <circle cx={x(actual.length)} cy={y(spent)} r={4.5} fill="#8B4513" stroke="#fff" strokeWidth={2} />}
        {[1, 8, 15, 22, daysInMonth].map((d) => (
          <text key={d} x={x(d)} y={H - 9} textAnchor="middle" fontSize="10.5" className="fill-foreground-muted">{d}</text>
        ))}
        {hv && (
          <g style={{ pointerEvents: "none" }}>
            <line x1={x(hv.d)} x2={x(hv.d)} y1={pad.t} y2={y(0)} stroke="var(--color-outline)" strokeDasharray="2 3" />
            <circle cx={x(hv.d)} cy={y(hv.e)} r={3.5} fill="#fff" stroke="#3F6377" strokeWidth={2} />
            <circle cx={x(hv.d)} cy={y(hv.v)} r={4.5} fill="#fff" stroke="#8B4513" strokeWidth={2.2} />
          </g>
        )}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-foreground-muted">
        <span className="flex items-center gap-1.5"><span className="w-4 h-[2px] bg-[#8B4513]" />Actual</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dashed border-[#3F6377]" />Expected pace (bills + budgets)</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dotted border-[#8B4513]/60" />Projection</span>
      </div>
    </div>
  );
}

export function Sparkline({ values, className = "", color = "#8B4513" }: { values: number[]; className?: string; color?: string }) {
  if (values.length < 2) return null;
  const W = 120;
  const H = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / (max - min || 1)) * (H - 6)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      <motion.path d={`${d} L${W},${H} L0,${H} Z`} fill={color} opacity={0.1} initial={{ opacity: 0 }} animate={{ opacity: 0.1 }} transition={{ delay: 0.5 }} />
      <motion.path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }} />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={color} />
    </svg>
  );
}
