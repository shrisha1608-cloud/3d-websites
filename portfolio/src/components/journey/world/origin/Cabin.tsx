import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { worldTime } from '../clock';
import { Batch, Parts } from '../kit/Batch';
import { surfaceMaterial, woodMaterial } from '../kit/materials';
import { Lamp } from '../kit/lights';
import { seeded, type Random } from '../kit/random';
import { chalkTexture, studyTexture } from '../kit/textures';
import { groundHeight } from '../layout';
import { CABIN, height } from './field';

const W = 4.8;
const D = 3.4;
const H = 2.5;
const F = 0.5;
const RISE = 1.85;
const EAVE = 0.36;
const PITCH = Math.atan2(RISE, D / 2);
const ROOF = ['#7d9a9b', '#6d8a8f', '#8aa29c', '#929c8a', '#64808a', '#a09a84'];
const WALL = ['#a88058', '#9a734d', '#b48d64', '#8f6b4b', '#ad865e'];

interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
}
const DOOR: Hole = { x: -1.15, y: 0, w: 1, h: 1.95 };
const STUDY: Hole = { x: 1.2, y: 0.72, w: 1.62, h: 1.18 };

/** Boards along x at depth z, cut around the openings, with staggered joints. */
function boards(p: Parts, r: Random, z: number, half: (y: number) => number, top: number, holes: Hole[], axis: 'x' | 'z' = 'x') {
  const row = 0.215;
  for (let y = 0; y < top - 0.02; y += row) {
    const mid = y + row / 2;
    const hw = half(mid);
    if (hw < 0.12) break;
    let spans: [number, number][] = [[-hw, hw]];
    holes.forEach((o) => {
      if (mid < o.y || mid > o.y + o.h) return;
      spans = spans.flatMap(([a, b]): [number, number][] =>
        [[a, Math.min(b, o.x - o.w / 2)], [Math.max(a, o.x + o.w / 2), b]].filter(([m, n]) => n - m > 0.05) as [number, number][]
      );
    });
    spans.forEach(([a, b]) => {
      let x = a;
      while (x < b - 0.01) {
        let len = r.range(1.1, 2.1);
        if (b - x - len < 0.5) len = b - x;
        const c = x + len / 2;
        const bulge = r.range(-0.008, 0.01);
        const at: [number, number, number] = axis === 'x' ? [c, F + mid, z + Math.sign(z) * bulge] : [z + Math.sign(z) * bulge, F + mid, c];
        const size: [number, number, number] = axis === 'x' ? [len - 0.012, row * 0.955, 0.07] : [0.07, row * 0.955, len - 0.012];
        // each board leans out a touch at its foot, like real cladding
        const lean = 0.1 * Math.sign(z);
        p.add(at, size, axis === 'x' ? [-lean, 0, 0] : [0, 0, lean], r.pick(WALL), r.range(0.86, 1.1));
        x += len;
      }
    });
  }
}

/** Shingles down one slope. (x0..x1) wide, from the ridge at `peak` towards `dir`. */
function shingles(
  p: Parts, r: Random, x0: number, x1: number,
  peak: [number, number], pitch: number, length: number, dir: 1 | -1, rowStep = 0.27
) {
  const rows = Math.ceil(length / rowStep);
  for (let j = 0; j < rows; j += 1) {
    const s = length - j * rowStep;
    const shift = j % 2 ? 0.14 : 0;
    for (let x = x0 + shift; x < x1 - 0.06; ) {
      const w = Math.min(r.range(0.24, 0.35), x1 - x);
      const sag = Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 0.05;
      const along = s - 0.16 + r.range(-0.025, 0.025);
      const y = peak[0] - Math.sin(pitch) * along + Math.cos(pitch) * (0.075 + j * 0.0006) - sag;
      const z = peak[1] + dir * (Math.cos(pitch) * along + Math.sin(pitch) * 0.075);
      const mossy = r.next() < 0.09;
      p.add([x + w / 2, y, z], [w - 0.014, 0.05, 0.4], [dir * (pitch - 0.1 + r.range(-0.02, 0.02)), r.range(-0.03, 0.03), r.range(-0.015, 0.015)], mossy ? '#97a15c' : r.pick(ROOF), r.range(0.78, 1.14));
      x += w;
    }
  }
}

export const CHIMNEY: [number, number, number] = [CABIN.x + 1.55, F + H + RISE + 1.05, CABIN.z - 0.75];

export function Cabin() {
  const base = groundHeight(0, CABIN.x, CABIN.z);
  const glow = useRef<THREE.MeshBasicMaterial>(null);

  const built = useMemo(() => {
    const r = seeded(1912);
    const wall = new Parts();
    const timber = new Parts();
    const roof = new Parts();
    const stone = new Parts();
    const dark = new Parts();
    const brass = new Parts();
    const paint = new Parts();

    /* ---------- walls ---------- */
    boards(wall, r, D / 2, () => W / 2, H, [DOOR, STUDY]);
    boards(wall, r, -D / 2, () => W / 2, H, []);
    [-1, 1].forEach((s) =>
      boards(wall, r, (s * W) / 2, (y) => (y < H ? D / 2 : (D / 2) * (1 - (y - H) / RISE)), H + RISE - 0.1, s > 0 ? [{ x: 0.1, y: 0.85, w: 0.9, h: 0.95 }] : [], 'z')
    );
    dark.add([0, F + H / 2, -0.35], [W - 0.12, H - 0.06, D - 0.86]);
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sz) => timber.add([(sx * W) / 2, F + H / 2, (sz * D) / 2], [0.17, H + 0.05, 0.17], [0, 0, 0], '#6b4a30'))
    );
    timber.add([0, F + H - 0.13, D / 2 + 0.02], [W + 0.1, 0.16, 0.13], [0, 0, 0], '#6b4a30');

    /* ---------- main roof ---------- */
    const x0 = -W / 2 - 0.52;
    const x1 = W / 2 + 0.52;
    const peakY = F + H + RISE;
    const slope = (D / 2 + EAVE) / Math.cos(PITCH);
    ([1, -1] as const).forEach((dir) => {
      shingles(roof, r, x0, x1, [peakY, 0], PITCH, slope, dir);
      dark.add([0, peakY - (Math.sin(PITCH) * slope) / 2 - 0.02, (dir * Math.cos(PITCH) * slope) / 2], [x1 - x0 - 0.08, 0.06, slope], [dir * PITCH, 0, 0]);
      // barge boards and rafter ends
      [x0, x1].forEach((x) =>
        timber.add([x, peakY - (Math.sin(PITCH) * slope) / 2 - 0.02, (dir * Math.cos(PITCH) * slope) / 2], [0.09, 0.24, slope + 0.05], [dir * PITCH, 0, 0], '#7a5636')
      );
      for (let x = x0 + 0.4; x < x1; x += 0.56) {
        timber.add([x, peakY - Math.sin(PITCH) * (slope - 0.32) - 0.1, dir * Math.cos(PITCH) * (slope - 0.32)], [0.08, 0.12, 0.7], [dir * PITCH, 0, 0], '#6b4a30');
      }
    });
    for (let x = x0; x < x1; x += 0.36) {
      roof.add([x + 0.18, peakY + 0.075 - Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 0.05, 0], [0.38, 0.1, 0.27], [0, r.range(-0.04, 0.04), r.range(-0.02, 0.02)], r.pick(ROOF), 0.9);
    }

    /* ---------- foundation ---------- */
    const ring = (x: number, z: number, along: 'x' | 'z') => {
      const s = r.range(0.34, 0.5);
      for (let k = 0; k < 2; k += 1) {
        stone.add([x + r.range(-0.03, 0.03), 0.04 + k * 0.27, z + r.range(-0.03, 0.03)], along === 'x' ? [s, 0.27, 0.34] : [0.34, 0.27, s], [r.range(-0.05, 0.05), r.range(-0.08, 0.08), r.range(-0.05, 0.05)], '#ffffff', r.range(0.75, 1.15));
      }
      return s * 0.94;
    };
    [D / 2 + 0.02, -D / 2 - 0.02].forEach((z) => {
      for (let x = -W / 2; x < W / 2 + 0.1; ) x += ring(x, z, 'x');
    });
    [W / 2 + 0.02, -W / 2 - 0.02].forEach((x) => {
      for (let z = -D / 2; z < D / 2 + 0.1; ) z += ring(x, z, 'z');
    });

    /* ---------- chimney ---------- */
    const cx = CHIMNEY[0] - CABIN.x;
    const cz = CHIMNEY[2] - CABIN.z;
    dark.add([cx, F + H + 1.2, cz], [0.62, 3.2, 0.62]);
    for (let y = F + H - 0.2, j = 0; y < peakY + 0.86; y += 0.215, j += 1) {
      const turn = j % 2 ? 0.1 : -0.1;
      [-0.2, 0.2].forEach((o) => {
        [1, -1].forEach((s) => {
          stone.add([cx + o + turn * 0.6, y, cz + s * 0.34], [r.range(0.36, 0.44), 0.21, 0.16], [0, r.range(-0.06, 0.06), 0], '#ffffff', r.range(0.72, 1.12));
          stone.add([cx + s * 0.36, y, cz + o - turn * 0.6], [0.16, 0.21, r.range(0.36, 0.44)], [0, r.range(-0.06, 0.06), 0], '#ffffff', r.range(0.72, 1.12));
        });
      });
    }
    stone.add([cx, peakY + 0.93, cz], [1.02, 0.14, 1.02], [0, 0.03, 0], '#ffffff', 0.8);
    [-0.2, 0.2].forEach((o) => stone.add([cx + o, peakY + 1.08, cz], [0.24, 0.26, 0.24], [0, 0.2, 0], '#d98f6a', 0.9));

    /* ---------- windows and door ---------- */
    const frame = (o: Hole, z: number) => {
      const y = F + o.y;
      timber.add([o.x, y - 0.05, z + 0.09], [o.w + 0.36, 0.1, 0.3], [0, 0, 0], '#e2d3b4');
      timber.add([o.x, y + o.h + 0.07, z + 0.04], [o.w + 0.34, 0.16, 0.17], [0, 0, 0], '#e2d3b4');
      [-1, 1].forEach((s) => timber.add([o.x + s * (o.w / 2 + 0.06), y + o.h / 2, z + 0.04], [0.13, o.h, 0.15], [0, 0, 0], '#e2d3b4'));
    };
    frame(STUDY, D / 2);
    frame({ ...DOOR, h: DOOR.h }, D / 2);
    [-0.27, 0.27].forEach((x) => timber.add([STUDY.x + x, F + STUDY.y + STUDY.h / 2, D / 2], [0.055, STUDY.h, 0.06], [0, 0, 0], '#e2d3b4'));
    timber.add([STUDY.x, F + STUDY.y + STUDY.h * 0.64, D / 2], [STUDY.w, 0.05, 0.06], [0, 0, 0], '#e2d3b4');
    [-1, 1].forEach((s) => {
      const x = STUDY.x + s * (STUDY.w / 2 + 0.4);
      for (let k = -1; k <= 1; k += 1) paint.add([x + k * 0.155, F + STUDY.y + STUDY.h / 2, D / 2 + 0.09], [0.148, STUDY.h + 0.06, 0.045], [0, 0, 0], '#4d8580', r.range(0.85, 1.08));
      [0.24, 0.76].forEach((k) => paint.add([x, F + STUDY.y + STUDY.h * k, D / 2 + 0.125], [0.44, 0.09, 0.035], [0, 0, 0], '#437671'));
    });
    for (let k = -2; k <= 2; k += 1) paint.add([DOOR.x + k * 0.196, F + 0.96, D / 2 - 0.03], [0.19, 1.9, 0.07], [0, 0, 0], '#4d8580', r.range(0.8, 1.05));
    [0.35, 1.6].forEach((y) => paint.add([DOOR.x, F + y, D / 2 + 0.02], [0.94, 0.13, 0.04], [0, 0, 0], '#437671'));
    brass.add([DOOR.x + 0.36, F + 0.98, D / 2 + 0.06], 0.055);
    // side window
    [-0.5, 0.5].forEach((s) => timber.add([W / 2 + 0.05, F + 1.32, 0.1 + s * 1.02], [0.14, 1.05, 0.12], [0, 0, 0], '#e2d3b4'));
    [0.82, 1.83].forEach((y) => timber.add([W / 2 + 0.06, F + y, 0.1], [0.18, 0.1, 1.2], [0, 0, 0], '#e2d3b4'));
    timber.add([W / 2 + 0.02, F + 1.32, 0.1], [0.05, 0.95, 0.05], [0, 0, 0], '#e2d3b4');

    /* ---------- on the study sill: a lamp and the books in use ---------- */
    const sill = F + STUDY.y;
    [['#b4543a', 0.3], ['#2f6660', 0.27], ['#d3a24e', 0.29]].forEach(([c, w], i) =>
      paint.add([STUDY.x + 0.42, sill + 0.05 + i * 0.075, D / 2 - 0.2], [w as number, 0.07, 0.22], [0, i * 0.3, 0], c as string)
    );
    [0, 1, 2, 3].forEach((i) => paint.add([STUDY.x - 0.02 + i * 0.075, sill + 0.17, D / 2 - 0.24], [0.06, 0.3 - (i % 2) * 0.05, 0.2], [0, 0, i === 3 ? -0.16 : 0], ['#7d3a2c', '#e0c48e', '#39544f', '#a56a38'][i]));

    /* ---------- porch ---------- */
    const pz = D / 2;
    const px0 = -2.45;
    const px1 = 0.2;
    const depth = 1.45;
    for (let x = px0; x < px1; x += 0.2) timber.add([x + 0.1, F - 0.05, pz + depth / 2 + 0.03], [0.188, 0.07, depth], [0, 0, 0], '#b08a62', r.range(0.8, 1.08));
    timber.add([(px0 + px1) / 2, F - 0.17, pz + depth - 0.02], [px1 - px0 + 0.1, 0.17, 0.1], [0, 0, 0], '#7a5636');
    [px0 + 0.1, px1 - 0.1].forEach((x) => {
      timber.add([x, F + 0.98, pz + depth - 0.08], [0.13, 2.02, 0.13], [0, 0, 0], '#8a6440');
      timber.add([x, F + 1.76, pz + depth - 0.36], [0.08, 0.08, 0.72], [0.8, 0, 0], '#8a6440');
      stone.add([x, 0.12, pz + depth - 0.08], [0.34, 0.5, 0.34], [0, 0.2, 0]);
    });
    timber.add([(px0 + px1) / 2, F + 2.02, pz + depth - 0.08], [px1 - px0 + 0.3, 0.14, 0.14], [0, 0, 0], '#8a6440');
    const pitch2 = 0.36;
    const run = (depth + 0.3) / Math.cos(pitch2);
    const topY = F + 2.12 + Math.tan(pitch2) * depth;
    shingles(roof, r, px0 - 0.24, px1 + 0.24, [topY, pz - 0.02], pitch2, run, 1, 0.26);
    dark.add([(px0 + px1) / 2, topY - (Math.sin(pitch2) * run) / 2, pz + (Math.cos(pitch2) * run) / 2], [px1 - px0 + 0.4, 0.05, run], [pitch2, 0, 0]);
    // railing, open in front of the door
    [0.36, 0.82].forEach((y) => timber.add([px0 + 0.1, F + y, pz + depth / 2], [0.06, 0.06, depth - 0.1], [0, 0, 0], '#8a6440'));
    for (let k = 1; k < 6; k += 1) timber.add([px0 + 0.1, F + 0.42, pz + (k / 6) * depth], [0.045, 0.8, 0.045], [0, 0, 0], '#8a6440');
    [0.36, 0.82].forEach((y) => timber.add([-0.24, F + y, pz + depth - 0.08], [0.66, 0.06, 0.06], [0, 0, 0], '#8a6440'));
    [-0.42, -0.24, -0.06].forEach((x) => timber.add([x, F + 0.42, pz + depth - 0.08], [0.045, 0.8, 0.045], [0, 0, 0], '#8a6440'));
    // steps
    stone.add([DOOR.x, 0.22, pz + depth + 0.26], [1.3, 0.24, 0.46], [0, 0.02, 0]);
    stone.add([DOOR.x - 0.04, 0.06, pz + depth + 0.62], [1.5, 0.2, 0.5], [0, -0.03, 0]);

    /* ---------- a satchel left by the door, a slate to practise on ---------- */
    paint.add([-0.36, F + 0.2, pz + 0.26], [0.46, 0.36, 0.18], [-0.2, 0.15, 0], '#9a5a32');
    paint.add([-0.36, F + 0.29, pz + 0.37], [0.48, 0.2, 0.03], [-0.2, 0.15, 0], '#7f4626');
    brass.add([-0.35, F + 0.19, pz + 0.4], 0.028);

    return {
      wall, timber, roof, stone, dark, brass, paint,
      box: new THREE.BoxGeometry(),
      block: new RoundedBoxGeometry(1, 1, 1, 1, 0.14),
      ball: new THREE.SphereGeometry(1, 14, 10),
      wood: woodMaterial(0.35),
      tile: surfaceMaterial({ dark: '#8f8f8f', base: '#d6d6d6', light: '#ffffff', scale: [1.1, 0.7, 1.1], bump: 0.55, roughness: 0.78 }),
      painted: woodMaterial(0.05),
      masonry: surfaceMaterial({ dark: '#5b554c', base: '#a29380', light: '#c4b396', scale: [0.9, 0.9, 0.9], moss: 0.18, bump: 1 }),
      shade: new THREE.MeshStandardMaterial({ color: '#2a1d15', roughness: 1 }),
      metal: new THREE.MeshStandardMaterial({ color: '#d9a55a', roughness: 0.32, metalness: 0.85 }),
    };
  }, []);

  useEffect(
    () => () => {
      [built.box, built.block, built.ball].forEach((g) => g.dispose());
      [built.wood, built.tile, built.painted, built.masonry, built.shade, built.metal].forEach((m) => m.dispose());
    },
    [built]
  );

  useFrame(() => {
    const t = worldTime.value;
    const f = 1 + Math.sin(t * 6.1) * Math.sin(t * 2.7) * 0.05 + Math.sin(t * 11.3) * 0.02;
    glow.current?.color.setRGB(1.75 * f, 1.42 * f, 1.02 * f);
  });

  const sx = -3.15;
  const sz = 1.0;
  return (
    <group position={[CABIN.x, base, CABIN.z]}>
      <Batch parts={built.wall} geometry={built.box} material={built.wood} />
      <Batch parts={built.timber} geometry={built.box} material={built.wood} />
      <Batch parts={built.paint} geometry={built.box} material={built.painted} />
      <Batch parts={built.roof} geometry={built.box} material={built.tile} />
      <Batch parts={built.stone} geometry={built.block} material={built.masonry} />
      <Batch parts={built.dark} geometry={built.box} material={built.shade} />
      <Batch parts={built.brass} geometry={built.ball} material={built.metal} />

      {/* the lit study behind the glass */}
      <mesh position={[STUDY.x, F + STUDY.y + STUDY.h / 2, D / 2 - 0.42]}>
        <planeGeometry args={[STUDY.w + 0.5, STUDY.h + 0.4]} />
        <meshBasicMaterial ref={glow} map={studyTexture()} />
      </mesh>
      <mesh position={[W / 2 - 0.02, F + 1.32, 0.1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.92, 0.96]} />
        <meshBasicMaterial color={new THREE.Color(1.5, 0.86, 0.4)} />
      </mesh>
      <mesh position={[STUDY.x, F + STUDY.y + STUDY.h / 2, D / 2 - 0.01]}>
        <planeGeometry args={[STUDY.w, STUDY.h]} />
        <meshStandardMaterial color="#2c3a3a" transparent opacity={0.16} roughness={0.08} metalness={0.4} />
      </mesh>
      <Lamp island={0} at={[CABIN.x + STUDY.x - 0.1, base + F + 1.25, CABIN.z + D / 2 + 0.75]} colour="#ffb765" power={9} distance={6} seed={1} />

      {/* slate on an easel */}
      <group position={[sx, height(CABIN.x + sx, CABIN.z + sz + 1.4) - base, sz + 1.4]} rotation={[0, 0.42, 0]}>
        <group rotation={[-0.2, 0, 0]} position={[0, 0, 0]}>
          <mesh position={[0, 0.98, 0]} castShadow>
            <boxGeometry args={[1.06, 0.8, 0.05]} />
            <meshStandardMaterial color="#7a5535" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.98, 0.03]}>
            <planeGeometry args={[0.94, 0.68]} />
            <meshStandardMaterial map={chalkTexture()} roughness={0.95} />
          </mesh>
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, 0.66, -0.04]} castShadow>
              <boxGeometry args={[0.055, 1.5, 0.05]} />
              <meshStandardMaterial color="#8a6440" roughness={0.85} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 0.6, -0.62]} rotation={[0.38, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 1.4, 0.05]} />
          <meshStandardMaterial color="#8a6440" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}
