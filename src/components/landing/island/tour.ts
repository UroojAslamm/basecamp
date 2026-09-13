import type { Object3D } from "three";

/**
 * Single source of truth for the island tour: what each stop says, where the camera
 * flies, and when (in timeline units) every beat happens. The DOM overlay (IslandTour)
 * and the WebGL scene (IslandCanvas) both read from here.
 */

export type StopId = "learn" | "plan" | "spend" | "ask";

/** Orbit camera: look at (tx,ty,tz) from azimuth `az` (0 = +z, the island's front), elevation `el`, distance `d`.
 *  `ox`/`oy` shift the rendered frame as a fraction of the viewport (+x right, +y down) so the
 *  subject can sit beside the copy without skewing perspective. */
export type CamKey = { tx: number; ty: number; tz: number; az: number; el: number; d: number; ox: number; oy: number };

export type Stop = {
  id: StopId;
  n: string;
  area: string;
  verb: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  /** Which side of the screen the card sits on (desktop). The zone is framed on the other side. */
  side: "left" | "right";
  cam: Omit<CamKey, "ox" | "oy">;
};

export const STOPS: readonly Stop[] = [
  {
    id: "learn",
    n: "01",
    area: "Library",
    verb: "Learn",
    title: "Turn every lecture into momentum.",
    body: "Record or upload a lecture. BaseCamp transcribes it, writes structured notes, and drafts practice questions, filed under the right course.",
    href: "/study",
    cta: "Open Study",
    side: "right",
    cam: { tx: -2.95, ty: 0.85, tz: 0.35, az: -0.62, el: 0.3, d: 7.4 },
  },
  {
    id: "plan",
    n: "02",
    area: "Clock tower",
    verb: "Plan",
    title: "Make time work around your life.",
    body: "Deadlines your professor mentions land on your calendar by themselves. Exams get split into study sessions you can actually keep.",
    href: "/calendar",
    cta: "Open Calendar",
    side: "left",
    cam: { tx: 0.35, ty: 1.95, tz: -2.55, az: 0.22, el: 0.16, d: 8.6 },
  },
  {
    id: "spend",
    n: "03",
    area: "Vault",
    verb: "Spend",
    title: "Understand where your money goes.",
    body: "Log a receipt in plain words. BaseCamp categorises it, charts the month, and warns you before the budget runs out.",
    href: "/finance",
    cta: "Open Finance",
    side: "right",
    cam: { tx: 2.95, ty: 0.75, tz: 0.55, az: 0.95, el: 0.3, d: 7.2 },
  },
  {
    id: "ask",
    n: "04",
    area: "Campfire",
    verb: "Ask",
    title: "One question. The right agent.",
    body: "Ask anything at the campfire. A router agent reads your intent and sends the work to the library, the tower, or the vault, then answers in the same thread.",
    href: "/agent",
    cta: "Open Agent",
    side: "left",
    cam: { tx: 0.1, ty: 0.95, tz: 1.3, az: 0.12, el: 0.5, d: 10.2 },
  },
];

const INTRO: Omit<CamKey, "ox" | "oy"> = { tx: 0.2, ty: -0.9, tz: 0, az: 0.3, el: 0.46, d: 27 };
const OUTRO: Omit<CamKey, "ox" | "oy"> = { tx: 0, ty: -1.2, tz: 0, az: 0.78, el: 0.55, d: 33 };

/** Reduced-motion still: whole island, centred. */
export const STILL_KEY: CamKey = { ...INTRO, tx: 0, d: 25, ox: 0, oy: 0 };

/** In-app badge (Agent, Login): whole island, centred, turning slowly on its own. */
export const SPIN_KEY: CamKey = { tx: 0, ty: -0.6, tz: 0, az: 0.3, el: 0.42, d: 21, ox: 0, oy: 0 };

/** Camera keys per layout. Desktop frames subjects beside the cards; mobile stacks them above a bottom sheet. */
export function cameraKeys(desktop: boolean) {
  if (desktop) {
    return {
      intro: { ...INTRO, ox: 0.2, oy: 0.02 },
      stops: STOPS.map((s) => ({ ...s.cam, ox: s.side === "right" ? -0.19 : 0.19, oy: 0 })),
      outro: { ...OUTRO, ox: 0, oy: 0.2 },
    };
  }
  return {
    intro: { ...INTRO, ox: 0, oy: 0.2 },
    stops: STOPS.map((s) => ({ ...s.cam, ox: 0, oy: -0.19 })),
    outro: { ...OUTRO, ox: 0, oy: 0.24 },
  };
}

// ── Schedule (timeline units; scroll length is proportional) ─────────────────────────────
export const SEG = {
  intro: 0.5, // hero holds before the first flight
  fly: 1.5,
  enter: 0.6, // line draws, card arrives
  hold: 1.2,
  exit: 0.5,
  outroFly: 1.9,
  ctaIn: 0.6,
  ctaHold: 0.9,
} as const;

const STOP_LEN = SEG.fly + SEG.enter + SEG.hold + SEG.exit;

export const TIMES = STOPS.map((_, i) => {
  const fly = SEG.intro + i * STOP_LEN;
  const arrive = fly + SEG.fly;
  const leave = arrive + SEG.enter + SEG.hold;
  return { fly, arrive, leave, end: leave + SEG.exit, mid: arrive + SEG.enter + SEG.hold * 0.4 };
});

export const OUTRO_AT = SEG.intro + STOPS.length * STOP_LEN;
export const CTA_AT = OUTRO_AT + SEG.outroFly - 0.5;
export const TOTAL = OUTRO_AT + SEG.outroFly + SEG.ctaIn + SEG.ctaHold;

/** svh of scrolling per timeline unit. */
export const SVH_PER_UNIT = 46;
export const SCROLL_SVH = Math.round(TOTAL * SVH_PER_UNIT);

/** Where (as svh from the section top) each chapter's card is fully in view — nav/rail jump targets. */
export const MARKERS: { id: string; svh: number }[] = [
  ...STOPS.map((s, i) => ({ id: s.id, svh: (TIMES[i].mid / TOTAL) * SCROLL_SVH })),
  { id: "get-started", svh: SCROLL_SVH },
];

/** Which chapter a timeline time belongs to: -1 intro, 0..3 stops, 4 outro. */
export function chapterAt(time: number) {
  if (time < TIMES[0].arrive - 0.3) return -1;
  for (let i = 0; i < STOPS.length; i++) if (time < TIMES[i].end + SEG.fly * 0.5) return i;
  return STOPS.length;
}

// ── Shared mutable state between GSAP (writer) and the render loop (reader) ─────────────
export type Projected = { x: number; y: number; visible: boolean };

export const tourState = {
  cam: { ...INTRO, ox: 0.2, oy: 0.02 } as CamKey,
  /** 0..1 highlight ring per zone */
  focus: { f0: 0, f1: 0, f2: 0, f3: 0 } as Record<string, number>,
  /** 0..1 — agent routing threads (campfire → crystal → zones) */
  routing: 0,
  /** Scene anchors the leader lines start from, registered by the model. */
  anchors: [null, null, null, null] as (Object3D | null)[],
  /** Called every rendered frame with each anchor's screen position (CSS px, canvas space). */
  onProject: null as null | ((pts: Projected[]) => void),
};
