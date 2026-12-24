import * as THREE from 'three';
import { noise, trailOn } from '../layout';
import { places } from '../places';

export type P2 = readonly [number, number];
export interface Zone {
  /** Rectangle (hx, hz), disc (r) or line (pts, w) */
  x?: number;
  z?: number;
  hx?: number;
  hz?: number;
  r?: number;
  turn?: number;
  pts?: readonly P2[];
  w?: number;
  /** Level ground that still has grass on it */
  lawn?: boolean;
  /** Worn to earth */
  earth?: boolean;
  /** Leaves a soft dark edge, like a building's footing */
  shade?: boolean;
}

export interface LandPlan {
  index: number;
  seed: number;
  zones: Zone[];
  /** Soft hills: x, z, height, width */
  hills?: [number, number, number, number][];
  /** How uneven the open ground is */
  roll?: number;
  /** Island outline: [amount, number of lobes] */
  lobes?: [number, number];
  depth?: number;
  /** Character of the cliff */
  ledge?: number;
  crag?: number;
  spur?: number;
  /** Basalt columns instead of weathered layers */
  columns?: boolean;
}

const smooth = THREE.MathUtils.smoothstep;

/** Nothing on an island asks about the ground further than this from a zone. */
const FAR = 2.5;

/**
 * Distance to one zone, prepared once and then asked tens of thousands of times
 * while an island is built. Points well outside a path skip its segments.
 */
function measure(o: Zone): (x: number, z: number) => number {
  if (o.pts) {
    const w = o.w ?? 1;
    const n = o.pts.length - 1;
    const seg = new Float64Array(n * 5);
    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    o.pts.forEach(([x, z]) => {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    });
    for (let i = 0; i < n; i += 1) {
      const dx = o.pts[i + 1][0] - o.pts[i][0];
      const dz = o.pts[i + 1][1] - o.pts[i][1];
      seg.set([o.pts[i][0], o.pts[i][1], dx, dz, 1 / (dx * dx + dz * dz || 1)], i * 5);
    }
    const reach = FAR + w;
    return (x, z) => {
      if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return FAR;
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
      return Math.sqrt(best) - w;
    };
  }
  const { x: cx = 0, z: cz = 0, hx = 1, hz = 1, r } = o;
  if (r) return (x, z) => Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz)) - r;
  const c = Math.cos(o.turn ?? 0);
  const s = Math.sin(o.turn ?? 0);
  return (x, z) => {
    const px = x - cx;
    const pz = z - cz;
    const ax = Math.max(Math.abs(px * c - pz * s) - hx, 0);
    const az = Math.max(Math.abs(px * s + pz * c) - hz, 0);
    return Math.sqrt(ax * ax + az * az);
  };
}

/** The shape of one island. Everything on it asks here how high the ground is. */
export function makeLand(plan: LandPlan) {
  const { index, seed, zones, hills = [], roll = 0.3, lobes = [0.05, 3], ledge = 1.3, crag = 1.05, spur = 0.6 } = plan;
  const R = places[index].radius;
  const depth = R * (plan.depth ?? 1.5);
  const s1 = seed * 13.7;
  const trail = trailOn(index);
  const path: Zone = { pts: trail.map((p) => [p.x, p.z] as const), w: 1.05 };
  const all = [...zones, path].map((zone) => ({ zone, to: measure(zone) }));
  type Measured = (typeof all)[number];
  const bare = all.filter((o) => !o.zone.lawn);
  const shaded = all.filter((o) => o.zone.shade);
  const nearest = (x: number, z: number, list: Measured[]) => {
    let best = Infinity;
    for (let i = 0; i < list.length; i += 1) best = Math.min(best, list[i].to(x, z));
    return best;
  };

  const outline = (a: number) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return R * (1.03 + Math.cos(a * lobes[1] + seed) * lobes[0] + noise(c * 1.5 + s1, 1, s * 1.5) * 0.05 + noise(c * 4.5 + s1, 5, s * 4.5) * 0.035 + noise(c * 13, 8 + seed, s * 13) * 0.012);
  };
  /** Distance to anything grass must not grow on, up to a few metres away */
  const toBare = (x: number, z: number) => nearest(x, z, bare);
  const height = (x: number, z: number) => {
    const free = smooth(nearest(x, z, all), 0.25, 2.4);
    let h = free * (noise(x * 0.42 + s1, 1, z * 0.42) * roll + noise(x * 1.1, 4 + seed, z * 1.1) * roll * 0.4 + roll * 0.25);
    hills.forEach(([hx, hz, amount, width]) => {
      h += free * amount * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (width * width));
    });
    h += noise(x * 2.3, 9, z * 2.3) * 0.03 * free;
    const k = Math.hypot(x, z) / outline(Math.atan2(z, x));
    return h - Math.pow(Math.min(1, k), 10) * 0.4;
  };
  const earth = (x: number, z: number) => {
    const wobble = noise(x * 1.3, 2 + seed, z * 1.3) * 0.25;
    let d = 0;
    for (let i = 0; i < bare.length; i += 1) {
      const worn = bare[i].zone.earth;
      d = Math.max(d, (1 - smooth(bare[i].to(x, z) + wobble, worn ? 0.2 : 0.02, worn ? 0.9 : 0.55)) * (worn ? 1 : 0.85));
    }
    return d;
  };
  const contact = (x: number, z: number) => 0.5 + 0.5 * smooth(nearest(x, z, shaded), -0.05, 0.9);

  // The rim is asked for once per ring of the cliff, so remember it.
  const rims = new Map<number, readonly [number, number]>();
  const cliff = (a: number, t: number, out = new THREE.Vector3()) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    let known = rims.get(a);
    if (!known) {
      const e = outline(a);
      known = [e, height(c * e * 0.995, s * e * 0.995)];
      rims.set(a, known);
    }
    const [edge, rim] = known;
    const y0 = -depth * Math.pow(t, 0.94) * (0.88 + 0.16 * noise(c * 1.6 + s1, 2, s * 1.6));
    const taper = Math.pow(1 - t, 0.66) * (1 - 0.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI));
    const under = smooth(t, 0, 0.05) * 0.55;
    const shrink = 1 - t * 0.5;
    const lump = noise(c * 1.9 + s1, t * 2.2 + 11, s * 1.9);
    let push: number;
    if (plan.columns) {
      // Hexagonal pillars that break off at different heights.
      const n = Math.round(R * 4.4);
      const col = Math.floor((a / 6.283185 + 1) * n);
      const across = (a / 6.283185 + 1) * n - col - 0.5;
      const h1 = noise(col * 3.31, 1.5, 7.7);
      const step = Math.floor(t * 7 + h1 * 2.2);
      const h2 = noise(col * 1.93, step * 2.7, 3.1);
      push = h2 * 1.5 + h1 * 0.6 + lump * 0.8 - across * across * 0.9;
    } else {
      const layer = y0 * 0.52 + noise(c * 1.3 + s1, 3, s * 1.3) * 1.1;
      const f = layer - Math.floor(layer);
      const hard = noise(Math.floor(layer) * 3.7 + s1, 1.5, 2.5);
      const shelf = (smooth(f, 0, 0.22) - smooth(f, 0.62, 1)) * (0.5 + hard * 0.3);
      const cr = 1 - Math.abs(noise(c * 3.4 + s1, y0 * 0.24 + 7, s * 3.4)) * 1.7;
      const chip = noise(c * 11, y0 * 0.95 + s1, s * 11);
      const sp = Math.pow(1 - Math.abs(noise(c * 2.6 + 9 + s1, y0 * 0.06, s * 2.6)), 3) * 1.6 - 0.6;
      push = shelf * ledge + cr * crag + lump * 0.95 + sp * spur + chip * 0.3;
    }
    let r = edge * taper - under + push * shrink * smooth(t, 0, 0.09);
    r = Math.max(r, 0.02) * (1 - smooth(t, 0.93, 1));
    return out.set(c * r, rim + y0 - 0.12, s * r);
  };
  return { index, plan, R, depth, trail, outline, height, earth, contact, toBare, cliff };
}
export type LandShape = ReturnType<typeof makeLand>;

/** `falls` are rim angles that stay wet. */
export function landGeometry(land: LandShape, detail: number, falls: number[] = []) {
  const SEG = Math.round((land.plan.columns ? 300 : 230) * detail);
  const TOP = Math.round(44 * detail);
  const SIDE = Math.round(80 * detail);
  const pos: number[] = [];
  const ground: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const rings = TOP + SIDE;
  for (let r = 0; r <= rings; r += 1) {
    for (let s = 0; s < SEG; s += 1) {
      const a = (s / SEG) * Math.PI * 2;
      const c = Math.cos(a);
      const n = Math.sin(a);
      if (r <= TOP) {
        const k = Math.pow(r / TOP, 0.82) * 0.995;
        const e = land.outline(a) * k;
        const x = c * e;
        const z = n * e;
        pos.push(x, land.height(x, z), z);
        ground.push(1 - smooth(k, 0.93, 1) * 0.42, land.earth(x, z), land.contact(x, z), 0);
      } else {
        const t = (r - TOP) / SIDE;
        land.cliff(a, t, p);
        pos.push(p.x, p.y, p.z);
        const tongue = 0.022 + 0.035 * (noise(c * 9, 3 + land.plan.seed, n * 9) + 0.6);
        let wet = 0;
        falls.forEach((f) => {
          wet = Math.max(wet, (1 - smooth(Math.abs(Math.atan2(Math.sin(a - f), Math.cos(a - f))), 0.03, 0.13)) * (1 - t));
        });
        const cave = 0.62 + 0.38 * smooth(noise(c * 3.4, p.y * 0.5, n * 3.4), -0.5, 0.4);
        ground.push(t < tongue ? 0.85 : 0, t < tongue * 0.45 ? 0.2 : 1, cave * (1 - 0.22 * smooth(t, 0.01, 0.07) * (1 - smooth(t, 0.1, 0.24))), wet * 0.8);
      }
      if (r < rings) {
        const m = (s + 1) % SEG;
        const i = r * SEG;
        idx.push(i + s, i + m, i + SEG + s, i + m, i + SEG + m, i + SEG + s);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aGround', new THREE.Float32BufferAttribute(ground, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
