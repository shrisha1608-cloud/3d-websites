import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Batch, Parts } from '../kit/Batch';
import { Cascade, Panel, stripGeometry, useLife, useNear, type IslandProps } from '../kit/bits';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { lettering } from '../kit/letters';
import { Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { sign, SERIF } from '../kit/screens';
import { useShared } from '../kit/shared';
import { Landmark } from '../Landmark';
import { trailOn } from '../layout';
import type { Vec3 } from '../places';

const I = 1;
/** Centre line of the gate */
const GX = -1.2;
const GZ = 1.2;
const road = trailOn(I).map((p): [number, number] => [p.x, p.z]);
road.unshift([road[0][0] - 1.3, road[0][1] + 0.75]);
const last = road[road.length - 1];
road.push([last[0] + 1.2, last[1] - 0.75]);
const ROAD = stripGeometry(road, 3.5, 0.05);
const LANES: [number, number][][] = [
  [[GX - 3.6, 5.2], [GX - 3.6, 2.5], [GX - 3.6, -1.2]],
  [[GX + 3.4, 4.7], [GX + 3.4, 2.5], [GX + 3.4, -1.2]],
  [[GX + 3.4, -1.4], [5.4, -4.6], [9.4, -6.3]],
];

const zones: Zone[] = [
  { pts: road, w: 2.1 },
  { x: GX, z: GZ, hx: 7.9, hz: 2.1, shade: false },
  { x: GX, z: -2.6, hx: 6.6, hz: 2.6 },
  { x: -1.4, z: -7.9, hx: 6.4, hz: 1.9, shade: true },
  { x: -9.5, z: -2.4, r: 1.9 },
  { x: 8.6, z: -1.7, r: 1.9 },
  { pts: LANES[2], w: 1.5 },
  { x: 8.7, z: -6.3, hx: 2.6, hz: 1, shade: true },
  { x: GX, z: 3.6, hx: 1.6, hz: 1.2, lawn: true },
];
const land = makeLand({ index: I, seed: 2, zones, hills: [[-10.5, -6.5, 0.8, 2.2], [3.5, 9.2, 0.35, 2.4]], roll: 0.14, lobes: [0.03, 4], depth: 1.25, ledge: 1.7, crag: 0.7, spur: 0.3 });
const TINT = { grassA: '0.036, 0.086, 0.022', grassB: '0.090, 0.158, 0.038', earthA: '0.150, 0.086, 0.052', earthB: '0.270, 0.160, 0.098', rock: '1.06, 0.98, 0.90' };

const LIGHT = '#eceae3';
const DARK = '#2b2f33';

/** The entrance: two leaning concrete frames with dark roofs and an open gap between. */
function gate() {
  const main = new Kit(21);
  const fine = main.fine;
  const frame = (s: 1 | -1) => {
    const base = GX + s * 1.25;
    const top = GX + s * 2.15;
    const out = GX + s * (s > 0 ? 7.1 : 7.3);
    const H = 7.3;
    const low = s > 0 ? 2.75 : 3.05;
    [1.55, -1.55].forEach((z) => {
      main.bar('concrete', [base, -0.1, GZ + z], [top, H, GZ + z], 0.62, LIGHT, 0.5);
      main.bar('concrete', [top - s * 0.2, H - 0.22, GZ + z], [out, low, GZ + z], 0.66, LIGHT, 0.5);
      main.on('concrete', [out - s * 0.12, 0, GZ + z], [0.6, low + 0.1, 0.5], LIGHT);
    });
    main.box('concrete', [out - s * 0.1, low - 0.05, GZ], [0.55, 0.55, 3.6], LIGHT);
    main.box('concrete', [top - s * 0.05, H - 0.12, GZ], [0.5, 0.42, 3.1], LIGHT);
    // roof: a dark deck low down, open ribs near the peak
    const slope = Math.atan((low - H + 0.22) / (out - top));
    const at = (k: number, lift: number): Vec3 => [top + (out - top) * k, H - 0.22 + (low - H + 0.22) * k + lift, GZ];
    const len = Math.hypot(out - top, H - low);
    main.box('metal', at(0.645, 0.06), [len * 0.7, 0.14, 2.75], '#3a4046', [0, 0, slope]);
    main.box('plain', at(0.645, -0.1), [len * 0.7, 0.1, 2.72], '#24282b', [0, 0, slope]);
    for (let k = 0; k < 9; k += 1) main.box('metal', at(0.32 + k * 0.08, 0.17), [0.06, 0.07, 2.75], '#4a5158', [0, 0, slope]);
    for (let k = 0; k < 5; k += 1) main.box('concrete', at(0.055 + k * 0.055, 0), [0.13, 0.34, 2.8], LIGHT, [0, 0, slope]);
    for (let k = 0; k < 4; k += 1) fine.box('glow', at(0.42 + k * 0.14, -0.17), [0.34, 0.03, 0.34], new THREE.Color(2.2, 1.7, 1.1), [0, 0, slope]);

    // guard cabin under the low end
    const cx = out - s * 1.35;
    main.on('plain', [cx, 0, GZ - 0.1], [1.9, 0.75, 2.2], DARK);
    main.on('plain', [cx, 2.05, GZ - 0.1], [2, 0.22, 2.3], DARK);
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => main.on('plain', [cx + a * 0.9, 0.7, GZ - 0.1 + b * 1.05], [0.12, 1.4, 0.12], DARK)));
    fine.on('glow', [cx, 0.78, GZ - 0.3], [1.5, 1.2, 1.3], new THREE.Color(0.62, 0.3, 0.1));
    main.on('glass', [cx, 0.75, GZ - 0.1], [1.82, 1.3, 2.12]);
    fine.on('plain', [cx, 0.75, GZ + 0.62], [1.4, 0.08, 0.5], '#4b3a2c');
    // slatted fence out to the island's edge
    const end = s > 0 ? out + 1.5 : out - 2.4;
    for (let k = 0; k < 8; k += 1) main.bar('plain', [out + s * 0.1, 0.16 + k * 0.17, GZ + 0.9], [end, 0.16 + k * 0.17, GZ + (s > 0 ? 0.5 : 0.7)], 0.09, DARK, 0.07);
    for (let k = 0; k <= 3; k += 1) main.on('plain', [out + s * 0.1 + ((end - out) * k) / 3, 0, GZ + 0.84 - k * 0.06], [0.1, 1.5, 0.1], DARK);
  };
  frame(1);
  frame(-1);

  // central divider: planting box, dark slats, the name
  main.on('concrete', [GX, 0, 3.55], [4.3, 0.42, 1.5], '#d9d6cc');
  main.on('soil', [GX, 0.36, 3.85], [4.05, 0.1, 0.7]);
  for (let k = 0; k < 11; k += 1) main.box('plain', [GX, 0.5 + k * 0.165, 3.3], [4.5, 0.11, 0.07], DARK);
  [-2.2, -0.75, 0.75, 2.2].forEach((x) => main.on('plain', [GX + x, 0, 3.22], [0.12, 2.3, 0.12], DARK));
  main.on('plain', [GX, 0.4, 3.18], [4.4, 1.85, 0.05], '#1b1f22');
  fine.box('glow', [GX, 0.52, 3.62], [4.1, 0.035, 0.05], new THREE.Color(2.6, 1.9, 1.1));

  // paving behind the gate, with a scatter-plot of inlaid studs
  main.box('concrete', [GX, 0.02, -2.7], [13, 0.09, 5], '#b9b2a4');
  for (let x = -6; x <= 6; x += 1) main.box('plain', [GX + x, 0.068, -2.7], [0.035, 0.012, 5], '#8d8678');
  for (let z = -5; z <= -0.4; z += 1) main.box('plain', [GX, 0.068, z], [13, 0.012, 0.035], '#8d8678');
  for (let k = 0; k < 30; k += 1) {
    const x = main.r.range(-6, 6);
    fine.box('brass', [GX + x, 0.075, -2.7 - x * 0.28 + main.r.range(-0.8, 0.8)], [0.13, 0.02, 0.13]);
  }
  return { main, fine };
}

/** Road, kerbs, markings and lamp posts */
function street() {
  const main = new Kit(31);
  const fine = main.fine;
  const line = ROAD.line;
  const L = line.getLength();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const along = (d: number) => {
    line.getPointAt(THREE.MathUtils.clamp(d / L, 0, 1), p);
    line.getTangentAt(THREE.MathUtils.clamp(d / L, 0, 1), t);
    return Math.atan2(t.x, t.z);
  };
  // black and white kerbs, broken where the two lanes leave
  let n = 0;
  for (let d = 0.2; d < L; d += 0.46, n += 1) {
    const yaw = along(d);
    ([1, -1] as const).forEach((side) => {
      const x = p.x + Math.cos(yaw) * side * 1.86;
      const z = p.z - Math.sin(yaw) * side * 1.86;
      const inner = Math.abs(z - 4.5) < 1.6 && (Math.abs(x - (GX - 3.6)) < 1.55 || Math.abs(x - (GX + 3.4)) < 1.55);
      if (!inner) main.on('plain', [x, 0, z], [0.24, 0.2, 0.44], n % 2 ? '#24272a' : '#efece2', [0, yaw, 0]);
    });
  }
  const kerbs = (pts: Vec3[]) =>
    pts.slice(1).forEach((b, i) => {
      const a = pts[i];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
      const c = Math.max(1, Math.round(len / 0.44));
      for (let k = 0; k < c; k += 1) {
        const f = (k + 0.5) / c;
        main.on('plain', [a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f], [0.2, 0.2, len / c - 0.02], (k + i) % 2 ? '#24272a' : '#efece2', [0, yaw, 0]);
      }
    });
  kerbs([[GX - 2.3, 0, 2.65], [GX - 2.3, 0, 4.4], [GX + 2.3, 0, 4.4], [GX + 2.3, 0, 2.65]]);
  // zebra crossing
  for (let k = 0; k < 7; k += 1) {
    const yaw = along(L * 0.63);
    const o = (k - 3) * 0.5;
    fine.box('plain', [p.x + Math.cos(yaw) * o, 0.056, p.z - Math.sin(yaw) * o], [0.27, 0.012, 1.25], '#e9e6da', [0, yaw, 0]);
  }
  // centre dashes and a turn arrow
  for (let d = 0.8; d < L; d += 1.35) {
    if (Math.abs(d - L * 0.63) < 1.2 || Math.abs(d - L * 0.24) < 1.3) continue;
    const yaw = along(d);
    fine.box('plain', [p.x, 0.056, p.z], [0.09, 0.012, 0.66], '#e9e6da', [0, yaw, 0]);
  }
  const yaw = along(L * 0.24);
  fine.within(p.x, 0.056, p.z, yaw, () => {
    fine.box('plain', [0.55, 0, 0], [0.14, 0.012, 1.4], '#e9e6da');
    fine.box('plain', [0.4, 0, 0.62], [0.12, 0.012, 0.52], '#e9e6da', [0, 0.72, 0]);
    fine.box('plain', [0.7, 0, 0.62], [0.12, 0.012, 0.52], '#e9e6da', [0, -0.72, 0]);
  });
  // lamp posts
  ([[-10.6, 5.4, 0.4], [9.7, 3.4, 2.8], [5.6, -4.8, 0.4], [-7.6, -4.8, 0.3]] as const).forEach(([x, z, a]) => {
    main.within(x, land.height(x, z), z, a, () => {
      main.cyl('plain', [0, 0, 0], 0.07, 3.5, DARK, 'pole');
      main.bar('plain', [0, 3.45, 0], [0.75, 3.62, 0], 0.06, DARK);
      main.box('plain', [0.85, 3.6, 0], [0.5, 0.09, 0.2], DARK);
      fine.box('glow', [0.87, 3.54, 0], [0.4, 0.03, 0.14], new THREE.Color(3, 2.1, 1.1));
    });
  });
  return { main, fine };
}

/** Three storeys, sunshades, a stair tower with a clock */
function block() {
  const main = new Kit(41);
  const fine = main.fine;
  const r = main.r;
  const wall = '#a9714f';
  const band = '#d8c6a6';
  main.within(-1.4, 0, -7.9, 0, () => {
    main.on('concrete', [0, 0, 0.1], [12.9, 0.35, 4], '#c9c0b0');
    main.on('plaster', [0, 0.3, 0], [12.2, 3.9, 3.2], wall);
    main.on('plain', [0, 0.55, 1.35], [11.7, 3.4, 0.5], '#2a3336');
    for (let f = 0; f < 2; f += 1) {
      const y = 0.35 + f * 1.86;
      main.box('concrete', [0, y + 1.86, 0.35], [12.7, 0.2, 3.5], band);
      main.box('concrete', [0, y + 1.48, 1.95], [12.4, 0.07, 0.55], band, [0.16, 0, 0]);
      for (let k = 0; k < 14; k += 1) {
        const x = -5.62 + k * 0.865;
        if (f === 0 && Math.abs(x) < 1.6) continue;
        const on = r.next();
        const c = on > 0.5 ? new THREE.Color(1.1, 0.56, 0.22).multiplyScalar(0.25 + on * 0.55) : new THREE.Color(0.02, 0.035, 0.042);
        fine.on('glow', [x, y + 0.42, 1.61], [0.62, 0.98, 0.03], c);
        main.on('plaster', [x + 0.4325, y + 0.02, 1.62], [0.18, 1.7, 0.2], wall);
        fine.on('plain', [x, y + 0.42, 1.635], [0.035, 0.98, 0.03], band);
      }
      main.on('plaster', [0, y, 1.6], [12, 0.4, 0.12], wall);
    }
    main.on('concrete', [0, 4.15, 0], [12.7, 0.42, 3.5], band);
    // entrance
    main.on('concrete', [0, 0, 2.5], [4.2, 0.24, 1.5], '#cfc7b7');
    main.on('concrete', [0, 0, 3.05], [4.8, 0.12, 1.1], '#cfc7b7');
    [-1.7, 1.7].forEach((x) => main.on('concrete', [x, 0.2, 2.85], [0.32, 2.2, 0.32], band));
    main.box('concrete', [0, 2.52, 2.3], [4.3, 0.34, 1.9], band);
    fine.on('glow', [0, 0.35, 1.72], [2.6, 1.75, 0.04], new THREE.Color(1.3, 0.72, 0.3));
    [-0.65, 0, 0.65].forEach((x) => fine.on('plain', [x, 0.35, 1.76], [0.05, 1.75, 0.05], DARK));
    // stair tower
    main.on('plaster', [4.4, 0.3, 0.6], [2, 6.2, 2.9], '#ddcdb0');
    main.on('concrete', [4.4, 6.4, 0.6], [2.4, 0.26, 3.3], band);
    for (let k = 0; k < 4; k += 1) fine.on('glow', [4.4, 1 + k * 0.92, 2.06], [0.7, 0.55, 0.03], new THREE.Color(0.8, 0.42, 0.18));
    // roof: tank and solar panels
    main.cyl('plain', [-4.6, 4.5, -0.3], 0.55, 1.1, '#31404a');
    for (let k = 0; k < 4; k += 1) main.box('gloss', [-2.6 + k * 1.25, 4.85, -0.2], [1.1, 0.05, 1.5], '#22384f', [0.42, 0, 0]);
  });
  return { main, fine };
}

function Bus() {
  const kits = useMemo(() => {
    const b = new Kit(51);
    const f = b.fine;
    b.box('gloss', [0, 1.32, 0], [5, 1.5, 1.75], '#f2b41c');
    b.box('gloss', [0, 2.12, 0], [4.8, 0.14, 1.6], '#f6d27a');
    b.box('gloss', [0, 0.62, 0], [5.02, 0.16, 1.78], '#2b2b2b');
    b.box('gloss', [0, 1.2, 0], [5.03, 0.1, 1.79], '#a33a24');
    [-0.88, 0.88].forEach((z) => {
      for (let k = 0; k < 6; k += 1) f.box('glow', [-1.95 + k * 0.72, 1.66, z], [0.6, 0.56, 0.03], new THREE.Color(0.32, 0.19, 0.08));
      [-1.55, 1.5].forEach((x) => {
        b.put('plain', 'cyl', [x, 0.44, z * 0.92], [0.44, 0.26, 0.44], '#1b1b1c', [Math.PI / 2, 0, 0]);
        f.put('metal', 'cyl', [x, 0.44, z * 1.04], [0.2, 0.08, 0.2], '#b8b8b4', [Math.PI / 2, 0, 0]);
      });
    });
    f.box('glow', [-2.51, 1.62, 0], [0.03, 0.72, 1.5], new THREE.Color(0.4, 0.42, 0.4));
    [-0.6, 0.6].forEach((z) => f.box('glow', [-2.52, 0.86, z], [0.04, 0.18, 0.26], new THREE.Color(3, 2.5, 1.7)));
    b.box('plain', [-2.55, 0.62, 0], [0.12, 0.2, 1.7], '#3b3b3b');
    return { b, f };
  }, []);
  return (
    <group position={[8.7, 0, -6.3]} rotation={[0, 0.2, 0]}>
      <Build kit={kits.b} />
      <Build kit={kits.f} fine />
      <Panel map={sign('SKCET', 256, 64, '#7a1f12', 'none', SERIF)} at={[-0.1, 1.05, 0.9]} size={[1.7, 0.42]} clear />
    </group>
  );
}

/** Bars and a network rising out of them: data that turns into something that thinks. */
function DataSculpture({ near }: { near: boolean }) {
  const shared = useShared();
  const bars = useRef<THREE.InstancedMesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const BARS = [0.9, 1.5, 1.2, 2, 1.7, 2.6, 2.3];
  const nodes = useMemo((): Vec3[] => [[-1, 2.7, 0], [-0.55, 3.6, 0.2], [0.05, 3, -0.15], [0.1, 4.2, 0.1], [0.75, 3.7, 0.15], [1.05, 4.5, -0.1]], []);
  const links = useMemo(() => [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]], []);
  const kit = useMemo(() => {
    const k = new Kit(61);
    k.cyl('concrete', [0, 0, 0], 1.75, 0.34, '#cfc7b7');
    k.cyl('concrete', [0, 0.34, 0], 1.45, 0.14, '#e4ddcf');
    links.forEach(([a, b]) => k.bar('metal', nodes[a], nodes[b], 0.04, '#9fb5b3', 0.04, 'pole'));
    [[0, -1], [2, 0.05], [5, 1.05]].forEach(([n, x]) => k.bar('metal', [x, 0.4, -0.35], nodes[n], 0.045, '#6e8284', 0.045, 'pole'));
    return k;
  }, [links, nodes]);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const pose = (t: number) => {
    BARS.forEach((h, i) => {
      const y = h * (0.86 + Math.sin(t * 0.7 + i * 0.9) * 0.14);
      d.position.set(-1.02 + i * 0.34, 0.48 + y / 2, 0.42);
      d.scale.set(0.24, y, 0.24);
      d.updateMatrix();
      bars.current?.setMatrixAt(i, d.matrix);
    });
    nodes.forEach((n, i) => {
      d.position.set(...n);
      d.scale.setScalar(0.17);
      d.updateMatrix();
      beads.current?.setMatrixAt(i, d.matrix);
      const k = 0.5 + 0.5 * Math.sin(t * 1.6 - i * 1.1);
      beads.current?.setColorAt(i, c.setRGB(0.5 + k * 1.7, 0.85 + k * 0.7, 0.72 + k * 0.2));
    });
    [bars.current, beads.current].forEach((m) => m && (m.instanceMatrix.needsUpdate = true));
    if (beads.current?.instanceColor) beads.current.instanceColor.needsUpdate = true;
  };
  useEffect(() => pose(0));
  useLife(near, pose);
  return (
    <Landmark id="foundation-degree">
      <Build kit={kit} />
      <instancedMesh ref={bars} args={[shared.shape.box, shared.mat.brass, BARS.length]} castShadow />
      <instancedMesh ref={beads} args={[shared.shape.ball, shared.mat.glow, nodes.length]} />
      <Panel map={sign('AI & Data Science', 512, 96, '#f3ead6', '#24383b')} at={[0, 0.2, 1.77]} size={[2.1, 0.32]} />
    </Landmark>
  );
}

/** 9.38, held up in the middle of the court where the gate frames it */
function Court({ near }: { near: boolean }) {
  const star = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const k = new Kit(71);
    k.cyl('concrete', [0, 0, 0], 1.45, 0.22, '#d8d0c0');
    k.cyl('concrete', [0, 0.22, 0], 1.12, 0.2, '#e7e0d2');
    k.on('concrete', [0, 0.4, 0], [1.5, 1.5, 0.8], '#eee8da');
    k.on('brass', [0, 1.88, 0], [1.62, 0.1, 0.92]);
    k.cyl('brass', [0, 1.98, 0], 0.34, 0.24, '#ffffff', 'taper');
    k.cyl('brass', [0, 2.2, 0], 0.09, 0.5);
    return k;
  }, []);
  const [cup, handle] = useMemo(
    () => [
      new THREE.LatheGeometry([[0.02, 0], [0.16, 0.02], [0.34, 0.2], [0.5, 0.52], [0.58, 0.92], [0.62, 1], [0.57, 1], [0.44, 0.5], [0.02, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 32),
      new THREE.TorusGeometry(0.27, 0.05, 8, 20, Math.PI * 1.15),
    ],
    []
  );
  useEffect(() => () => {
    cup.dispose();
    handle.dispose();
  }, [cup, handle]);
  const { mat } = useShared();
  useLife(near, (t) => {
    if (star.current) star.current.rotation.y = t * 0.35;
  });
  return (
    <Landmark id="foundation-cgpa">
      <Build kit={kit} />
      <Panel map={sign('9.38', 256, 160, '#2a2f31', '#eee8da', SERIF)} at={[0, 1.22, 0.405]} size={[1.3, 0.82]} />
      <group ref={star} position={[0, 2.62, 0]}>
        <mesh geometry={cup} material={mat.brass} castShadow />
        <mesh geometry={handle} material={mat.brass} position={[0.58, 0.58, 0]} rotation={[0, 0, -1.8]} />
        <mesh geometry={handle} material={mat.brass} position={[-0.58, 0.58, 0]} rotation={[0, Math.PI, -1.8]} />
      </group>
    </Landmark>
  );
}

/** A lectern facing rows of seats: speaking for the class */
function Podium() {
  const kits = useMemo(() => {
    const k = new Kit(81);
    const f = k.fine;
    k.cyl('concrete', [0, 0, -0.35], 1.55, 0.26, '#cfc7b7');
    k.cyl('wood', [0, 0.26, -0.35], 1.4, 0.1, '#b58a5e');
    [-1.15, 1.15].forEach((x) => k.cyl('plain', [x, 0.3, -1.05], 0.05, 2.1, DARK, 'pole'));
    k.box('plain', [0, 1.98, -1.05], [2.7, 0.62, 0.06], '#2c6f69');
    k.box('plain', [0, 2.33, -1.05], [2.84, 0.08, 0.12], '#d9a55a');
    k.on('wood', [0, 0.36, -0.05], [0.72, 0.98, 0.42], '#8f6440');
    k.box('wood', [0, 1.42, -0.02], [0.92, 0.07, 0.62], '#a87a50', [0.32, 0, 0]);
    f.box('plain', [0, 1.47, 0], [0.4, 0.02, 0.32], '#f1ead8', [0.32, 0, 0]);
    f.bar('metal', [0.26, 1.42, -0.1], [0.12, 1.85, 0.02], 0.022, '#3a3f42', 0.022, 'pole');
    f.put('metal', 'bead', [0.11, 1.88, 0.03], 0.055, '#2a2d2f');
    // seats in an arc
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 4 + row; i += 1) {
        const a = -0.72 + (i / (3 + row)) * 1.44;
        const d = 1.75 + row * 0.7;
        k.within(Math.sin(a) * d, 0, Math.cos(a) * d - 0.3, a, () => {
          k.box('wood', [0, 0.42, 0], [0.4, 0.05, 0.38], '#b58a5e');
          k.box('wood', [0, 0.68, 0.18], [0.4, 0.4, 0.04], '#b58a5e', [0.12, 0, 0]);
          [-0.16, 0.16].forEach((x) => f.on('metal', [x, 0, 0], [0.03, 0.42, 0.32], '#3a4144'));
        });
      }
    }
    return { k, f };
  }, []);
  return (
    <Landmark id="foundation-rep">
      <Build kit={kits.k} />
      <Build kit={kits.f} fine />
      <Panel map={sign('Class Representative', 768, 160, '#f6eedb', '#2c6f69', SERIF, 600)} at={[0, 1.98, -1.01]} size={[2.6, 0.54]} />
    </Landmark>
  );
}

function Barriers({ near }: { near: boolean }) {
  const arms = useRef<(THREE.Group | null)[]>([]);
  const kit = useMemo(() => {
    const k = new Kit(91);
    for (let i = 0; i < 7; i += 1) k.box('gloss', [0.25 + i * 0.42, 0, 0], [0.42, 0.1, 0.06], i % 2 ? '#c5402a' : '#f0ece2');
    return k;
  }, []);
  const posts = useMemo(() => {
    const k = new Kit(92);
    k.on('gloss', [GX - 5.2, 0, 2.5], [0.3, 1.05, 0.3], '#d9a32b');
    k.on('gloss', [GX + 5, 0, 2.5], [0.3, 1.05, 0.3], '#d9a32b');
    return k;
  }, []);
  useLife(near, (t) => {
    arms.current.forEach((g, i) => {
      if (!g) return;
      // Rises, waits for someone to pass, comes down.
      const k = THREE.MathUtils.smoothstep(Math.sin(t * 0.42 + i * 2.6), -0.35, 0.25);
      g.rotation.z = (i ? -1 : 1) * k * 1.25 + (i ? Math.PI : 0);
    });
  });
  return (
    <>
      <Build kit={posts} />
      <group ref={(g) => (arms.current[0] = g)} position={[GX - 5.2, 0.95, 2.5]}>
        <Build kit={kit} />
      </group>
      <group ref={(g) => (arms.current[1] = g)} position={[GX + 5, 0.95, 2.5]} rotation={[0, 0, Math.PI]}>
        <Build kit={kit} />
      </group>
    </>
  );
}

const TREES: TreeSpot[] = [
  { x: -9.6, z: -6.6, s: 1.25, shape: 0, tint: '#6b8f3e' },
  { x: 5.6, z: -9.6, s: 1.2, shape: 2, tint: '#64883a' },
  { x: 2.2, z: -11, s: 0.95, shape: 0, tint: '#7a9a44' },
  { x: -6.4, z: -10.4, s: 0.95, shape: 1, tint: '#5a8038' },
  { x: 3.7, z: -5.4, s: 0.62, shape: 3, tint: '#6b8f3e' },
  { x: -6.6, z: -5.2, s: 0.62, shape: 3, tint: '#6b8f3e' },
];
const BUSHES: [number, number, number][] = [
  [-8.7, 3.7, 0.5], [-10.4, 3.2, 0.42], [8.2, 1.2, 0], [-7.9, -5.7, 0.55], [10.2, -0.9, 0.42], [6.3, -7.6, 0.55], [0.4, 10.6, 0.4], [4.2, 9.8, 0.5], [6.8, 6.6, 0.5], [-6.4, 10.2, 0.5], [-3.2, 10.3, 0.42],
].filter(([, , s]) => s) as [number, number, number][];

/** A clipped hedge in the divider, below the letters */
function Hedge() {
  const { bush, shrub } = useShared();
  const parts = useMemo(() => {
    const p = new Parts();
    for (let i = 0; i < 9; i += 1) p.add([GX - 1.8 + i * 0.45, 0.34, 3.92], [0.34, 0.3, 0.3], [0, i * 1.3, 0], i % 2 ? '#5f8a3c' : '#719645');
    return p;
  }, []);
  return <Batch parts={parts} geometry={bush} material={shrub.colour} depth={shrub.depth} />;
}

/** 02 The Foundation: the SKCET gate, and the campus behind it. */
export const Foundation = memo(function Foundation({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root);
  const { mat } = useShared();
  const kits = useMemo(() => ({ gate: gate(), street: street(), block: block() }), []);
  const lanes = useMemo(() => LANES.map((l) => stripGeometry(l, 2.7, 0.045).geometry), []);
  const name = useMemo(() => lettering('SKCET'), []);
  const tar = useMemo(() => {
    const m = mat.asphalt.clone();
    m.color.set('#6a6d6e');
    m.onBeforeCompile = mat.asphalt.onBeforeCompile;
    m.customProgramCacheKey = mat.asphalt.customProgramCacheKey;
    return m;
  }, [mat]);
  useEffect(() => () => {
    lanes.forEach((g) => g.dispose());
    name.dispose();
    tar.dispose();
  }, [lanes, name, tar]);

  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[-6, 10.2, 0.5], [7.6, 8, 0.6], [-11.4, -1, 0.5], [9.8, 5.2, 0.36]]} falls={[2.5]} vines={44} />
      <Cascade land={land} angle={2.5} width={0.45} near={near} from={0.9} />
      {stage > 1 && (
        <>
          <mesh geometry={ROAD.geometry} material={tar} receiveShadow />
          {lanes.map((g, i) => (
            <mesh key={i} geometry={g} material={tar} receiveShadow />
          ))}
          <Build kit={kits.gate.main} />
          <Build kit={kits.street.main} />
          <Build kit={kits.block.main} />
          <Build kit={kits.block.fine} fine />
          <Build kit={kits.gate.fine} fine />
          <group visible={near}>
            <Build kit={kits.street.fine} fine />
          </group>
          <mesh geometry={name} position={[GX, 0.72, 3.36]} scale={[1.12, 1.36, 1]} castShadow>
            <meshStandardMaterial color="#fffaf0" emissive="#ffe6c0" emissiveIntensity={0.32} roughness={0.5} />
          </mesh>
          <Panel map={sign('Department of AI & Data Science', 1024, 96, '#4a2f20', '#e9dcc4', SERIF)} at={[-1.4, 2.53, -4.63]} size={[4, 0.3]} />
          <Panel map={drawClock()} at={[3, 5.5, -5.82]} size={[1.25, 1.25]} glow={1.15} clear />
          <DataSculpture near={near} />
          <Court near={near} />
          <Podium />
          <Bus />
          <Barriers near={near} />
          <Lamp island={I} at={[GX - 5.6, 2, 3.2]} colour="#ffbe78" power={8} distance={7} order={0} steady />
          <Lamp island={I} at={[GX + 5.4, 2, 3.2]} colour="#ffbe78" power={8} distance={7} order={1} steady />
          <Lamp island={I} at={[GX, 2.6, 5]} colour="#ffd9a6" power={7} distance={6} order={2} steady />
          <Lamp island={I} at={[-1.4, 1.8, -4.2]} colour="#ffb765" power={9} distance={7} order={3} steady />
          <Lamp island={I} at={[8.6, 2.6, -0.8]} colour="#ffd0a0" power={5} distance={6} order={4} steady />
        </>
      )}
      {stage > 2 && (
        <>
          <Plants land={land} near={near} trees={TREES} bushes={BUSHES} bushTints={['#5f8a3c', '#719645', '#84a04a']} grass={8200} greens={['#4a7a2c', '#5b8a32', '#6b9438', '#417028', '#8f9a45']} tall={0.62}
            flowers={[[GX, 3.95, 1.9, ['#ffd98a', '#f2a37e', '#fff3dc']], [-8.6, 6.4, 1, ['#fff3dc']], [6.8, 5.4, 0.9, ['#f2a37e', '#ffd98a']], [10.4, -1.8, 0.8, ['#fff3dc', '#ffd98a']], [-1.5, 9.3, 1.5, ['#fff3dc', '#ffd98a']], [2.6, 9.4, 1.3, ['#f2a37e', '#ffcfae']], [5.4, 8.2, 1, ['#fff3dc']], [-4.6, 9, 1.1, ['#f0b48c', '#fff3dc']]]} />
          <Hedge />
        </>
      )}
    </group>
  );
});

let face: THREE.CanvasTexture | null = null;
function drawClock() {
  if (face) return face;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.translate(128, 128);
  g.fillStyle = '#fff1d2';
  g.beginPath();
  g.arc(0, 0, 120, 0, 7);
  g.fill();
  g.strokeStyle = '#3a2c22';
  g.lineWidth = 8;
  g.stroke();
  for (let i = 0; i < 12; i += 1) {
    g.rotate(Math.PI / 6);
    g.fillStyle = '#3a2c22';
    g.fillRect(-4, -108, 8, 20);
  }
  g.lineCap = 'round';
  g.lineWidth = 11;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(-42, -34);
  g.stroke();
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(38, -72);
  g.stroke();
  face = new THREE.CanvasTexture(c);
  face.colorSpace = THREE.SRGBColorSpace;
  return face;
}
