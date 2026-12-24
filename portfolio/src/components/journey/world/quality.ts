export type Quality = 'high' | 'balanced' | 'mobile';
export type QualityChoice = Quality | 'auto';

export interface QualitySettings {
  /** Highest device pixel ratio to render at */
  dpr: number;
  shadowMap: number;
  /** Contact-hardening shadows (PCSS) instead of a fixed blur */
  softShadows: boolean;
  /** Redraw shadows while foliage sways */
  liveShadows: boolean;
  ao: boolean;
  bloom: boolean;
  /** 1 is full density, for grass, flowers and leaves */
  density: number;
  /** Geometry detail for terrain */
  detail: number;
  clouds: number;
  particles: number;
}

export const QUALITY: Record<Quality, QualitySettings> = {
  high: {
    dpr: 1.5, shadowMap: 2048, softShadows: false, liveShadows: false, ao: true, bloom: true,
    density: 0.9, detail: 1, clouds: 32, particles: 1,
  },
  balanced: {
    dpr: 1, shadowMap: 1024, softShadows: false, liveShadows: false, ao: false, bloom: false,
    density: 0.38, detail: 0.55, clouds: 14, particles: 0.55,
  },
  mobile: {
    dpr: 1, shadowMap: 512, softShadows: false, liveShadows: false, ao: false, bloom: false,
    density: 0.24, detail: 0.45, clouds: 10, particles: 0.4,
  },
};

const KEY = 'shvk-journey-quality';

export function savedQuality(): QualityChoice {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'high' || v === 'balanced' || v === 'mobile') return v;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}
export function saveQuality(choice: QualityChoice) {
  try {
    if (choice === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // ignore storage errors
  }
}

/** First guess. Default to balanced so laptop GPUs load fast; High remains selectable. */
export function detectQuality(): Quality {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (small || touch) return 'mobile';
  return 'balanced';
}
export const stepDown = (q: Quality): Quality => (q === 'high' ? 'balanced' : 'mobile');
