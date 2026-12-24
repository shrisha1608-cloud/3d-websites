import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mulberry32 } from '@/lib/random';

/** Outer radius. Must match R_DISC in scripts/bake_textures.py */
export const PIZZA_R = 2.75;
const RIM_C = PIZZA_R * 0.9;
const simplex = new SimplexNoise({ random: mulberry32(5) });
const noise = (x: number, y: number, z: number) => simplex.noise3d(x, y, z);

export interface Arc {
  start: number;
  length: number;
}

const rimWidth = (a: number) => 0.33 * (1 + 0.2 * noise(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 1));
const rimHeight = (a: number) =>
  0.46 * (1 + 0.34 * noise(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 7) + 0.15 * noise(Math.cos(a) * 6, Math.sin(a) * 6, 3));

/** Height of the dough under the toppings. */
export function innerHeight(x: number, z: number) {
  return 0.15 + 0.035 * noise(x * 0.9, z * 0.9, 2) + 0.015 * noise(x * 2.6, z * 2.6, 4);
}

type P3 = [number, number, number];

/** k runs 0..1 around the crust: inside edge, over the top, down the outside, underneath. */
function rimPoint(a: number, k: number, puff: number, width: number): P3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const w = rimWidth(a) * width;
  const h = rimHeight(a) * puff;
  const wob = wobble(c, s);
  const phi = Math.PI * (1.06 - k * 1.56);
  const y = phi > 0 ? 0.15 + h * Math.sin(phi) : 0.15 + 0.15 * Math.sin(phi);
  const r = RIM_C + w * Math.cos(phi) * (phi > 0 ? 1 : 0.55 + 0.45 * Math.cos(phi));
  return [c * r * wob, Math.max(0, y), s * r * wob];
}
const wobble = (c: number, s: number) => 1 + 0.022 * noise(c * 0.9, s * 0.9, 11);

/** The floor of the pizza. It runs on slightly underneath the crust, so there is never a gap. */
function floorPoint(a: number, u: number, width: number): P3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const r = u * (RIM_C - rimWidth(a) * width * 0.8);
  const wob = wobble(c, s);
  return [c * r * wob, innerHeight(c * r, s * r), s * r * wob];
}

/** Superellipse blob: exponent 1 = ball, smaller = flatter, squarer puck. */
function blobPoint(a: number, v: number, r: number, h: number, e: number, wobble: number): P3 {
  const phi = Math.PI * v;
  const sx = Math.pow(Math.max(0, Math.sin(phi)), e);
  const cy = Math.sign(Math.cos(phi)) * Math.pow(Math.abs(Math.cos(phi)), e);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const n = 1 + wobble * noise(c * sx * 1.3, cy * 1.3, s * sx * 1.3) + wobble * 0.3 * noise(c * sx * 4, cy * 4, s * sx * 4);
  return [c * sx * r * n, Math.max(0, h * 0.5 * (1 + cy * n)), s * sx * r * n];
}

const RIM_ROWS = 22;

/**
 * One pizza body, two material groups: 0 = floor (sauce, cheese), 1 = crust.
 * With `morphs` the same vertices can also be a raw base, a puck and a ball,
 * so the dough visibly becomes the pizza.
 */
export function pizzaGeometry(ring: number, rows: number, arc?: Arc, morphs = false) {
  const cols = ring + 1;
  const total = rows + RIM_ROWS + 1;
  const count = cols * total;
  const start = arc?.start ?? 0;
  const len = arc?.length ?? Math.PI * 2;
  const angle = (i: number) => start + (len * i) / ring;
  const make = (fn: (a: number, j: number) => P3) => {
    const out = new Float32Array(count * 3);
    for (let j = 0; j < total; j++) for (let i = 0; i < cols; i++) out.set(fn(angle(i), j), (j * cols + i) * 3);
    return out;
  };
  const surface = (puff: number, width: number) =>
    make((a, j) => (j < rows ? floorPoint(a, j / (rows - 1), width) : j === total - 1 ? [0, 0, 0] : rimPoint(a, (j - rows) / (RIM_ROWS - 1), puff, width)));

  const strip = (from: number, to: number) => {
    const idx: number[] = [];
    for (let j = from; j < to; j++)
      for (let i = 0; i < ring; i++) {
        const a = j * cols + i;
        if (j > 0) idx.push(a, a + 1, a + cols + 1);
        idx.push(a, a + cols + 1, a + cols);
      }
    return idx;
  };
  const floor = strip(0, rows - 1);
  const crust = strip(rows, total - 1);
  const index = [...floor, ...crust];

  const uv = new Float32Array(count * 2);
  const pos = surface(1, 1);
  for (let j = 0; j < total; j++)
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (j < rows) uv.set([pos[k * 3] / (PIZZA_R * 2) + 0.5, 0.5 - pos[k * 3 + 2] / (PIZZA_R * 2)], k * 2);
      else uv.set([angle(i) / (Math.PI * 2), 1 - Math.min(1, (j - rows) / (RIM_ROWS - 1))], k * 2);
    }

  const normals = (p: Float32Array) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    if (!arc) {
      // the ring closes on itself: share the normals across the join
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      for (let j = 0; j < total; j++) {
        a.fromBufferAttribute(n, j * cols).add(b.fromBufferAttribute(n, j * cols + ring)).normalize();
        n.setXYZ(j * cols, a.x, a.y, a.z);
        n.setXYZ(j * cols + ring, a.x, a.y, a.z);
      }
    }
    for (let i = 0; i < cols; i++) n.setXYZ(i, 0, 1, 0);
    return n;
  };

  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.addGroup(0, floor.length, 0);
  g.addGroup(floor.length, crust.length, 1);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('normal', normals(pos));
  if (morphs) {
    // even spacing over the ball, counting the overlap row once
    const v = (j: number) => (j < rows ? j : j - 1) / (total - 2);
    const shapes = [
      surface(0.55, 0.86),
      make((a, j) => blobPoint(a, v(j), 2.0, 0.5, 0.5, 0.05)),
      make((a, j) => blobPoint(a, v(j), 1.18, 1.95, 0.94, 0.045)),
    ];
    g.morphAttributes.position = shapes.map((s) => new THREE.BufferAttribute(s, 3));
    g.morphAttributes.normal = shapes.map(normals);
  }
  return g;
}

/** The crumb you see where a slice was cut. */
export function cutFaceGeometry(angle: number, flip: boolean) {
  const rows = 20;
  const rim = 18;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const total = rows + rim;
  for (let j = 0; j < total; j++) {
    const [x, y0, z] = j < rows ? floorPoint(angle, j / rows, 1) : rimPoint(angle, 0.05 + ((j - rows) / (rim - 1)) * 0.95, 1, 1);
    const y = j < rows ? y0 + 0.05 : y0;
    const r = Math.hypot(x, z);
    pos.push(x, y, z, x, Math.min(y, 0.0), z);
    uv.push(r, y * 2, r, 0);
    if (j < total - 1) {
      const k = j * 2;
      if (flip) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ toppings */

/** A basil leaf: domed between the veins, edges turning down, no two tips alike. */
export function leafGeometry(len = 1, width = 0.62, curl = 0.35, dome = 0.3, nx = 10, ny = 16, seed = 0) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2; // -1..1
    const v = p.getY(i) + 0.5; // 0..1 stem → tip
    const belly = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, v * 0.985 + 0.015), 0.74)), 0.74);
    const w = width * belly * (1 + 0.07 * noise(v * 4, Math.sign(u) * 2, seed) * Math.abs(u));
    const x = (u * w) / 2 + 0.05 * noise(v * 1.6, 3, seed) * v;
    const pinch = -0.05 * Math.exp(-((u / 0.16) ** 2)) * belly; // the midrib sits in a fold
    const ruffle = 0.045 * noise(v * 5.5, u * 1.4, seed + 9) * Math.abs(u);
    const y = dome * (1 - u * u) * belly * 0.42 + pinch + Math.sin(v * Math.PI) * curl * 0.16 - curl * v * v * 0.34 + ruffle;
    p.setXYZ(i, x, y, (v - 0.5) * len);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A slice of salami. `curl` lifts the rim into a cup the way heat does; the
 * flat shape travels along as a morph target so baking can be scrubbed.
 * `cell` picks one of the three slices painted on the texture.
 */
export function sliceGeometry(r: number, h: number, curl: number, cell = -1, seg = 40, morph = false) {
  const TOP = 9;
  const rows: Array<[number, number]> = []; // radius fraction, 1 = top face … -1 = bottom face
  for (let i = 0; i <= TOP; i++) rows.push([(i / TOP) * 0.965, 1]);
  rows.push([1, 0.45], [1, -0.4], [0.95, -1], [0.55, -1], [0, -1]);
  const cols = seg + 1;
  const build = (lift: number) => {
    const out: number[] = [];
    for (const [t, side] of rows)
      for (let i = 0; i < cols; i++) {
        const a = ((i % seg) / seg) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const uneven = 1 + 0.3 * noise(c * 0.8, s * 0.8, cell * 5 + 20);
        const rr = r * t * (1 + 0.045 * noise(c * 1.5, s * 1.5, cell * 3 + 1)) * (1 - 0.22 * lift * t * t);
        const y = lift * uneven * (0.52 * Math.pow(t, 3.2) - 0.05) * r * 1.35 + (side * h) / 2 + 0.012 * noise(c * t * 3, s * t * 3, cell);
        out.push(c * rr, y, s * rr);
      }
    return out;
  };
  const idx: number[] = [];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * cols + i;
      if (j > 0) idx.push(a, a + 1, a + cols + 1);
      idx.push(a, a + cols + 1, a + cols);
    }
  const uv: number[] = [];
  for (const [t] of rows)
    for (let i = 0; i < cols; i++) {
      const a = (i / seg) * Math.PI * 2;
      const x = 0.5 + Math.cos(a) * t * 0.485;
      uv.push(cell < 0 ? x : (cell + x) / 3, 0.5 - Math.sin(a) * t * 0.485);
    }
  const shell = (p: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  };
  const g = shell(build(curl));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (morph) {
    const flat = shell(build(0));
    g.morphAttributes.position = [flat.getAttribute('position') as THREE.BufferAttribute];
    g.morphAttributes.normal = [flat.getAttribute('normal') as THREE.BufferAttribute];
  }
  return g;
}

/** Project x/z straight onto the texture. */
export function planarUv(g: THREE.BufferGeometry, r: number) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (r * 2) + 0.5, 0.5 - p.getZ(i) / (r * 2));
}

/** Torn mozzarella: a lumpy, slightly flattened piece. */
export function tornGeometry(seed: number) {
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = 1 + 0.2 * noise(x * 0.62 + seed, y * 0.62, z * 0.62) + 0.05 * noise(x * 1.7, y * 1.7 + seed, z * 1.7);
    p.setXYZ(i, x * n * 1.12, y * n, z * n * 0.92);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  return smooth(g);
}

/** Weld duplicate vertices and recompute shared normals. */
function smooth(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const seen = new Map<string, number>();
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let k = seen.get(key);
    if (k === undefined) {
      k = pos.length / 3;
      seen.set(key, k);
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    idx.push(k);
  }
  const out = new THREE.BufferGeometry();
  out.setIndex(idx);
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv: number[] = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * 0.5 + 0.5, pos[i + 2] * 0.5 + 0.5);
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeVertexNormals();
  return out;
}
