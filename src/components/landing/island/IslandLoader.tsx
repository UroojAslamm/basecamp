import "./island-loader.css";
import { kicker } from "../ui";

/**
 * Placeholder while the island's WebGL chunk loads and its shaders compile.
 * Fades out (stays mounted for the transition) once `done` flips.
 */
export function IslandLoader({ done, className = "" }: { done: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-out ${done ? "opacity-0" : "opacity-100"} ${className}`}
    >
      <div className="flex flex-col items-center gap-space-md">
        <svg viewBox="0 0 160 110" className="lp-island-loader h-auto w-[min(40vw,160px)]" fill="none">
          {/* island silhouette: top slab + tapering rock */}
          <ellipse cx="80" cy="38" rx="66" ry="20" className="fill-surface-container-high stroke-border" strokeWidth="1" />
          <path d="M16 42 C 30 70, 60 100, 82 104 C 100 96, 128 70, 144 42 C 120 58, 40 58, 16 42 Z" className="fill-border/60" />
          <rect x="74" y="8" width="9" height="24" rx="1" className="fill-primary-container/70" />
          <path d="M72 9 L78.5 1 L85 9 Z" className="fill-primary-container" />
          <rect x="40" y="30" width="16" height="10" rx="1" className="fill-secondary/40" />
          <rect x="104" y="30" width="16" height="10" rx="1" className="fill-outline/40" />
          <circle cx="80" cy="46" r="3" className="fill-[#e8846f]" />
        </svg>
        <span className={`text-foreground-muted ${kicker}`}>Raising the island…</span>
        <span className="relative h-px w-24 overflow-hidden bg-border">
          <span className="lp-loader-bar absolute inset-y-0 left-0 w-1/3 bg-primary-container" />
        </span>
      </div>
    </div>
  );
}
