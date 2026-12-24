export type Tier = 'high' | 'medium' | 'low' | 'software';

export interface Quality {
  tier: Tier;
  /** Upper bound for device pixel ratio; the frame governor may go lower. */
  dpr: number;
  /** Shadow map size; 0 turns shadows off. */
  shadow: number;
  /** Redraw the shadow map every n-th frame while nothing is being scrolled. */
  shadowEvery: number;
  /** Pizza mesh resolution: segments around, segments across the top. */
  ring: number;
  rows: number;
  flour: number;
  embers: number;
  steam: number;
  /** Depth of field + bloom + heat shimmer in one pass. Strong GPUs only. */
  effects: boolean;
  taps: number;
  /** Second specular layer on wet surfaces. */
  gloss: boolean;
  antialias: boolean;
}

const TIERS: Record<Tier, Quality> = {
  high: { tier: 'high', dpr: 1.5, shadow: 1024, shadowEvery: 2, ring: 144, rows: 20, flour: 120, embers: 90, steam: 12, effects: true, taps: 14, gloss: true, antialias: false },
  medium: { tier: 'medium', dpr: 1.25, shadow: 1024, shadowEvery: 3, ring: 112, rows: 16, flour: 60, embers: 50, steam: 8, effects: false, taps: 0, gloss: false, antialias: true },
  low: { tier: 'low', dpr: 1.25, shadow: 512, shadowEvery: 4, ring: 84, rows: 12, flour: 30, embers: 28, steam: 6, effects: false, taps: 0, gloss: false, antialias: true },
  software: { tier: 'software', dpr: 0.6, shadow: 0, shadowEvery: 0, ring: 64, rows: 10, flour: 0, embers: 16, steam: 4, effects: false, taps: 0, gloss: false, antialias: false },
};

let gpu: string | null = null;
let supported: boolean | null = null;

/** One throwaway context answers both questions: is there WebGL, and what is behind it? */
function probe() {
  if (supported !== null) return;
  supported = false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return;
    supported = true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* stays unsupported */
  }
}

/** `?quality=high|medium|low|software` overrides detection, useful for QA and demos. */
export function detectQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get('quality');
  if (forced && forced in TIERS) return TIERS[forced as Tier];
  probe();
  const name = gpu ?? '';
  // hardware acceleration is off or missing: every pixel is drawn by the CPU
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return TIERS.software;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const w = Math.min(window.innerWidth, window.screen.width);
  const cores = navigator.hardwareConcurrency || 4;
  if (w <= 820 || touch || cores <= 4) return TIERS.low;
  // full lens only where it is known to be cheap; everyone else gets the fast path
  if (/\brtx\b|radeon rx|radeon pro|apple m\d|arc\(?.{0,4} ?[ab]\d{3}/i.test(name)) return TIERS.high;
  return TIERS.medium;
}

export function hasWebGL(): boolean {
  if (new URLSearchParams(window.location.search).has('no3d')) return false;
  probe();
  return !!supported;
}
