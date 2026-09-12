/**
 * Static/CSS stand-in for the WebGL hero: Agent core with three orbiting specialists.
 * Used on mobile, under reduced motion (animation disabled in landing.css), and on /login.
 */
const NODES = [
  { label: "Study", angle: -90, cls: "fill-primary-container" },
  { label: "Finance", angle: 30, cls: "fill-secondary" },
  { label: "Calendar", angle: 150, cls: "fill-tertiary-container" },
];

export function OrbitMark({ className = "" }: { className?: string }) {
  const c = 160;
  const r = 112;
  return (
    <svg viewBox="0 0 320 320" className={className} role="img" aria-label="The BaseCamp agent routing to Study, Finance and Calendar">
      <circle cx={c} cy={c} r={r} className="fill-none stroke-border" strokeWidth="1" strokeDasharray="2 5" />
      <circle cx={c} cy={c} r={r - 44} className="fill-none stroke-outline-variant" strokeWidth="1" />

      <g className="lp-orbit">
        {NODES.map((n) => {
          const a = (n.angle * Math.PI) / 180;
          const x = c + Math.cos(a) * r;
          const y = c + Math.sin(a) * r;
          return (
            <g key={n.label}>
              <line x1={c} y1={c} x2={x} y2={y} className="stroke-border" strokeWidth="1" />
              <circle cx={x} cy={y} r="7" className={n.cls} />
              <circle cx={x} cy={y} r="13" className="fill-none stroke-outline-variant" strokeWidth="1" />
              <text x={x} y={y + 30} textAnchor="middle" className="lp-orbit-label fill-secondary font-label-md text-label-md">
                {n.label}
              </text>
            </g>
          );
        })}
      </g>

      <circle cx={c} cy={c} r="34" className="fill-primary-container" />
      <circle cx={c} cy={c} r="42" className="fill-none stroke-primary-container" strokeOpacity="0.35" strokeWidth="1" />
      <text x={c} y={c + 4} textAnchor="middle" className="fill-surface-container-high font-label-md text-label-md">
        Agent
      </text>
    </svg>
  );
}
