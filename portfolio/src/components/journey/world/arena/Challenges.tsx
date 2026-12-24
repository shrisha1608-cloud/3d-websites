import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cascade, Panel, useLife, useNear, type IslandProps } from '../kit/bits';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { codeScreen, drawn, networkScreen, MONO, SANS, SERIF } from '../kit/screens';
import { useShared } from '../kit/shared';
import { HitArea, Landmark } from '../Landmark';
import { trailOn } from '../layout';
import type { Vec3 } from '../places';

const I = 5;
const trail = trailOn(I);
const CZ = -1;
const zones: Zone[] = [
  { x: 0, z: CZ, r: 6.2, shade: true },
  { x: 0, z: CZ - 3, r: 7.6, shade: true },
  { x: 8.6, z: 1.6, r: 2 },
  { x: -8.9, z: 2.6, hx: 1.5, hz: 1.1, turn: 0.5, shade: true },
];
const land = makeLand({ index: I, seed: 6, zones, hills: [[-9.6, 6.6, 0.5, 1.8], [7, 8.4, 0.5, 2]], roll: 0.22, lobes: [0.05, 3], depth: 1.4, ledge: 1.5, crag: 1.2, spur: 0.9 });
const TINT = { grassA: '0.060, 0.082, 0.026', grassB: '0.145, 0.150, 0.046', dry: '0.250, 0.200, 0.085', earthA: '0.185, 0.118, 0.072', earthB: '0.335, 0.228, 0.145', rock: '1.18, 0.95, 0.78' };
const STEEL = '#3a4246';
const FLAGS = ['#cf6e47', '#2f7a72', '#e0ad55', '#8c4a3a', '#5d8a86'] as const;

/* ---------- The arena: curved seating, truss, bunting ---------- */
function arena() {
  const k = new Kit(601);
  const f = k.fine;
  // timber floor in rings of boards
  k.cyl('masonry', [0, -0.2, CZ], 6.1, 0.38, '#e6cfb2');
  for (let ring = 0; ring < 5; ring += 1) {
    const rad = 0.7 + ring * 1.15;
    const n = Math.round(rad * 6.283 / 0.62);
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * 6.283;
      k.box('wood', [Math.sin(a) * rad, 0.2, CZ + Math.cos(a) * rad], [(rad * 6.283) / n - 0.02, 0.05, 1.13], '#a48b70', [0, a, 0], k.r.range(0.82, 1.1));
    }
  }
  f.halo(0, 0.235, CZ, 5.92, new THREE.Color(2.4, 1.3, 0.5));
  // seating behind and to both sides
  for (let t = 0; t < 4; t += 1) {
    const rad = 7 + t * 0.95;
    const n = 22 + t * 3;
    for (let i = 0; i < n; i += 1) {
      const a = Math.PI + ((i + 0.5) / n - 0.5) * 3.0;
      if (Math.abs(a - Math.PI) < 0.09 && t < 4) continue;
      const w = (rad * 3) / n;
      k.within(Math.sin(a) * rad, 0, CZ + Math.cos(a) * rad, a + Math.PI, () => {
        k.on('masonry', [0, -0.1, 0], [w + 0.03, 0.55 + t * 0.52, 0.98], '#e6cfb2', [0, 0, 0], 0.85 + ((i * 7 + t) % 5) * 0.05);
        k.box('wood', [0, 0.48 + t * 0.52, 0.12], [w - 0.03, 0.07, 0.56], '#b07f52', [0, 0, 0], k.r.range(0.85, 1.08));
        if ((i * 5 + t * 3) % 9 === 0) k.put('plain', 'block', [0, 0.57 + t * 0.52, 0.12], [0.42, 0.1, 0.4], FLAGS[(i + t) % 5]);
      });
    }
  }
  // aisle steps up the middle
  for (let s = 0; s < 8; s += 1) k.on('concrete', [0, -0.05, CZ - 6.7 - s * 0.47], [1.1, 0.26 + s * 0.26, 0.48], '#e8dccb');

  // truss across the back
  const y = 6.3;
  const z = CZ - 5.6;
  [-5.6, 5.6].forEach((x) => {
    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([a, b]) => k.bar('metal', [x + a, 0, z + b], [x + a, y + 0.4, z + b], 0.06, STEEL, 0.06, 'pole'));
    for (let i = 0; i < 9; i += 1) k.bar('metal', [x - 0.22, i * 0.72, z + 0.22], [x + 0.22, (i + 1) * 0.72, z + 0.22], 0.035, STEEL, 0.035, 'pole');
  });
  [[0, 0], [0, 0.44], [0.44, 0]].forEach(([dy, dz]) => k.bar('metal', [-5.9, y + dy, z + dz], [5.9, y + dy, z + dz], 0.06, STEEL, 0.06, 'pole'));
  for (let i = 0; i < 24; i += 1) k.bar('metal', [-5.8 + i * 0.483, y + (i % 2) * 0.44, z], [-5.8 + (i + 1) * 0.483, y + ((i + 1) % 2) * 0.44, z], 0.032, STEEL, 0.032, 'pole');
  [-4.4, -2.9, 2.9, 4.4].forEach((x) => {
    k.put('plain', 'cyl', [x, y - 0.28, z + 0.3], [0.17, 0.4, 0.17], '#1d2224', [0.7, 0, 0]);
    f.put('glow', 'cyl', [x, y - 0.43, z + 0.43], [0.14, 0.02, 0.14], new THREE.Color(4, 2.9, 1.7), [0.7, 0, 0]);
  });
  k.box('plain', [0, 5.1, z + 0.2], [5.3, 1.75, 0.2], '#15191b');
  [-2, 2].forEach((x) => k.bar('metal', [x, 5.9, z + 0.2], [x, y, z + 0.1], 0.04, STEEL, 0.04, 'pole'));

  // masts for the bunting
  MASTS.forEach(([x, z2, h]) => {
    k.cyl('metal', [x, 0, z2], 0.06, h, '#7b6a58', 'pole');
    k.put('brass', 'bead', [x, h, z2], 0.12);
  });

  // trail in sandy slabs with the odd coloured one
  trail.forEach((p, i) => {
    const y0 = land.height(p.x, p.z);
    for (let c = -1; c <= 1; c += 1) f.put('flag', 'slab', [p.x + k.r.range(-0.08, 0.08), y0 + 0.02, p.z + c * 0.55 + k.r.range(-0.08, 0.08)], [k.r.range(0.42, 0.56), 0.09, k.r.range(0.34, 0.44)], (i * 3 + c) % 7 === 0 ? '#e8b48c' : '#f3e4cd', [0, k.r.range(0, 6), 0]);
  });

  // a kitchen cart: long nights need tea
  k.within(-8.9, 0, 2.6, 0.5, () => {
    k.on('wood', [0, 0.35, 0], [2.1, 0.75, 1], '#8a5a3a');
    k.on('wood', [0, 1.1, 0], [2.3, 0.08, 1.2], '#c39a6b');
    [-0.75, 0.75].forEach((x) => [-0.52, 0.52].forEach((zz) => k.put('wood', 'cyl', [x, 0.32, zz], [0.32, 0.08, 0.32], '#5c4029', [Math.PI / 2, 0, 0])));
    [-1, 1].forEach((x) => k.on('wood', [x, 1.1, -0.45], [0.07, 1.35, 0.07], '#6b4a30'));
    [-1, 1].forEach((x) => k.on('wood', [x, 1.1, 0.45], [0.07, 1.15, 0.07], '#6b4a30'));
    for (let i = 0; i < 9; i += 1) k.box('plain', [-1.04 + i * 0.26, 2.38, 0], [0.255, 0.04, 1.35], i % 2 ? '#f3e8d2' : '#2f7a72', [0.2, 0, 0]);
    k.cyl('metal', [-0.5, 1.18, -0.1], 0.2, 0.42, '#b9bfbd');
    for (let i = 0; i < 7; i += 1) f.cyl('plain', [0 + (i % 4) * 0.2, 1.18, -0.1 + Math.floor(i / 4) * 0.22], 0.055, 0.1, FLAGS[i % 5]);
  });
  return k;
}
const MASTS: [number, number, number][] = [[-9.2, -4.6, 6.4], [9.2, -4.6, 6.4], [-6.6, 4.4, 4.6], [6.3, 4.9, 4.6]];

function Bunting({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const flags = useRef<THREE.InstancedMesh>(null);
  const tri = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1], 3));
    return g;
  }, []);
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 }), []);
  useEffect(() => () => {
    tri.dispose();
    cloth.dispose();
  }, [tri, cloth]);
  const { spots, cords } = useMemo(() => {
    const out: { p: THREE.Vector3; yaw: number }[] = [];
    const k = new Kit(611);
    const run = (a: Vec3, b: Vec3, sag: number) => {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2), new THREE.Vector3(...b));
      const n = Math.round(c.getLength() / 0.46);
      const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
      for (let i = 0; i < n; i += 1) {
        const p = c.getPoint(i / n);
        const q = c.getPoint((i + 1) / n);
        k.bar('plain', p.toArray() as Vec3, q.toArray() as Vec3, 0.014, '#3a2f28', 0.014, 'pole');
        if (i) out.push({ p, yaw });
      }
    };
    const top = MASTS.map(([x, z, h]): Vec3 => [x, h - 0.1, z]);
    run(top[0], [-5.6, 6.6, CZ - 5.6], 0.7);
    run([5.6, 6.6, CZ - 5.6], top[1], 0.7);
    run(top[0], top[2], 1.2);
    run(top[1], top[3], 1.2);
    return { spots: out, cords: k };
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const pose = (t: number) => {
    spots.forEach((s, i) => {
      d.position.copy(s.p);
      d.rotation.set(Math.sin(t * 2.3 - s.p.x * 0.7 + s.p.z * 0.5) * 0.4 + 0.12, s.yaw, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      flags.current?.setMatrixAt(i, d.matrix);
    });
    if (flags.current) flags.current.instanceMatrix.needsUpdate = true;
  };
  useEffect(() => {
    const c = new THREE.Color();
    spots.forEach((_, i) => flags.current?.setColorAt(i, c.set(FLAGS[i % 5])));
    pose(0);
    flags.current?.computeBoundingSphere();
  });
  useLife(near, pose);
  return (
    <>
      <Build kit={cords} fine />
      <instancedMesh ref={flags} args={[tri, cloth, spots.length]} castShadow />
      <mesh geometry={shape.bead} material={mat.glow} visible={false} />
    </>
  );
}

/** Counts down, second by second */
function Countdown({ near }: { near: boolean }) {
  const { map, paint } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 200;
    const g = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const draw = (left: number) => {
      const two = (n: number) => String(n).padStart(2, '0');
      g.fillStyle = '#121617';
      g.fillRect(0, 0, 640, 200);
      g.textAlign = 'center';
      g.fillStyle = '#93aba8';
      g.font = `600 32px ${SANS}`;
      g.fillText('Time left to build', 320, 46);
      g.fillStyle = '#ffb469';
      g.font = `700 126px ${MONO}`;
      g.fillText(`${two(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`, 320, 168);
      t.needsUpdate = true;
    };
    return { map: t, paint: draw };
  }, []);
  const shown = useRef(-1);
  useEffect(() => {
    paint(5025);
    return () => map.dispose();
  }, [paint, map]);
  useLife(near, (t) => {
    const left = 5025 - (Math.floor(t) % 5025);
    if (left === shown.current) return;
    shown.current = left;
    paint(left);
  });
  return <Panel map={map} at={[0, 5.1, CZ - 5.29]} size={[5.1, 1.58]} glow={1.25} />;
}

/* ---------- Team tables: laptops, cables, and something half built on each ---------- */
const TABLES: { x: number; z: number; turn: number; top: string }[] = [
  { x: -3.9, z: -0.6, turn: 0.55, top: '#c79d6d' },
  { x: -1.75, z: 2.6, turn: 0.25, top: '#b98e60' },
  { x: 2, z: 2.4, turn: -0.28, top: '#c79d6d' },
  { x: 4.1, z: -0.8, turn: -0.55, top: '#b98e60' },
  { x: 0, z: -2.7, turn: 0, top: '#c39a6b' },
];
function Teams({ near }: { near: boolean }) {
  const drone = useRef<THREE.Group>(null);
  const rotors = useRef<(THREE.Mesh | null)[]>([]);
  const arm = useRef<THREE.Group>(null);
  const fore = useRef<THREE.Group>(null);
  const rover = useRef<THREE.Group>(null);
  const leds = useRef<THREE.InstancedMesh>(null);
  const { shape, mat } = useShared();
  const screens = useMemo((): { at: Vec3; turn: Vec3; kind: number }[] => {
    const out: { at: Vec3; turn: Vec3; kind: number }[] = [];
    TABLES.forEach((t, n) =>
      [-0.62, 0.62].forEach((x, i) => {
        const c = Math.cos(t.turn);
        const s = Math.sin(t.turn);
        const lx = x;
        const lz = -0.187;
        out.push({ at: [t.x + lx * c + lz * s, 1.36, t.z - lx * s + lz * c], turn: [0, t.turn, 0], kind: (n + i) % 3 });
      })
    );
    return out;
  }, []);
  const kits = useMemo(() => {
    const k = new Kit(621);
    const f = k.fine;
    TABLES.forEach((t, n) =>
      k.within(t.x, 0.22, t.z, t.turn, () => {
        k.box('wood', [0, 0.82, 0.12], [2.5, 0.08, 1.25], t.top);
        [-1.05, 1.05].forEach((x) => {
          k.bar('metal', [x, 0, -0.42], [x, 0.8, 0.02], 0.06, STEEL);
          k.bar('metal', [x, 0, 0.66], [x, 0.8, 0.22], 0.06, STEEL);
        });
        // laptops face the viewer's side of the arena
        [-0.62, 0.62].forEach((x) => {
          k.box('metal', [x, 0.875, 0.02], [0.68, 0.03, 0.46], '#aab1b0');
          k.box('metal', [x, 1.13, -0.21], [0.7, 0.48, 0.035], '#8e9796');
          f.box('plain', [x, 0.893, 0.06], [0.56, 0.006, 0.24], '#2a3032');
        });
        // stools
        for (let i = 0; i < 3; i += 1) {
          const x = -0.8 + i * 0.8;
          k.cyl('wood', [x, 0.44, 1.02], 0.21, 0.07, FLAGS[(i + n) % 5]);
          [0, 2.1, 4.2].forEach((a) => f.bar('metal', [x + Math.cos(a) * 0.09, 0.44, 1.02 + Math.sin(a) * 0.09], [x + Math.cos(a) * 0.2, 0, 1.02 + Math.sin(a) * 0.2], 0.028, STEEL, 0.028, 'pole'));
        }
        // clutter: notes, cups, wires, a lamp
        for (let i = 0; i < 5; i += 1) f.box('plain', [k.r.range(-1.1, 1.1), 0.868, k.r.range(0.32, 0.66)], [0.17, 0.008, 0.17], k.r.pick(['#ffe08a', '#ffc2a0', '#bfe3d8', '#f6efdc']), [0, k.r.range(-0.6, 0.6), 0]);
        f.cyl('plain', [1.08, 0.86, 0.36], 0.055, 0.12, FLAGS[n]);
        f.bar('plain', [-0.3, 0.875, 0.3], [0.3, 0.875, 0.5], 0.018, FLAGS[(n + 2) % 5], 0.018, 'pole');
        f.bar('metal', [-1.15, 0.86, -0.38], [-1.08, 1.5, -0.32], 0.028, STEEL, 0.028, 'pole');
        f.put('plain', 'cone', [-1, 1.5, -0.24], [0.14, 0.16, 0.14], '#e0ad55', [0.5, 0, -0.2]);
        f.put('glow', 'bead', [-0.97, 1.43, -0.2], 0.055, new THREE.Color(3.6, 2.1, 0.9));
        // power strip and a pennant with the team's colour
        k.cyl('metal', [1.18, 0.86, -0.4], 0.02, 0.95, '#7b6a58', 'pole');
        k.box('plain', [1.36, 1.66, -0.4], [0.36, 0.24, 0.015], FLAGS[n]);
      })
    );
    // sensor tower on the front-left table
    k.within(TABLES[1].x, 0.22, TABLES[1].z, TABLES[1].turn, () => {
      k.box('plain', [0, 0.89, 0.42], [0.5, 0.05, 0.34], '#1f5c4a');
      f.box('plain', [-0.1, 0.93, 0.4], [0.14, 0.03, 0.14], '#1a1d1e');
      f.box('metal', [0.14, 0.94, 0.46], [0.08, 0.05, 0.12], '#c9ccc6');
      f.bar('metal', [0.2, 0.92, 0.3], [0.2, 1.42, 0.3], 0.02, '#c9ccc6', 0.02, 'pole');
      k.box('gloss', [-0.02, 1.02, 0.62], [0.5, 0.02, 0.3], '#1d3550', [0.4, 0, 0]);
    });
    return k;
  }, []);
  const droneKit = useMemo(() => {
    const k = new Kit(631);
    k.put('plain', 'block', [0, 0, 0], [0.34, 0.12, 0.34], '#e7e2d6');
    k.put('plain', 'block', [0, 0.08, 0], [0.2, 0.08, 0.24], '#cf6e47');
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => {
      k.bar('metal', [0, 0, 0], [a * 0.36, 0.03, b * 0.36], 0.035, STEEL, 0.035, 'pole');
      k.cyl('plain', [a * 0.36, 0, b * 0.36], 0.05, 0.1, '#1d2224');
      k.put('plain', 'ring', [a * 0.36, 0.09, b * 0.36], 0.21, '#d8d2c4', [Math.PI / 2, 0, 0]);
    });
    k.put('glow', 'bead', [0, -0.03, 0.18], 0.035, new THREE.Color(0.5, 2.6, 2.1));
    return k;
  }, []);
  const roverKit = useMemo(() => {
    const k = new Kit(632);
    k.put('plain', 'block', [0, 0.16, 0], [0.24, 0.12, 0.38], '#e0ad55');
    k.box('plain', [0, 0.25, -0.04], [0.16, 0.07, 0.18], '#2a3032');
    k.cyl('metal', [0, 0.26, 0.1], 0.014, 0.2, STEEL, 'pole');
    k.put('plain', 'block', [0, 0.47, 0.1], [0.12, 0.07, 0.08], '#e7e2d6');
    [-0.14, 0.14].forEach((x) => [-0.13, 0, 0.13].forEach((z) => k.put('plain', 'cyl', [x, 0.075, z], [0.07, 0.05, 0.07], '#1d2224', [0, 0, Math.PI / 2])));
    return k;
  }, []);
  const [armBase, armUpper, armFore] = useMemo(() => {
    const a = new Kit(633);
    a.cyl('plain', [0, 0, 0], 0.16, 0.1, '#2a3032');
    a.cyl('plain', [0, 0.1, 0], 0.1, 0.12, '#cf6e47');
    const b = new Kit(634);
    b.on('plain', [0, 0, 0], [0.09, 0.46, 0.11], '#cf6e47');
    b.put('plain', 'ball', [0, 0.46, 0], 0.075, '#2a3032');
    const c = new Kit(635);
    c.on('plain', [0, 0, 0], [0.07, 0.36, 0.09], '#e7e2d6');
    [-0.05, 0.05].forEach((x) => c.on('metal', [x, 0.36, 0], [0.02, 0.12, 0.04], STEEL));
    return [a, b, c];
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useLife(near, (t) => {
    if (drone.current) {
      drone.current.position.set(4.1 + Math.sin(t * 0.5) * 0.45, 2.35 + Math.sin(t * 1.3) * 0.14, -0.5 + Math.cos(t * 0.37) * 0.35);
      drone.current.rotation.set(Math.sin(t * 0.9) * 0.07, t * 0.22, Math.cos(t * 0.8) * 0.07);
    }
    rotors.current.forEach((m, i) => m && (m.rotation.z = t * 34 * (i % 2 ? 1 : -1)));
    if (arm.current) arm.current.rotation.set(0, Math.sin(t * 0.55) * 0.9, -0.35 + Math.sin(t * 0.8) * 0.3);
    if (fore.current) fore.current.rotation.z = -1.1 + Math.sin(t * 0.8 + 1) * 0.5;
    if (rover.current) {
      const a = t * 0.5;
      rover.current.position.set(Math.cos(a) * 1.55, 0.23, CZ + 1.35 + Math.sin(a) * 0.95);
      rover.current.rotation.y = Math.atan2(-Math.sin(a) * 1.55, Math.cos(a) * 0.95);
    }
    for (let i = 0; i < 6; i += 1) {
      const s = TABLES[1];
      const lx = -0.2 + i * 0.075;
      const cs = Math.cos(s.turn);
      const sn = Math.sin(s.turn);
      d.position.set(s.x + lx * cs + 0.54 * sn, 1.15, s.z - lx * sn + 0.54 * cs);
      d.scale.setScalar(0.018);
      d.updateMatrix();
      leds.current?.setMatrixAt(i, d.matrix);
      const on = Math.floor(t * 4) % 6 === i ? 1 : 0.1;
      leds.current?.setColorAt(i, c.setRGB(0.6 * on, 3 * on, 1.4 * on));
    }
    if (leds.current) {
      leds.current.instanceMatrix.needsUpdate = true;
      if (leds.current.instanceColor) leds.current.instanceColor.needsUpdate = true;
    }
  });
  const maps = [codeScreen(), networkScreen(), codeScreen()];
  return (
    <Landmark id="challenges-team">
      <HitArea size={[10.4, 1.9, 8]} />
      <group position={[0, 0, -CZ]}>
        <group position={[0, 0, 0]}>
          <Build kit={kits} />
          <Build kit={kits.fine} fine />
          {screens.map((s, i) => (
            <Panel key={i} map={maps[s.kind]} at={s.at} size={[0.64, 0.42]} turn={s.turn} glow={1.35} />
          ))}
          <instancedMesh ref={leds} args={[shape.bead, mat.glow, 6]} frustumCulled={false} />
          <group ref={drone} position={[4.1, 2.35, -0.5]}>
            <Build kit={droneKit} />
            {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => (
              <mesh key={i} ref={(m) => (rotors.current[i] = m)} position={[a * 0.36, 0.1, b * 0.36]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.38, 0.035]} />
                <meshStandardMaterial color="#2a3032" side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
          <group ref={rover}>
            <Build kit={roverKit} />
          </group>
          <group position={[0, 1.08, -2.3]}>
            <Build kit={armBase} />
            <group ref={arm} position={[0, 0.2, 0]}>
              <Build kit={armUpper} />
              <group ref={fore} position={[0, 0.46, 0]}>
                <Build kit={armFore} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </Landmark>
  );
}

/** The results board: it stays empty until there are real results to put on it. */
function Results() {
  const kit = useMemo(() => {
    const k = new Kit(641);
    const f = k.fine;
    k.cyl('masonry', [0, -0.12, 0], 1.95, 0.28, '#e6cfb2');
    [-1.25, 1.25].forEach((x) => {
      k.on('wood', [x, 0.1, -0.7], [0.16, 4, 0.16], '#6b4a30');
      k.bar('wood', [x, 0.15, -1.35], [x, 2.4, -0.75], 0.1, '#6b4a30');
    });
    k.box('wood', [0, 2.85, -0.62], [2.75, 2.2, 0.1], '#4b3527');
    k.box('wood', [0, 4.05, -0.6], [3.1, 0.14, 0.5], '#8a6440', [0.2, 0, 0]);
    // podium in front
    [[0, 0.95, '#d9b27c'], [-0.78, 0.65, '#c9a06c'], [0.78, 0.45, '#b98e60']].forEach(([x, h, c]) => {
      k.on('wood', [x as number, 0.14, 0.2], [0.76, h as number, 0.72], c as string);
    });
    f.put('brass', 'taper', [0, 1.26, 0.2], [0.11, 0.1, 0.11]);
    f.cyl('brass', [0, 1.3, 0.2], 0.03, 0.18);
    f.put('brass', 'half', [0, 1.62, 0.2], [0.2, 0.2, 0.2], '#ffffff', [Math.PI, 0, 0]);
    f.box('glow', [0, 3.93, -0.42], [2.5, 0.03, 0.05], new THREE.Color(3, 1.9, 0.9));
    return k;
  }, []);
  const map = useMemo(
    () =>
      drawn('results', 520, 400, (g) => {
        g.fillStyle = '#1d3032';
        g.fillRect(0, 0, 520, 400);
        g.fillStyle = '#f3ead6';
        g.font = `600 54px ${SERIF}`;
        g.textAlign = 'center';
        g.fillText('Hackathons', 260, 68);
        g.strokeStyle = 'rgba(243,234,214,0.4)';
        g.lineWidth = 3;
        g.setLineDash([12, 9]);
        [0, 1, 2].forEach((i) => g.strokeRect(40, 104 + i * 94, 440, 74));
      }),
    []
  );
  return (
    <Landmark id="challenges-results">
      <group rotation={[0, -0.32, 0]}>
        <Build kit={kit} />
        <Build kit={kit.fine} fine />
        <Panel map={map} at={[0, 2.85, -0.56]} size={[2.6, 2]} />
      </group>
    </Landmark>
  );
}

const TREES: TreeSpot[] = [
  { x: -11, z: -1.2, s: 0.78, shape: 1, tint: '#a59a48' },
  { x: 11.2, z: -2, s: 0.8, shape: 0, tint: '#b09a4a' },
  { x: -10.4, z: 6, s: 0.62, shape: 2, tint: '#9a9a48' },
  { x: 10, z: 6.4, s: 0.66, shape: 1, tint: '#a8a04c' },
];
const BUSHES: [number, number, number][] = [
  [-7.4, 5.4, 0.5], [7.4, 5.4, 0.45], [-4, 9.4, 0.55], [4.6, 9.6, 0.5], [0.4, 10.8, 0.45], [-11.4, 2.6, 0.45], [11.4, 1.2, 0.42], [-7.4, 8, 0.42],
];

/** 06 Challenges: an open-air arena mid-hackathon. */
export const Challenges = memo(function Challenges({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root);
  const ring = useMemo(arena, []);
  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[-5.8, 8.8, 0.6], [6.4, 8.2, 0.5], [-11.6, 4.4, 0.55], [2.4, 10.4, 0.42], [11.4, 4, 0.5]]} falls={[2.2]} vines={36} />
      <Cascade land={land} angle={2.2} width={0.38} near={near} from={1.1} />
      {stage > 1 && (
        <>
          <Build kit={ring} />
          <group visible={near}>
            <Build kit={ring.fine} fine />
          </group>
          <Countdown near={near} />
          <Teams near={near} />
          <Results />
          <Bunting near={near} />
          <Lamp island={I} at={[0, 3.6, 0.6]} colour="#ffc88c" power={16} distance={10} order={0} steady />
          <Lamp island={I} at={[-3.9, 2, 0.6]} colour="#ffb765" power={6} distance={6} order={1} steady />
          <Lamp island={I} at={[4.1, 2, 0.4]} colour="#ffb765" power={6} distance={6} order={2} steady />
          <Lamp island={I} at={[8.2, 3.6, 2.4]} colour="#ffd0a0" power={7} distance={6} order={3} steady />
          <Lamp island={I} at={[0, 2.2, -5]} colour="#ffc88c" power={8} distance={7} order={4} steady />
        </>
      )}
      {stage > 2 && (
        <Plants land={land} near={near} trees={TREES} bushes={BUSHES} bushTints={['#8f9a48', '#a5a04c', '#7f8f44']} grass={7600} tall={1.05} greens={['#6d7a2e', '#808432', '#938c38', '#5f7029', '#b09c50']}
          flowers={[[-6.2, 6.6, 1.1, ['#ffd98a', '#f2a37e']], [5.6, 7, 1.1, ['#e8765a', '#ffcf9a']], [0, 9.2, 1.4, ['#ffd98a', '#fff3dc']], [-9.6, 8, 0.7, ['#f2a37e']]]} />
      )}
    </group>
  );
});
