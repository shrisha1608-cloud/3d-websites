import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded, type Random } from './random';

/** A tapered, bent tube along a list of points. */
export function tube(points: THREE.Vector3[], radii: number[], sides: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0.31, 0.17, 0.93).normalize();
  const t = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  points.forEach((p, i) => {
    t.copy(points[Math.min(points.length - 1, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize();
    a.crossVectors(t, up).normalize();
    b.crossVectors(t, a).normalize();
    for (let s = 0; s < sides; s += 1) {
      const k = (s / sides) * Math.PI * 2;
      const nx = a.x * Math.cos(k) + b.x * Math.sin(k);
      const ny = a.y * Math.cos(k) + b.y * Math.sin(k);
      const nz = a.z * Math.cos(k) + b.z * Math.sin(k);
      pos.push(p.x + nx * radii[i], p.y + ny * radii[i], p.z + nz * radii[i]);
      nor.push(nx, ny, nz);
      if (i < points.length - 1) {
        const n = (s + 1) % sides;
        const r = i * sides;
        idx.push(r + s, r + sides + s, r + n, r + n, r + sides + s, r + sides + n);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Leaf cards around a list of points. Normals point away from `heart`. */
export function leafCards(
  points: { at: THREE.Vector3; size: number }[],
  perPoint: number,
  heart: THREE.Vector3,
  r: Random,
  /** Leaf colours, one picked per cluster. Without it leaves stay neutral and take the instance tint. */
  palette?: THREE.Color[]
): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const reach = Math.max(...points.map((k) => k.at.distanceTo(heart))) || 1;
  points.forEach(({ at, size }) => {
    const tone = palette ? r.pick(palette) : null;
    for (let k = 0; k < perPoint; k += 1) {
      e.set(r.range(-1.2, 1.2), r.range(0, Math.PI * 2), r.range(-1.2, 1.2));
      q.setFromEuler(e);
      c.set(r.range(-1, 1), r.range(-0.8, 0.8), r.range(-1, 1)).multiplyScalar(size * 0.85).add(at);
      const s = size * r.range(0.8, 1.2) * 0.5;
      const base = pos.length / 3;
      const shade = r.range(0.74, 1.12);
      const warm = r.range(0.9, 1.14);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => {
        p.set(x * s, y * s, 0).applyQuaternion(q).add(c);
        n.copy(p).sub(heart).normalize();
        n.y += 0.25;
        n.normalize();
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uv.push((x + 1) / 2, (y + 1) / 2);
        // Inner leaves sit in the crown's own shade.
        const inner = THREE.MathUtils.clamp(0.4 + (p.distanceTo(heart) / reach) * 0.68, 0.45, 1.05);
        const t = tone ?? { r: 1, g: 1, b: 1 };
        col.push(shade * warm * inner * t.r, shade * inner * t.g, shade * (2 - warm) * inner * t.b);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  });
  // Cards in random order, so the first half of the list is still a whole crown.
  for (let i = idx.length / 6 - 1; i > 0; i -= 1) {
    const j = Math.floor(r.next() * (i + 1));
    for (let k = 0; k < 6; k += 1) [idx[i * 6 + k], idx[j * 6 + k]] = [idx[j * 6 + k], idx[i * 6 + k]];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export interface TreeShape {
  wood: THREE.BufferGeometry;
  leaves: THREE.BufferGeometry;
  /** The same crown with fewer cards, for islands far away */
  sparse: THREE.BufferGeometry;
}

/** Shares every vertex with the full crown and draws only part of it. */
function thinOut(full: THREE.BufferGeometry, share: number) {
  const g = new THREE.BufferGeometry();
  Object.entries(full.attributes).forEach(([k, a]) => g.setAttribute(k, a));
  const all = full.index!.array;
  g.setIndex(new THREE.BufferAttribute(all.slice(0, Math.floor((all.length / 6) * share) * 6), 1));
  g.computeBoundingSphere();
  return g;
}

/** Recursive branching: each limb splits, thins, bends and reaches for light. */
export interface TreeForm {
  height?: number;
  girth?: number;
  /** Times each limb splits */
  levels?: number;
  limbs?: number;
  /** 0 grows straight up, 1 spreads wide */
  spread?: number;
  leaf?: number;
  cards?: number;
  palette?: THREE.Color[];
}

export function growTree(seed: number, density: number, form: TreeForm = {}): TreeShape {
  const { height = 2.5, girth = 0.17, levels = 3, limbs = 5, spread = 0.5, leaf = 1, cards = 13, palette } = form;
  const r = seeded(seed);
  const wood: THREE.BufferGeometry[] = [];
  const tips: { at: THREE.Vector3; size: number }[] = [];
  const UP = new THREE.Vector3(0, 1, 0);

  const grow = (from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, level: number) => {
    const steps = level === 0 ? 5 : 3;
    const pts = [from.clone()];
    const rad = [radius * (level === 0 ? 1.75 : 1.05)];
    const d = dir.clone();
    const p = from.clone();
    for (let i = 1; i <= steps; i += 1) {
      d.x += r.range(-0.2, 0.2);
      d.z += r.range(-0.2, 0.2);
      d.lerp(UP, level === 0 ? 0.12 : 0.1).normalize();
      p.addScaledVector(d, length / steps);
      pts.push(p.clone());
      rad.push(radius * (1 - (i / steps) * 0.36));
    }
    wood.push(tube(pts, rad, level === 0 ? 9 : level === 1 ? 6 : 4));
    if (level >= levels - 1) {
      tips.push({ at: p.clone(), size: r.range(0.62, 0.84) * leaf });
      tips.push({ at: pts[2].clone().lerp(p, 0.3), size: r.range(0.5, 0.7) * leaf });
    }
    if (level >= levels) return;
    const kids = level === 0 ? limbs : 3;
    const spin = r.range(0, Math.PI * 2);
    for (let k = 0; k < kids; k += 1) {
      const start = level === 0 ? pts[Math.min(steps, 3 + (k % 3))] : pts[Math.min(steps, 2 + (k % 2))];
      const out = new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, spin + (k / kids) * Math.PI * 2 + r.range(-0.4, 0.4));
      const next = d.clone().multiplyScalar(r.range(0.45, 0.8) * (1.5 - spread)).add(out.multiplyScalar(r.range(0.6, 0.95) * (0.5 + spread))).normalize();
      grow(start.clone(), next, length * r.range(0.56, 0.72), radius * 0.56, level + 1);
    }
  };
  grow(new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(r.range(-0.12, 0.12), 1, r.range(-0.1, 0.1)).normalize(), height, girth, 0);

  // Surface roots
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 + r.range(-0.3, 0.3);
    const l = r.range(0.5, 0.85) * (girth / 0.17);
    const g = girth / 0.17;
    wood.push(
      tube(
        [
          new THREE.Vector3(Math.cos(a) * 0.1 * g, 0.32 * g, Math.sin(a) * 0.1 * g),
          new THREE.Vector3(Math.cos(a) * 0.3 * g, 0.09 * g, Math.sin(a) * 0.3 * g),
          new THREE.Vector3(Math.cos(a) * l, -0.1, Math.sin(a) * l),
        ],
        [0.1 * g, 0.075 * g, 0.02 * g],
        5
      )
    );
  }

  const heart = tips.reduce((s, t) => s.add(t.at), new THREE.Vector3()).divideScalar(tips.length);
  heart.y -= 0.5;
  const leaves = leafCards(tips, Math.max(2, Math.round(cards * (0.25 + density * 0.75))), heart, r, palette);
  return { wood: mergeGeometries(wood)!, leaves, sparse: thinOut(leaves, density > 0.5 ? 0.42 : 0.65) };
}
