import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Batch, Parts } from '../kit/Batch';
import { bladeMaterial, leafMaterials, surfaceMaterial } from '../kit/materials';
import { seeded } from '../kit/random';
import { growTree, leafCards } from '../kit/tree';
import { noise } from '../layout';
import type { QualitySettings } from '../quality';
import { dirt, height, outline, toCabin, toGarden, toLandmark, toPath, toWater } from './field';

/** Five bent blades, one unit tall. */
export function tuftGeometry(seed: number) {
  const r = seeded(seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let b = 0; b < 5; b += 1) {
    const a = (b / 5) * Math.PI * 2 + r.range(-0.5, 0.5);
    const ox = Math.cos(a) * r.range(0.02, 0.17);
    const oz = Math.sin(a) * r.range(0.02, 0.17);
    const lean = r.range(0.12, 0.42);
    const h = r.range(0.62, 1);
    const w = r.range(0.026, 0.042);
    const px = Math.cos(a + 1.57);
    const pz = Math.sin(a + 1.57);
    const v = r.range(0.85, 1.12);
    const base = pos.length / 3;
    [[0, 1], [0.5, 0.8]].forEach(([t, k]) => {
      const bx = ox + Math.cos(a) * lean * t * t;
      const bz = oz + Math.sin(a) * lean * t * t;
      pos.push(bx - px * w * k, h * t, bz - pz * w * k, bx + px * w * k, h * t, bz + pz * w * k);
    });
    pos.push(ox + Math.cos(a) * lean, h, oz + Math.sin(a) * lean);
    for (let i = 0; i < 5; i += 1) {
      nor.push(Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22);
      col.push(v, v, v);
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** A stem with an open flower head, one unit tall. */
export function flowerGeometry() {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const push = (p: number[], c: number[]) => {
    pos.push(...p);
    nor.push(0, 1, 0.25);
    col.push(...c);
    return pos.length / 3 - 1;
  };
  const green = [0.16, 0.24, 0.06];
  [[0.022, 0], [0, 0.022]].forEach(([x, z]) => {
    const a = push([-x, 0, -z], green);
    push([x, 0, z], green);
    push([-x, 0.95, -z], green);
    push([x, 0.95, z], green);
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  });
  const petals = 6;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const at = (r: number, off: number, y: number) => [Math.cos(a + off) * r, y, Math.sin(a + off) * r + (y - 0.95) * 0.6];
    const o = push(at(0.03, 0, 0.95), [0.75, 0.75, 0.75]);
    push(at(0.2, -0.42, 1), [1, 1, 1]);
    push(at(0.27, 0, 1.02), [1, 1, 1]);
    push(at(0.2, 0.42, 1), [1, 1, 1]);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const m = push([0, 1.02, 0], [1.1, 0.62, 0.12]);
  for (let i = 0; i < 7; i += 1) push([Math.cos(i * 0.898) * 0.075, 0.985, Math.sin(i * 0.898) * 0.075], [0.8, 0.4, 0.08]);
  for (let i = 0; i < 7; i += 1) idx.push(m, m + 1 + i, m + 1 + ((i + 1) % 7));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const TREES: { x: number; z: number; s: number; shape: number; tint: string }[] = [
  { x: -5.7, z: -4.5, s: 1.32, shape: 0, tint: '#7f9a45' },
  { x: -3.6, z: -6.7, s: 1.05, shape: 1, tint: '#6a8a45' },
  { x: 2.7, z: -7.2, s: 1.22, shape: 2, tint: '#97a04a' },
  { x: -7.9, z: -1.3, s: 0.84, shape: 1, tint: '#8f9f4c' },
  { x: 7.3, z: -5, s: 0.92, shape: 0, tint: '#78923f' },
  { x: -1, z: -8.2, s: 0.8, shape: 2, tint: '#85944a' },
];
const BUSHES: [number, number, number][] = [
  [-3.2, -1.7, 0.62], [-3.7, -2.7, 0.8], [3.4, -1.9, 0.5], [-7.1, 0.9, 0.55], [-6.7, -3, 0.6], [7.8, 0.4, 0.6],
  [6.9, 1.9, 0.42], [2.3, -6, 0.7], [-1.9, -6.2, 0.72], [-8, 3.9, 0.46], [5.6, 4.9, 0.5], [-2.7, 6.9, 0.42], [6.7, -6.2, 0.6],
];

export function Planting({ q, near }: { q: QualitySettings; near: boolean }) {
  const built = useMemo(() => {
    const r = seeded(77);
    const shapes = [growTree(3, q.density), growTree(12, q.density), growTree(29, q.density)];
    const trunks = shapes.map(() => new Parts());
    TREES.forEach((t, i) =>
      trunks[t.shape].add([t.x, height(t.x, t.z), t.z], [t.s, t.s * r.range(0.95, 1.1), t.s], [0, i * 2.1, 0], t.tint)
    );
    const crowns = trunks;

    const bushR = seeded(8);
    const bushPts = Array.from({ length: 16 }, () => {
      const a = bushR.range(0, 6.283);
      const y = bushR.range(0.05, 0.95);
      const d = Math.sqrt(1 - (y - 0.15) ** 2) * bushR.range(0.45, 0.95);
      return { at: new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d), size: bushR.range(0.6, 0.85) };
    });
    const bush = leafCards(bushPts, Math.max(3, Math.round(6 * (0.4 + q.density * 0.6))), new THREE.Vector3(0, 0.1, 0), bushR);
    const bushes = new Parts();
    BUSHES.forEach(([x, z, s], i) =>
      bushes.add([x, height(x, z) - 0.05, z], [s * r.range(0.9, 1.2), s * r.range(0.8, 1.1), s], [0, i * 1.7, 0], r.pick(['#7f9a48', '#96a24c', '#6d8c46', '#a8a552']))
    );

    const spot = () => {
      const a = r.range(0, 6.283);
      const d = Math.sqrt(r.next()) * 0.985;
      const e = outline(a) * d;
      return { x: Math.cos(a) * e, z: Math.sin(a) * e, k: d };
    };

    const tufts = [new Parts(), new Parts()];
    const want = Math.round(17000 * q.density);
    const wide = q.density > 0.8 ? 1 : q.density > 0.4 ? 1.35 : 1.9;
    const greens = ['#52722c', '#64802f', '#7b8a35', '#466429', '#a0954a'].map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    for (let tries = 0, n = 0; n < want && tries < want * 4; tries += 1) {
      const { x, z, k } = spot();
      if (toCabin(x, z) < 0.12 || toGarden(x, z) < 0.05 || toWater(x, z) < 0.42) continue;
      const bare = dirt(x, z);
      if (bare > 0.3 + r.next() * 0.35) continue;
      const patch = noise(x * 0.55 + 20, 6, z * 0.55) * 0.5 + 0.5;
      if (r.next() > 0.42 + patch * 0.75) continue;
      const edge = THREE.MathUtils.smoothstep(k, 0.82, 0.97);
      const tall = (0.2 + patch * 0.26 + edge * 0.2) * (1 - bare * 0.8) * r.range(0.7, 1.3);
      c.copy(greens[Math.floor(patch * 3.9)]).lerp(greens[4], r.next() * 0.35);
      tufts[n % 2].add([x, height(x, z) - 0.02, z], [wide * r.range(0.85, 1.25), tall, wide * r.range(0.85, 1.25)], [0, r.range(0, 6.283), 0], c, r.range(0.8, 1.15));
      n += 1;
    }

    /* flowers grow in drifts, not evenly */
    const flowers = new Parts();
    const drifts: [number, number, number, string[]][] = [
      [-2.7, 3.6, 1.1, ['#fff3dc', '#ffe3b0']], [3, 4.4, 1.2, ['#f2a37e', '#ffd2a8']], [-6.6, 0.2, 1, ['#ffd98a', '#fff0cf']],
      [6.6, 3.4, 0.9, ['#fff3dc', '#f0b48c']], [1.9, 6.4, 1, ['#ffd98a', '#f2a37e']], [-3, -0.9, 0.7, ['#f0b48c', '#fff3dc']],
      [2.9, -0.5, 0.7, ['#fff3dc', '#ffd98a']], [-1.9, 5.7, 0.9, ['#f5c0a0', '#fff3dc']], [-7.4, 4.4, 0.7, ['#fff3dc']],
    ];
    const each = Math.round(26 * (0.35 + q.density * 0.65));
    drifts.forEach(([cx, cz, rad, tones]) => {
      for (let i = 0; i < each; i += 1) {
        const a = r.range(0, 6.283);
        const d = Math.sqrt(r.next()) * rad;
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        if (toPath(x, z) < 0.6 || toWater(x, z) < 0.45 || toCabin(x, z) < 0.15 || toLandmark(x, z) < 1.3) continue;
        const s = r.range(0.26, 0.5);
        flowers.add([x, height(x, z) - 0.02, z], [s * 1.15, s, s * 1.15], [r.range(-0.2, 0.2), r.range(0, 6.283), r.range(-0.2, 0.2)], r.pick(tones), r.range(0.85, 1.05));
      }
    });

    return {
      shapes, crowns, bush, bushes, tufts, flowers,
      tuftGeo: [tuftGeometry(1), tuftGeometry(2)],
      flowerGeo: flowerGeometry(),
      bark: surfaceMaterial({ dark: '#33261d', base: '#6b533f', light: '#927a60', scale: [1.5, 0.42, 1.5], moss: 0.25, bump: 1.1 }),
      leaf: leafMaterials('mvPosition.y * 0.022 + position.y * 0.012 + sin(uTime * 4.2 + position.x * 9.0 + position.z * 7.0) * 0.014'),
      shrub: leafMaterials('position.y * 0.05 + sin(uTime * 3.8 + position.x * 11.0) * 0.012'),
      grass: bladeMaterial('grass'),
      flower: bladeMaterial('flower'),
    };
  }, [q]);

  // Trunks share the crowns' placement but not their tint.
  const trunkParts = useMemo(
    () =>
      built.crowns.map((c) => {
        const p = new Parts();
        p.matrices = c.matrices;
        p.colours = c.colours.map(() => new THREE.Color('#ffffff'));
        return p;
      }),
    [built]
  );

  useEffect(
    () => () => {
      built.shapes.forEach((s) => {
        s.wood.dispose();
        s.leaves.dispose();
      });
      [built.bush, built.flowerGeo, ...built.tuftGeo].forEach((g) => g.dispose());
      [built.bark, built.leaf.colour, built.leaf.depth, built.shrub.colour, built.shrub.depth, built.grass, built.flower].forEach((m) => m.dispose());
    },
    [built]
  );

  return (
    <>
      {built.shapes.map((s, i) => (
        <group key={i}>
          <Batch parts={trunkParts[i]} geometry={s.wood} material={built.bark} />
          <Batch parts={built.crowns[i]} geometry={near ? s.leaves : s.sparse} material={built.leaf.colour} depth={built.leaf.depth} />
        </group>
      ))}
      <Batch parts={built.bushes} geometry={built.bush} material={built.shrub.colour} depth={built.shrub.depth} />
      {/* Too small to see from far away, so not drawn from far away */}
      <group visible={near}>
        {built.tufts.map((t, i) => (
          <Batch key={i} parts={t} geometry={built.tuftGeo[i]} material={built.grass} cast={false} thin={[29, 70]} />
        ))}
        <Batch parts={built.flowers} geometry={built.flowerGeo} material={built.flower} cast={false} />
      </group>
    </>
  );
}
