/**
 * The story clock.
 *
 * Every page section owns one whole "beat". While a section is pinned the beat
 * runs n → n+0.5; while it scrolls away it runs n+0.5 → n+1. The 3D scene is a
 * pure function of the beat, so copy and scene can never drift apart, whatever
 * the viewport height, and scrolling backwards simply replays it in reverse.
 */
export const SECTIONS = [
  'hero',
  'craft',
  'dough',
  'sauce',
  'cheese',
  'toppings',
  'oil',
  'oven',
  'final',
  'menu',
  'story',
  'visit',
  'order',
] as const;

export type SectionId = (typeof SECTIONS)[number];

export const BEAT = Object.fromEntries(SECTIONS.map((id, i) => [id, i])) as Record<SectionId, number>;

/** Shared mutable state: written by ScrollTrigger and pointer listeners, read in the render loop. */
export const scrollState = {
  beat: 0,
  smooth: 0,
  mouse: { x: 0, y: 0 },
  reduced: false,
  compact: false,
  /** Set once the 3D world has drawn its first frame. */
  ready: false,
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Linear sub-range of the beat, 0..1 */
export const span = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
/** Smoothstepped sub-range of the beat, 0..1 */
export const phase = (p: number, from: number, to: number) => {
  const t = span(p, from, to);
  return t * t * (3 - 2 * t);
};

interface Span {
  top: number;
  pinned: number;
}
let spans: Span[] = [];
let viewport = 1;

export function measureSections() {
  viewport = window.innerHeight;
  spans = SECTIONS.map((id) => {
    const el = document.getElementById(id);
    if (!el) return { top: 0, pinned: 1 };
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { top, pinned: Math.max(1, el.offsetHeight - viewport) };
  });
}

export function beatAt(y: number): number {
  let i = spans.length - 1;
  while (i > 0 && y < spans[i].top) i--;
  const s = spans[i];
  if (!s) return 0;
  const into = y - s.top;
  if (into <= s.pinned) return i + 0.5 * clamp01(into / s.pinned);
  if (i === spans.length - 1) return i + 0.5;
  return i + 0.5 + 0.5 * clamp01((into - s.pinned) / viewport);
}
