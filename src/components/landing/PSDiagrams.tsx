/**
 * Static SVG diagrams for /problem-solution. Markup is the finished frame; ProblemSolution.tsx
 * animates *from* the undrawn state, so reduced-motion users see everything immediately.
 * Every drawn stroke uses pathLength=1 + dasharray 1 so GSAP can tween strokeDashoffset 1 → 0.
 */

const DRAW = { pathLength: 1, strokeDasharray: "1", strokeDashoffset: "0" } as const;

/* ───────────────────────── 01 · The student as the integration layer ───────────────────────── */

// One app per specialist BaseCamp replaces: notes → Study, budget → Finance, calendar → Calendar.
const APPS = [
  { label: "Notes app", icon: "description", x: 110, y: 70 },
  { label: "budget.xlsx", icon: "table_chart", x: 450, y: 70 },
  { label: "Calendar", icon: "calendar_today", x: 280, y: 380 },
];
const BROKEN: [number, number][] = [
  [0, 1],
  [1, 2],
  [0, 2],
];
const CHORES = ["re-read", "reconcile", "re-type"];
const YOU = { x: 280, y: 200 };

/** Where the line from box `a` toward box `b` leaves the 150×44 frame of `a` (any angle). */
function edge(a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const s = Math.min(dx ? 75 / Math.abs(dx) : Infinity, dy ? 22 / Math.abs(dy) : Infinity) * 1.08;
  return [lerp(a.x, a.x + dx, s), lerp(a.y, a.y + dy, s)] as const;
}

const lerp = (a: number, b: number, t: number) => Math.round((a + (b - a) * t) * 100) / 100;

export function ScatterDiagram() {
  return (
    <svg viewBox="0 0 560 440" className="h-auto w-full overflow-visible" role="img" aria-label="Three apps with no connection between them. The student sits in the middle, manually re-reading, reconciling and re-typing between each one.">
      {/* App ↔ app: the links that should exist, broken in the middle */}
      {BROKEN.map(([a, b], i) => {
        const A = APPS[a];
        const B = APPS[b];
        const [x1, y1] = edge(A, B);
        const [x2, y2] = edge(B, A);
        const mx = lerp(x1, x2, 0.5);
        const my = lerp(y1, y2, 0.5);
        // A 14px gap either side of the midpoint, along the link
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const gx = ((x2 - x1) / len) * 14;
        const gy = ((y2 - y1) / len) * 14;
        const [g1x, g1y, g2x, g2y] = [lerp(mx, mx - gx, 1), lerp(my, my - gy, 1), lerp(mx, mx + gx, 1), lerp(my, my + gy, 1)];
        return (
          <g key={i}>
            <path d={`M ${x1} ${y1} L ${g1x} ${g1y}`} className="ps-sd-broken fill-none stroke-outline" strokeWidth="1.25" {...DRAW} />
            <path d={`M ${x2} ${y2} L ${g2x} ${g2y}`} className="ps-sd-broken fill-none stroke-outline" strokeWidth="1.25" {...DRAW} />
            <g className="ps-sd-x" transform={`translate(${mx} ${my})`}>
              <circle r="9" className="fill-surface-container-low stroke-tertiary-container" strokeWidth="1" />
              <path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" className="stroke-tertiary-container" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          </g>
        );
      })}

      {/* App ↔ you: the connections the student carries by hand */}
      {APPS.map((a, i) => {
        const x1 = lerp(a.x, YOU.x, 0.2);
        const y1 = lerp(a.y, YOU.y, 0.2);
        const x2 = lerp(a.x, YOU.x, 0.76);
        const y2 = lerp(a.y, YOU.y, 0.76);
        const lx = lerp(a.x, YOU.x, 0.5);
        const ly = lerp(a.y, YOU.y, 0.5);
        return (
          <g key={a.label}>
            <path d={`M ${x1} ${y1} L ${x2} ${y2}`} className="fill-none stroke-border" strokeWidth="1" strokeDasharray="2 4" />
            <path d={`M ${x1} ${y1} L ${x2} ${y2}`} className="ps-sd-link fill-none stroke-primary-container" strokeWidth="1.5" strokeLinecap="round" {...DRAW} />
            <circle className="ps-sd-pk fill-primary-container" r="3.5" cx={x1} cy={y1} opacity="0" />
            <g className="ps-sd-label">
              <rect x={lx - 34} y={ly - 10} width="68" height="20" rx="2" className="fill-background stroke-border" strokeWidth="1" />
              <text x={lx} y={ly + 4} textAnchor="middle" className="fill-foreground-muted font-label-md text-label-md">
                {CHORES[i]}
              </text>
            </g>
          </g>
        );
      })}

      {APPS.map((a) => (
        <g key={a.label} className="ps-sd-node">
          <rect x={a.x - 75} y={a.y - 22} width="150" height="44" rx="2" className="fill-surface-container-lowest stroke-border" strokeWidth="1" />
          <text x={a.x - 58} y={a.y + 6} className="material-symbols-outlined fill-foreground-muted" style={{ fontSize: 17 }}>
            {a.icon}
          </text>
          <text x={a.x - 34} y={a.y + 5} className="fill-secondary font-label-lg text-label-lg">
            {a.label}
          </text>
        </g>
      ))}

      <g className="ps-sd-you">
        <circle className="ps-sd-pulse fill-none stroke-secondary" cx={YOU.x} cy={YOU.y} r="40" strokeOpacity="0.35" strokeWidth="1" />
        <circle cx={YOU.x} cy={YOU.y} r="32" className="fill-secondary" />
        <text x={YOU.x} y={YOU.y + 5} textAnchor="middle" className="fill-on-secondary font-label-lg text-label-lg">
          You
        </text>
      </g>
    </svg>
  );
}

/* ───────────────────────── 02 · Research visuals ───────────────────────── */

export function RingViz({ pct, clock = false }: { pct: number; clock?: boolean }) {
  const offset = (100 - pct).toFixed(2);
  const deg = ((pct / 100) * 360).toFixed(2);
  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" aria-hidden>
      <circle cx="50" cy="50" r="44" className="fill-none stroke-inverse-on-surface/15" strokeWidth="3" />
      {clock &&
        Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          // Rounded: server and client float formatting differ in the last digit → hydration mismatch.
          const p = (r: number, f: (x: number) => number) => (50 + f(a) * r).toFixed(2);
          return <line key={i} x1={p(34, Math.sin)} y1={p(-34, Math.cos)} x2={p(38, Math.sin)} y2={p(-38, Math.cos)} className="stroke-inverse-on-surface/40" strokeWidth="1" />;
        })}
      <circle
        cx="50"
        cy="50"
        r="44"
        transform="rotate(-90 50 50)"
        className="ps-ring fill-none stroke-inverse-primary"
        strokeWidth="3"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={offset}
        data-offset={offset}
      />
      {clock && (
        <>
          <line className="ps-hand stroke-inverse-primary" x1="50" y1="50" x2="50" y2="20" strokeWidth="2" strokeLinecap="round" transform={`rotate(${deg} 50 50)`} data-deg={deg} />
          <circle cx="50" cy="50" r="3" className="fill-inverse-primary" />
        </>
      )}
    </svg>
  );
}

export function TickViz() {
  // 40 ticks ≈ 30 toggles each
  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => {
        const col = i % 8;
        const row = Math.floor(i / 8);
        const x = 12 + col * 10.5;
        const y = 16 + row * 17;
        return <line key={i} className="ps-tick stroke-inverse-primary" x1={x} y1={y} x2={x} y2={y + 11} strokeWidth="2.5" strokeLinecap="round" />;
      })}
    </svg>
  );
}

// Illustrative focus model: each app switch drops focus, which takes ~23 min to recover (Mark, UC Irvine).
const CW = 1000;
const CH = 280;
const PADL = 48;
const PADR = 16;
const PADT = 44;
const PADB = 36;
const TMAX = 120;
const SWITCHES = [
  { t: 20, label: "budget.xlsx" },
  { t: 55, label: "calendar" },
  { t: 90, label: "notes app" },
];
const cx = (t: number) => PADL + (t / TMAX) * (CW - PADL - PADR);
const cy = (f: number) => PADT + (1 - f / 100) * (CH - PADT - PADB);

function scatteredFocus(t: number) {
  let f = 92;
  for (const s of SWITCHES) if (t >= s.t) f -= 52 * Math.max(0, 1 - (t - s.t) / 23);
  return f;
}
const oneFocus = (t: number) => 88 + 2.5 * Math.sin(t / 9);

function chartPaths() {
  const ts: number[] = [];
  for (let t = 0; t <= TMAX; t += 1) ts.push(t);
  for (const s of SWITCHES) ts.push(s.t - 0.001);
  ts.sort((a, b) => a - b);
  const pt = (t: number, f: number) => `${cx(t).toFixed(1)} ${cy(f).toFixed(1)}`;
  const scattered = ts.map((t, i) => `${i ? "L" : "M"} ${pt(t, scatteredFocus(t))}`).join(" ");
  const one = ts.map((t, i) => `${i ? "L" : "M"} ${pt(t, oneFocus(t))}`).join(" ");
  const back = [...ts].reverse().map((t) => `L ${pt(t, scatteredFocus(t))}`).join(" ");
  const gap = `${one} ${back} Z`;
  return { scattered, one, gap };
}
const CHART = chartPaths();

export function FocusChart() {
  return (
    <svg viewBox={`0 0 ${CW} ${CH}`} className="h-auto w-full min-w-[560px] overflow-visible" role="img" aria-label="Illustrative chart of focus over a two-hour study session. With three separate apps, focus drops sharply at each of three app switches and needs about 23 minutes to recover. With one agent, focus stays steady. The area between the lines is lost focus.">
      {[0, 50, 100].map((f) => (
        <g key={f}>
          <line x1={PADL} x2={CW - PADR} y1={cy(f)} y2={cy(f)} className="stroke-inverse-on-surface/10" strokeWidth="1" />
          <text x={PADL - 10} y={cy(f) + 4} textAnchor="end" className="fill-inverse-on-surface/45 font-label-md text-label-md">
            {f}
          </text>
        </g>
      ))}
      {[0, 30, 60, 90, 120].map((t) => (
        <text key={t} x={cx(t)} y={CH - 10} textAnchor={t === 0 ? "start" : t === 120 ? "end" : "middle"} className="fill-inverse-on-surface/45 font-label-md text-label-md">
          {t === 120 ? "120 min" : t}
        </text>
      ))}

      <path d={CHART.gap} className="ps-chart-gap fill-inverse-primary/15" />

      {SWITCHES.map((s) => (
        <g key={s.t} className="ps-chart-switch">
          <line x1={cx(s.t)} x2={cx(s.t)} y1={PADT - 14} y2={CH - PADB} className="stroke-inverse-on-surface/30" strokeWidth="1" strokeDasharray="3 4" />
          <text x={cx(s.t) + 6} y={PADT - 18} className="fill-inverse-on-surface/70 font-label-md text-label-md">
            → {s.label}
          </text>
        </g>
      ))}

      <path d={CHART.scattered} className="ps-chart-line fill-none stroke-inverse-on-surface/60" strokeWidth="1.5" strokeLinejoin="round" {...DRAW} />
      <path d={CHART.one} className="ps-chart-line fill-none stroke-inverse-primary" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" {...DRAW} />
    </svg>
  );
}

/* ───────────────────────── 03 · The solution: everything routes through one agent ───────────────────────── */

type Box = { x: number; y: number; w: number; h: number; label: string; sub?: string; icon: string; tone?: string };

const INPUTS = [
  { label: "Lecture audio", sub: "42 min · CS301", icon: "mic" },
  { label: "“Midterm is Oct 14”", short: "“Midterm Oct 14”", sub: "said once, week 3", icon: "record_voice_over" },
  { label: "“Spent $12 on lunch”", short: "“$12 on lunch”", sub: "typed in chat", icon: "payments" },
  { label: "“When’s my test?”", sub: "asked at 1 a.m.", icon: "help" },
];
const OUTPUTS = [
  { label: "Study", sub: "Notes + practice Qs", icon: "menu_book", tone: "fill-primary-container" },
  { label: "Calendar", sub: "CS301 Midterm · Oct 14", icon: "calendar_today", tone: "fill-tertiary-container" },
  { label: "Finance", sub: "Food · $12.00", icon: "pie_chart", tone: "fill-secondary" },
];

function flowGeom(vertical: boolean) {
  if (!vertical) {
    const core = { x: 600, y: 240, r: 58 };
    const ins: Box[] = INPUTS.map((b, i) => ({ ...b, x: 20, y: 70 + i * 113 - 26, w: 250, h: 52 }));
    const outs: Box[] = OUTPUTS.map((b, i) => ({ ...b, x: 930, y: 110 + i * 130 - 32, w: 250, h: 64 }));
    const inPaths = ins.map((b) => {
      const y = b.y + b.h / 2;
      return `M ${b.x + b.w} ${y} C 430 ${y}, 440 ${core.y}, ${core.x - core.r} ${core.y}`;
    });
    const outPaths = outs.map((b) => {
      const y = b.y + b.h / 2;
      return `M ${core.x + core.r} ${core.y} C 760 ${core.y}, 790 ${y}, ${b.x} ${y}`;
    });
    return { vb: "0 0 1200 480", core, ins, outs, inPaths, outPaths };
  }
  const core = { x: 180, y: 290, r: 50 };
  const ins: Box[] = INPUTS.map((b, i) => ({ ...b, label: b.short ?? b.label, sub: undefined, x: i % 2 ? 186 : 14, y: 14 + Math.floor(i / 2) * 66, w: 160, h: 52 }));
  const outs: Box[] = OUTPUTS.map((b, i) => ({ ...b, x: 40, y: 430 + i * 84, w: 306, h: 64 }));
  const inPaths = ins.map((b) => {
    const x = b.x + b.w / 2;
    return `M ${x} ${b.y + b.h} C ${x} 200, ${core.x} 190, ${core.x} ${core.y - core.r}`;
  });
  const outPaths = outs.map((b) => {
    const y = b.y + b.h / 2;
    return `M ${core.x} ${core.y + core.r} C ${core.x} 390, 16 380, 16 420 L 16 ${y - 12} Q 16 ${y} 28 ${y} L ${b.x} ${y}`;
  });
  return { vb: "0 0 360 690", core, ins, outs, inPaths, outPaths };
}

function FlowBox({ b, kind }: { b: Box; kind: "in" | "out" }) {
  const iconBox = kind === "out";
  const tx = b.x + (iconBox ? 56 : 40);
  return (
    <g className={kind === "in" ? "ps-in" : "ps-out"}>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" className={`${kind === "out" ? "fill-surface-container-lowest stroke-outline" : "fill-surface-container-low stroke-border"}`} strokeWidth="1" />
      {iconBox ? (
        <>
          <rect x={b.x + 12} y={b.y + b.h / 2 - 16} width="32" height="32" rx="2" className={b.tone} />
          <text x={b.x + 28} y={b.y + b.h / 2 + 7} textAnchor="middle" className="material-symbols-outlined fill-surface-container-high" style={{ fontSize: 18 }}>
            {b.icon}
          </text>
        </>
      ) : (
        <text x={b.x + 14} y={b.y + b.h / 2 + 6} className="material-symbols-outlined fill-primary-container" style={{ fontSize: 17 }}>
          {b.icon}
        </text>
      )}
      <text x={tx} y={b.sub ? b.y + b.h / 2 - 3 : b.y + b.h / 2 + 5} className="fill-secondary font-label-lg text-label-lg">
        {b.label}
      </text>
      {b.sub && (
        <text x={tx} y={b.y + b.h / 2 + 15} className="fill-foreground-muted font-label-md text-label-md">
          {b.sub}
        </text>
      )}
    </g>
  );
}

export function FlowDiagram({ vertical }: { vertical: boolean }) {
  const g = flowGeom(vertical);
  const all = [...g.inPaths.map((d) => ({ d, cls: "ps-in-path" })), ...g.outPaths.map((d) => ({ d, cls: "ps-out-path" }))];
  return (
    <svg
      viewBox={g.vb}
      className={`${vertical ? "ps-flow-v mx-auto max-w-[420px] lg:hidden" : "ps-flow-h hidden lg:block"} h-auto w-full overflow-visible`}
      role="img"
      aria-label="Lecture audio, a spoken exam date, a spending note and a question all flow into one BaseCamp agent, which routes each to Study, Calendar or Finance."
    >
      {all.map((p, i) => (
        <g key={i}>
          <path d={p.d} className="fill-none stroke-border" strokeWidth="1" strokeDasharray="2 5" />
          <path d={p.d} className={`${p.cls} fill-none stroke-primary-container`} strokeWidth="1.5" strokeLinecap="round" {...DRAW} />
          <circle className="ps-pk fill-primary-container" r="3.5" cx="0" cy="0" opacity="0" />
        </g>
      ))}

      {g.ins.map((b) => (
        <FlowBox key={b.label} b={b} kind="in" />
      ))}
      {g.outs.map((b) => (
        <FlowBox key={b.label} b={b} kind="out" />
      ))}

      <g className="ps-core">
        <circle cx={g.core.x} cy={g.core.y} r={g.core.r + 14} className="ps-core-halo fill-none stroke-primary-container" strokeOpacity="0.3" strokeWidth="1" />
        <circle cx={g.core.x} cy={g.core.y} r={g.core.r} className="fill-primary-container" />
        <text x={g.core.x} y={g.core.y - 2} textAnchor="middle" className="material-symbols-outlined fill-surface-container-high" style={{ fontSize: 22 }}>
          hub
        </text>
        <text x={g.core.x} y={g.core.y + 20} textAnchor="middle" className="fill-surface-container-high font-label-md text-label-md">
          {vertical ? "Agent" : "BaseCamp Agent"}
        </text>
      </g>
    </svg>
  );
}

/* ───────────────────────── Hero fallback (touch / no WebGL / reduced motion) ───────────────────────── */

export function FragmentMark({ className = "" }: { className?: string }) {
  const c = 160;
  const pts = [
    [62, 84],
    [258, 84],
    [160, 276],
  ];
  const tones = ["fill-primary-container", "fill-secondary", "fill-tertiary-container"];
  return (
    <svg viewBox="0 0 320 320" className={className} role="img" aria-label="Three separate apps pulled into one BaseCamp agent">
      <circle cx={c} cy={c} r="112" className="fill-none stroke-border" strokeWidth="1" strokeDasharray="2 5" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <line x1={x} y1={y} x2={c} y2={c} className="stroke-border" strokeWidth="1" />
          <circle cx={x} cy={y} r="8" className={tones[i]} />
          <circle cx={x} cy={y} r="14" className="fill-none stroke-outline-variant" strokeWidth="1" />
        </g>
      ))}
      <circle cx={c} cy={c} r="34" className="fill-primary-container" />
      <circle cx={c} cy={c} r="42" className="fill-none stroke-primary-container" strokeOpacity="0.35" strokeWidth="1" />
      <text x={c} y={c + 4} textAnchor="middle" className="fill-surface-container-high font-label-md text-label-md">
        Agent
      </text>
    </svg>
  );
}
