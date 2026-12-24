import * as THREE from 'three';
import { buildTrail, centre, groundHeight, noise } from '../layout';
import { places } from '../places';

/** The lie of the land on the Origin island. Everything planted or built asks here. */
export const ORIGIN = 0;
const place = places[ORIGIN];
export const R = place.radius;
export const DEPTH = R * 1.5;

type P2 = readonly [number, number];
export const CABIN = { x: 0.2, z: -3.2, hx: 2.75, hz: 2.05 };
export const GARDEN = { x: 5, z: -3.5, hx: 1.5, hz: 1.35 };
export const POOL = { x: -4.5, z: 4.3, r: 1.2 };
const smooth = THREE.MathUtils.smoothstep;

/** The stretch of the main trail that crosses this island, in local coordinates */
export const trailHere = buildTrail()
  .filter((p) => !p.bridge && p.stop < 1.3)
  .map((p) => {
    const l = p.pos.clone().sub(centre(place)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -place.face);
    return { x: l.x, z: l.z, stop: p.stop };
  });

const trailLine: P2[] = trailHere.filter((_, i) => i % 2 === 0 || i === trailHere.length - 1).map((p) => [p.x, p.z]);
const PATHS: P2[][] = [
  trailLine,
  [[-1, -0.2], [-0.95, 1.4], [-0.4, 3.2], [0, 4.75]],
  [[-0.9, 2], [-2.6, 2.1], [-4.6, 1.9]],
  [[0.1, 4], [2.4, 2.5], [4.4, 1.5]],
  [[4.6, 1], [4.4, -0.6], [4.7, -1.9]],
];
export const rimAngle = Math.atan2(6.9, -6.7);

export function outline(a: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return R * (1.02 + noise(c * 1.5, 1, s * 1.5) * 0.09 + noise(c * 4.5, 5, s * 4.5) * 0.045 + noise(c * 13, 8, s * 13) * 0.014);
}
const rimR = outline(rimAngle);
export const RIM: P2 = [Math.cos(rimAngle) * rimR, Math.sin(rimAngle) * rimR];
export const STREAM: P2[] = [[POOL.x, POOL.z], [-5.35, 4.95], [-5.75, 6], RIM];

/** Distance to a line, prepared once: the ground asks for it tens of thousands of times. */
function lineDistance(line: readonly P2[]) {
  const seg = new Float64Array((line.length - 1) * 5);
  for (let i = 0; i < line.length - 1; i += 1) {
    const dx = line[i + 1][0] - line[i][0];
    const dz = line[i + 1][1] - line[i][1];
    seg.set([line[i][0], line[i][1], dx, dz, 1 / (dx * dx + dz * dz || 1)], i * 5);
  }
  return (x: number, z: number) => {
    let best = Infinity;
    for (let i = 0; i < seg.length; i += 5) {
      const px = x - seg[i];
      const pz = z - seg[i + 1];
      let t = (px * seg[i + 2] + pz * seg[i + 3]) * seg[i + 4];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - seg[i + 2] * t;
      const ez = pz - seg[i + 3] * t;
      const d = ex * ex + ez * ez;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  };
}
const pathLines = PATHS.map(lineDistance);
const streamLine = lineDistance(STREAM);
const toRect = (x: number, z: number, r: { x: number; z: number; hx: number; hz: number }) =>
  Math.hypot(Math.max(Math.abs(x - r.x) - r.hx, 0), Math.max(Math.abs(z - r.z) - r.hz, 0));

export const toPath = (x: number, z: number) => {
  let best = Infinity;
  for (let i = 0; i < pathLines.length; i += 1) best = Math.min(best, pathLines[i](x, z));
  return best;
};
export const toCabin = (x: number, z: number) => toRect(x, z, CABIN);
export const toGarden = (x: number, z: number) => toRect(x, z, GARDEN);
export const toWater = (x: number, z: number) =>
  Math.min(Math.hypot(x - POOL.x, z - POOL.z) - POOL.r + 0.35, streamLine(x, z));
export const toLandmark = (x: number, z: number) =>
  Math.min(...place.landmarks.map((l) => Math.hypot(x - l.at[0], z - l.at[2])));

const waterBase = groundHeight(ORIGIN, POOL.x, POOL.z) - 0.1;

export function height(x: number, z: number) {
  const base = groundHeight(ORIGIN, x, z);
  const path = toPath(x, z);
  const clear = Math.min(toCabin(x, z), toLandmark(x, z) - 1.4, path - 0.7, toGarden(x, z));
  const free = smooth(clear, 0.1, 2);
  let h = base;
  h += free * (noise(x * 0.42 + 7, 1, z * 0.42) * 0.3 + noise(x * 1.1, 4, z * 1.1 + 3) * 0.12 + 0.08);
  h += free * 1.15 * Math.exp(-((x + 6.4) ** 2 + (z + 4.8) ** 2) / 7);
  h += free * 0.7 * Math.exp(-((x - 2.6) ** 2 + (z + 7.6) ** 2) / 4.5);
  h += noise(x * 2.3, 9, z * 2.3) * 0.035;
  // paths are worn slightly into the ground
  h -= 0.07 * (1 - smooth(path, 0.25, 0.8));
  const k = Math.hypot(x, z) / outline(Math.atan2(z, x));
  h -= Math.pow(Math.min(1, k), 9) * 0.5;
  const w = toWater(x, z);
  const bed = waterBase - 0.34;
  return THREE.MathUtils.lerp(bed, h, smooth(w, 0.12, 0.95));
}
/** Surface height of the stream, from the pool (0) to the rim (1) */
export const waterLevel = (t: number) => waterBase - t * 0.05;

/** 1 on bare path, 0 on grass */
export function dirt(x: number, z: number) {
  const wobble = noise(x * 1.3, 2, z * 1.3) * 0.22;
  const path = 1 - smooth(toPath(x, z) + wobble, 0.42, 1.05);
  const yard = (1 - smooth(toCabin(x, z) + wobble, 0.1, 0.9)) * 0.75;
  const spots = (1 - smooth(toLandmark(x, z) + wobble, 1, 1.9)) * 0.8;
  const bank = (1 - smooth(toWater(x, z), 0.2, 0.75)) * 0.85;
  return Math.max(path, yard, spots, bank);
}

// The rim is asked for once per ring of the cliff, so remember it.
const rims = new Map<number, readonly [number, number]>();

/** A point on the cliff. `t` runs from the grassy lip (0) to the tip (1). */
export function cliff(a: number, t: number, out = new THREE.Vector3()) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  let known = rims.get(a);
  if (!known) {
    const e = outline(a);
    known = [e, height(c * e * 0.995, s * e * 0.995)];
    rims.set(a, known);
  }
  const [edge, rim] = known;
  const lump = noise(c * 1.9, t * 2.2 + 11, s * 1.9);
  const y0 = -DEPTH * Math.pow(t, 0.94) * (0.88 + 0.16 * noise(c * 1.6 + 4, 2, s * 1.6));
  // Hard and soft layers weather at different rates and leave ledges.
  const layer = y0 * 0.52 + noise(c * 1.3, 3, s * 1.3) * 1.1;
  const f = layer - Math.floor(layer);
  const hard = noise(Math.floor(layer) * 3.7, 1.5, 2.5);
  const ledge = (smooth(f, 0, 0.22) - smooth(f, 0.62, 1)) * (0.5 + hard * 0.3);
  const taper = Math.pow(1 - t, 0.66) * (1 - 0.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI));
  const crag = 1 - Math.abs(noise(c * 3.4, y0 * 0.24 + 7, s * 3.4)) * 1.7;
  const chip = noise(c * 11, y0 * 0.95, s * 11);
  // buttresses that run down the face and break up the outline
  const spur = Math.pow(1 - Math.abs(noise(c * 2.6 + 9, y0 * 0.06, s * 2.6)), 3) * 1.6 - 0.6;
  const shrink = 1 - t * 0.5;
  const under = smooth(t, 0, 0.05) * 0.55;
  let r = edge * taper - under + (ledge * 1.3 + crag * 1.05 + lump * 0.95 + spur * 0.6 + chip * 0.3) * shrink * smooth(t, 0, 0.09);
  r = Math.max(r, 0.02) * (1 - smooth(t, 0.93, 1));
  return out.set(c * r, rim + y0 - 0.12, s * r);
}
