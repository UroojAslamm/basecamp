// Button / card recipes from design.md → Components, expressed with the globals.css tokens.
// Class strings are written out literally so Tailwind's scanner picks them up.

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-[2px] font-label-lg text-label-lg whitespace-nowrap transition-[filter,transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary-container focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const btnLg = "h-11 px-6";
export const btnSm = "h-9 px-4";

export const btnPrimary = `${BTN_BASE} bg-primary-container text-surface-container-high shadow-sm hover:brightness-110 hover:-translate-y-px hover:shadow-[0_4px_16px_-2px_rgba(46,82,102,0.08),0_2px_4px_-1px_rgba(46,82,102,0.04)]`;

export const btnSecondary = `${BTN_BASE} border border-border text-secondary bg-transparent hover:bg-surface-container-low hover:border-outline hover:-translate-y-px`;

/** Outline button with an opaque ground — for use over the 3D island, where a transparent one gets lost. */
export const btnSecondarySolid = `${BTN_BASE} border border-border text-secondary bg-surface-container-lowest shadow-sm hover:bg-surface-container-low hover:border-outline hover:-translate-y-px`;

export const card = "rounded-[2px] border border-border bg-surface-container-lowest";

/** Hover lift for cards: lives on an inner element so it never fights GSAP's transforms on the outer one. */
export const cardHover =
  "transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-outline hover:shadow-[0_4px_16px_-2px_rgba(46,82,102,0.08),0_2px_4px_-1px_rgba(46,82,102,0.04)]";

export const kicker = "font-label-kicker text-label-kicker uppercase";
