import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Batch, Parts } from '../kit/Batch';
import { surfaceMaterial, terrainMaterial, leafMaterials } from '../kit/materials';
import { seeded } from '../kit/random';
import { leafCards, tube } from '../kit/tree';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise } from '../layout';
import type { QualitySettings } from '../quality';
import { cliff, dirt, height, outline, rimAngle, toCabin, toGarden, toLandmark, toWater, trailHere } from './field';

const R_IN = 9;
const tinted = <T extends { colour: THREE.MeshStandardMaterial }>(m: T, c: string) => {
  m.colour.color.set(c);
  return m;
};

function buildGround(detail: number) {
  const SEG = Math.round(230 * detail);
  const TOP = Math.round(44 * detail);
  const SIDE = Math.round(84 * detail);
  const pos: number[] = [];
  const ground: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const rings = TOP + SIDE;
  const smooth = THREE.MathUtils.smoothstep;
  for (let r = 0; r <= rings; r += 1) {
    for (let s = 0; s < SEG; s += 1) {
      const a = (s / SEG) * Math.PI * 2;
      if (r <= TOP) {
        const k = Math.pow(r / TOP, 0.82) * 0.995;
        const e = outline(a) * k;
        const x = Math.cos(a) * e;
        const z = Math.sin(a) * e;
        pos.push(x, height(x, z), z);
        const contact =
          0.52 + 0.48 * Math.min(smooth(toCabin(x, z), -0.1, 0.75), 0.35 + 0.65 * smooth(toLandmark(x, z), 0.5, 1.5), 0.4 + smooth(toGarden(x, z), -0.2, 0.4));
        ground.push(1 - smooth(k, 0.93, 1) * 0.42, dirt(x, z), contact, 1 - smooth(toWater(x, z), 0.05, 0.6));
      } else {
        const t = (r - TOP) / SIDE;
        cliff(a, t, p);
        pos.push(p.x, p.y, p.z);
        // turf folds over the lip in uneven tongues
        const tongue = 0.022 + 0.035 * (noise(Math.cos(a) * 9, 3, Math.sin(a) * 9) + 0.6);
        const wet = (1 - smooth(Math.abs(Math.atan2(Math.sin(a - rimAngle), Math.cos(a - rimAngle))), 0.03, 0.13)) * (1 - t);
        const cave = 0.62 + 0.38 * smooth(noise(Math.cos(a) * 3.4, p.y * 0.5, Math.sin(a) * 3.4), -0.5, 0.4);
        ground.push(t < tongue ? 0.85 : 0, t < tongue * 0.45 ? 0.2 : 1, cave * (1 - 0.22 * smooth(t, 0.01, 0.07) * (1 - smooth(t, 0.1, 0.24))), wet * 0.8);
      }
      if (r < rings) {
        const n = (s + 1) % SEG;
        const i = r * SEG;
        idx.push(i + s, i + n, i + SEG + s, i + n, i + SEG + n, i + SEG + s);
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

/** A weathered boulder; the same shape is reused at many sizes and angles. */
export function rockGeometry(seed: number, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const n = noise(v.x * 1.4 + seed * 9, v.y * 1.4, v.z * 1.4) * 0.34 + noise(v.x * 3.4, v.y * 3.4 + seed, v.z * 3.4) * 0.1;
    v.multiplyScalar(1 + n);
    v.y *= 0.72;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute('uv');
  // Icosahedron faces do not share vertices; shared normals need shared positions.
  const key = new Map<string, THREE.Vector3>();
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  const k = (i: number) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i += 1) {
    const at = key.get(k(i)) ?? new THREE.Vector3();
    key.set(k(i), at.add(new THREE.Vector3().fromBufferAttribute(nrm, i)));
  }
  for (let i = 0; i < p.count; i += 1) {
    const n = key.get(k(i))!.clone().normalize();
    nrm.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

export function Ground({ q }: { q: QualitySettings }) {
  const built = useMemo(() => {
    const r = seeded(404);
    const terrain = buildGround(q.detail);
    const rock = rockGeometry(1, q.detail > 0.6 ? 3 : 2);
    const slab = rockGeometry(4, 2);

    /* boulders and pebbles */
    const stones = new Parts();
    const tint = ['#ffffff', '#e8dccb', '#d5d9d6', '#f3e6d2'];
    const drop = (x: number, z: number, s: number) =>
      stones.add([x, height(x, z) + s * 0.12, z], [s * r.range(0.8, 1.3), s * r.range(0.7, 1.1), s * r.range(0.8, 1.3)], [r.range(-0.3, 0.3), r.range(0, 6.3), r.range(-0.3, 0.3)], r.pick(tint));
    ([[-7.6, 2.9, 0.62], [-7, 3.7, 0.36], [-3, 5.4, 0.4], [-5.9, 3.4, 0.46], [-6.7, 4.6, 0.42], [-4.7, 5.9, 0.3], [7.7, 2.2, 0.66], [7.1, 3, 0.34], [2.6, 7.2, 0.5], [3.3, 7.4, 0.28], [-8.3, -2.6, 0.7], [7.6, -3.2, 0.55], [3.4, 0.5, 0.24], [-3, -0.3, 0.26], [-1.6, 7.6, 0.36]] as const).forEach(([x, z, s]) => drop(x, z, s));
    for (let i = 0; i < 70 * q.density + 20; i += 1) {
      const a = r.range(0, 6.283);
      const d = Math.sqrt(r.next()) * R_IN;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (toCabin(x, z) < 0.3 || toGarden(x, z) < 0.1 || toWater(x, z) < 0.1) continue;
      const s = r.range(0.04, 0.12) * (dirt(x, z) > 0.5 ? 0.7 : 1);
      drop(x, z, s);
    }

    /* flagstones along the main trail, sunk into the dirt */
    const flags = new Parts();
    trailHere.forEach((p, i) => {
      const n = i % 3 === 0 ? 1 : 2;
      for (let k = 0; k < n; k += 1) {
        const x = p.x + r.range(-0.12, 0.12) + (n === 2 ? (k - 0.5) * 0.78 : 0) * 0.7;
        const z = p.z + r.range(-0.12, 0.12) + (n === 2 ? (k - 0.5) * 0.78 : 0) * 0.7;
        const s = n === 2 ? r.range(0.32, 0.42) : r.range(0.48, 0.58);
        flags.add([x, height(x, z) + 0.005, z], [s * r.range(0.95, 1.25), 0.085, s], [r.range(-0.04, 0.04), r.range(0, 6.3), r.range(-0.04, 0.04)], r.pick(tint));
      }
    });

    /* roots that grip the cliff */
    const roots: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 26; i += 1) {
      let a = r.range(0, 6.283);
      const pts: THREE.Vector3[] = [];
      const rad: number[] = [];
      const reach = r.range(0.1, 0.3);
      const thick = r.range(0.05, 0.13);
      for (let k = 0; k <= 9; k += 1) {
        const t = 0.004 + (k / 9) * reach;
        const c = cliff(a, t);
        const out = new THREE.Vector3(c.x, 0, c.z).normalize();
        pts.push(c.addScaledVector(out, thick * 0.5 + (k === 9 ? 0.25 : r.range(0, 0.08))));
        rad.push(k === 0 ? thick * 0.25 : thick * (1 - k / 10.5));
        a += r.range(-0.035, 0.035);
      }
      roots.push(tube(pts, rad, 5));
    }

    /* vines that hang free from the lip */
    const stems: THREE.BufferGeometry[] = [];
    const leaves: THREE.BufferGeometry[] = [];
    const vines = Math.round(34 + 40 * q.density);
    for (let i = 0; i < vines; i += 1) {
      const a = r.range(0, 6.283);
      const off = Math.atan2(Math.sin(a - rimAngle), Math.cos(a - rimAngle));
      if (Math.abs(off) < 0.14) continue;
      const start = cliff(a, 0.002);
      const out = new THREE.Vector3(start.x, 0, start.z).normalize();
      const len = r.range(0.7, 3.6) * (0.6 + r.next() * 0.6);
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 7; k += 1) {
        const t = k / 7;
        pts.push(
          start
            .clone()
            .addScaledVector(out, 0.1 + 0.16 * Math.sin(t * 2) - t * t * 0.25)
            .add(new THREE.Vector3(Math.sin(i + t * 4) * 0.07, 0.14 - t * len, Math.cos(i * 2 + t * 3) * 0.07))
        );
      }
      stems.push(tube(pts, pts.map((_, k) => 0.022 * (1 - k / 9)), 4));
      const nodes = pts.flatMap((at, k) => (k ? [{ at, size: r.range(0.26, 0.46) * (1.15 - k / 12) }] : []));
      leaves.push(leafCards(nodes, q.density > 0.5 ? 3 : 2, start.clone().addScaledVector(out, -3), r));
    }

    return {
      terrain, rock, slab, stones, flags,
      roots: mergeGeometries(roots)!,
      stems: mergeGeometries(stems)!,
      vines: mergeGeometries(leaves)!,
      land: terrainMaterial(),
      stone: surfaceMaterial({ dark: '#4b4a45', base: '#83796a', light: '#a89a82', scale: [0.55, 0.8, 0.55], moss: 0.85, bump: 1 }),
      flag: surfaceMaterial({ dark: '#57534b', base: '#8f8574', light: '#b3a58c', scale: [0.7, 0.7, 0.7], moss: 0.12, bump: 0.7 }),
      bark: surfaceMaterial({ dark: '#2c211a', base: '#5d4836', light: '#7b6550', scale: [1.4, 0.4, 1.4], moss: 0.3, bump: 1 }),
      vine: tinted(leafMaterials('clamp(-mvPosition.y * 0.05, 0.0, 0.16)'), '#7d8a3c'),
    };
  }, [q]);

  useEffect(
    () => () => {
      [built.terrain, built.rock, built.slab, built.roots, built.stems, built.vines].forEach((g) => g.dispose());
      [built.land, built.stone, built.flag, built.bark, built.vine.colour, built.vine.depth].forEach((m) => m.dispose());
    },
    [built]
  );

  return (
    <>
      <mesh geometry={built.terrain} material={built.land} castShadow receiveShadow raycast={() => null} />
      <Batch parts={built.stones} geometry={built.rock} material={built.stone} />
      <Batch parts={built.flags} geometry={built.slab} material={built.flag} cast={false} />
      <mesh geometry={built.roots} material={built.bark} castShadow receiveShadow />
      <mesh geometry={built.stems} material={built.bark} />
      <mesh geometry={built.vines} material={built.vine.colour} castShadow customDepthMaterial={built.vine.depth} receiveShadow />
    </>
  );
}
