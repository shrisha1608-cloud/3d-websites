import type { Kit } from './Kit';

const pick = <T,>(k: Kit, list: readonly T[]) => k.r.pick(list);

interface RoofPlan {
  w: number;
  d: number;
  /** Height of the walls and of the ridge above them */
  y: number;
  rise: number;
  eave?: number;
  over?: number;
  tints: readonly string[];
  row?: number;
  trim?: string;
}
/** A tiled gable roof, ridge along x, centred on the kit's origin. */
export function gableRoof(k: Kit, { w, d, y, rise, eave = 0.35, over = 0.35, tints, row = 0.3, trim = '#6b4a30' }: RoofPlan) {
  const pitch = Math.atan2(rise, d / 2);
  const len = (d / 2 + eave) / Math.cos(pitch);
  const x0 = -w / 2 - over;
  const x1 = w / 2 + over;
  const peak = y + rise;
  ([1, -1] as const).forEach((dir) => {
    k.box('plain', [0, peak - (Math.sin(pitch) * len) / 2 - 0.03, (dir * Math.cos(pitch) * len) / 2], [x1 - x0 - 0.06, 0.07, len], '#2a221c', [dir * pitch, 0, 0]);
    const rows = Math.ceil(len / row);
    for (let j = 0; j < rows; j += 1) {
      const s = len - j * row - row * 0.55;
      for (let x = x0 + (j % 2) * 0.13; x < x1 - 0.05; ) {
        const tw = Math.min(k.r.range(0.26, 0.38), x1 - x);
        k.box('tile', [x + tw / 2, peak - Math.sin(pitch) * s + Math.cos(pitch) * 0.075, dir * (Math.cos(pitch) * s + Math.sin(pitch) * 0.075)], [tw - 0.014, 0.05, row * 1.45], pick(k, tints), [dir * (pitch - 0.09 + k.r.range(-0.02, 0.02)), k.r.range(-0.03, 0.03), 0], k.r.range(0.78, 1.12));
        x += tw;
      }
    }
    [x0, x1].forEach((x) => k.box('wood', [x, peak - (Math.sin(pitch) * len) / 2 - 0.02, (dir * Math.cos(pitch) * len) / 2], [0.09, 0.22, len + 0.04], trim, [dir * pitch, 0, 0]));
  });
  for (let x = x0; x < x1; x += 0.36) k.box('tile', [x + 0.18, peak + 0.07, 0], [0.38, 0.1, 0.24], pick(k, tints), [0, k.r.range(-0.04, 0.04), 0], 0.9);
}

/** Overlapping boards on the four walls of a box. */
export function cladding(k: Kit, w: number, d: number, h: number, y: number, tints: readonly string[], row = 0.24) {
  const side = (len: number, place: (c: number, yy: number, n: number) => void) => {
    for (let yy = row / 2; yy < h; yy += row) {
      let x = -len / 2;
      while (x < len / 2 - 0.02) {
        const n = Math.min(k.r.range(1.2, 2.3), len / 2 - x);
        place(x + n / 2, y + yy, n);
        x += n;
      }
    }
  };
  [1, -1].forEach((s) => {
    side(w, (c, yy, n) => k.box('wood', [c, yy, (s * d) / 2], [n - 0.012, row * 0.95, 0.07], pick(k, tints), [-0.09 * s, 0, 0], k.r.range(0.85, 1.1)));
    side(d, (c, yy, n) => k.box('wood', [(s * w) / 2, yy, c], [0.07, row * 0.95, n - 0.012], pick(k, tints), [0, 0, 0.09 * s], k.r.range(0.85, 1.1)));
  });
}

interface Opening {
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  glow: readonly [number, number, number];
  frame?: string;
  bars?: number;
}
/** A lit window with frame and sill. Put it on the front face (z). */
export function litWindow(k: Kit, { x, y, w, h, z, glow, frame = '#e2d3b4', bars = 1 }: Opening) {
  const [r, g, b] = glow;
  k.fine.put('glow', 'box', [x, y + h / 2, z + 0.02], [w, h, 0.02], `rgb(255,255,255)`);
  const pile = k.fine.piles.get('glow/box')!;
  pile.parts.colours[pile.parts.colours.length - 1].setRGB(r, g, b);
  k.box('paint', [x, y - 0.04, z + 0.08], [w + 0.24, 0.08, 0.2], frame);
  k.box('paint', [x, y + h + 0.05, z + 0.05], [w + 0.22, 0.11, 0.12], frame);
  [-1, 1].forEach((s) => k.box('paint', [x + s * (w / 2 + 0.05), y + h / 2, z + 0.05], [0.1, h, 0.11], frame));
  for (let i = 1; i <= bars; i += 1) k.fine.box('paint', [x - w / 2 + (w * i) / (bars + 1), y + h / 2, z + 0.05], [0.045, h, 0.05], frame);
  k.fine.box('paint', [x, y + h * 0.6, z + 0.05], [w, 0.04, 0.05], frame);
}
