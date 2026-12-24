import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Panel, useLife, useNear, Cascade, type IslandProps } from '../kit/bits';
import { cladding, gableRoof, litWindow } from '../kit/house';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { codeScreen, drawn, sign, MONO, SANS, SERIF } from '../kit/screens';
import { useShared } from '../kit/shared';
import { SoftParticles } from '../kit/SoftParticles';
import { tube } from '../kit/tree';
import { HitArea, Landmark } from '../Landmark';
import { noise, trailOn } from '../layout';
import type { Vec3 } from '../places';

const I = 2;
const trail = trailOn(I);
const zones: Zone[] = [
  { x: 0, z: 0.2, r: 6.4, earth: true },
  { x: 0, z: -6.2, hx: 5.4, hz: 2.8, shade: true },
  { x: -8.6, z: -0.8, r: 2.1, shade: true },
  { x: -3.4, z: 1.6, r: 1.9 },
  { x: 3.4, z: 1.6, r: 1.9, shade: true },
  { x: 8.6, z: -0.8, r: 2.4 },
  { x: -9.2, z: -6.2, hx: 1.7, hz: 1.5, shade: true, turn: 0.5 },
  { x: 9.3, z: -6, hx: 1.6, hz: 1.5, shade: true, turn: -0.5 },
  { x: 8.1, z: 7.4, hx: 1.7, hz: 0.7, turn: -0.5, lawn: true },
  { x: -1.9, z: 9, r: 1.2, earth: true },
  { x: -10.3, z: 4.2, hx: 1.1, hz: 1, shade: true, turn: 0.7 },
];
const land = makeLand({ index: I, seed: 3, zones, hills: [[10.4, 4.8, 0.6, 1.8], [-5.5, 9.8, 0.5, 2], [5, -10.6, 0.7, 2]], roll: 0.24, lobes: [0.045, 5], depth: 1.45, ledge: 1, crag: 1.4, spur: 1 });
const TINT = { earthA: '0.165, 0.110, 0.070', earthB: '0.300, 0.215, 0.140', dry: '0.215, 0.180, 0.075', rock: '1.02, 0.94, 0.86' };
const TERRA = ['#c07a55', '#b06a48', '#cc8a63', '#a9623f', '#b97e5c'] as const;
const TEAL = ['#6f9391', '#618487', '#7fa09a', '#88948a'] as const;
const WARM = [1.5, 0.8, 0.32] as const;

/* ---------- The village ---------- */
function village() {
  const k = new Kit(301);
  const f = k.fine;

  // timber-framed cottages
  const cottage = (x: number, z: number, turn: number, w: number, d: number, tints: readonly string[]) =>
    k.within(x, 0, z, turn, () => {
      k.on('masonry', [0, -0.1, 0], [w + 0.2, 0.5, d + 0.2]);
      k.on('plaster', [0, 0.35, 0], [w, 1.95, d], '#e8d9bd');
      const beam = '#5c4029';
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => k.on('wood', [(sx * w) / 2, 0.35, (sz * d) / 2], [0.17, 1.98, 0.17], beam)));
      [1, -1].forEach((s) => {
        k.box('wood', [0, 0.44, (s * d) / 2 + s * 0.02], [w, 0.15, 0.09], beam);
        k.box('wood', [0, 2.26, (s * d) / 2 + s * 0.02], [w + 0.1, 0.15, 0.09], beam);
        k.bar('wood', [(-w / 2) + 0.1, 0.5, (s * d) / 2 + s * 0.03], [-w / 2 + 0.75, 2.2, (s * d) / 2 + s * 0.03], 0.11, beam, 0.07);
        k.bar('wood', [w / 2 - 0.1, 0.5, (s * d) / 2 + s * 0.03], [w / 2 - 0.75, 2.2, (s * d) / 2 + s * 0.03], 0.11, beam, 0.07);
      });
      // gable ends
      const rise = d * 0.62;
      for (let j = 0; j < 7; j += 1) [-1, 1].forEach((s) => k.box('wood', [(s * w) / 2, 2.4 + j * 0.24, 0], [0.09, 0.23, d * (1 - (j * 0.24 + 0.1) / rise)], '#a47a50', [0, 0, 0], k.r.range(0.85, 1.1)));
      gableRoof(k, { w, d, y: 2.3, rise, tints });
      k.on('paint', [-w * 0.2, 0.35, d / 2 + 0.04], [0.72, 1.55, 0.08], '#3f7a74');
      f.put('brass', 'bead', [-w * 0.2 + 0.26, 1.1, d / 2 + 0.1], 0.04);
      litWindow(k, { x: w * 0.24, y: 0.98, w: 0.72, h: 0.72, z: d / 2, glow: WARM });
      k.on('masonry', [-w * 0.2, 0, d / 2 + 0.35], [1, 0.26, 0.5]);
    });
  cottage(-9.2, -6.2, 0.5, 3, 2.6, TERRA);
  cottage(9.3, -6, -0.5, 2.8, 2.6, TEAL);
  // tool shed
  k.within(-10.3, 0, 4.2, 0.7, () => {
    cladding(k, 1.9, 1.6, 1.7, 0.05, ['#8f6b4b', '#a07a54', '#86623f']);
    k.on('plain', [0, 0, 0], [1.8, 1.7, 1.5], '#1f1914');
    gableRoof(k, { w: 1.9, d: 1.6, y: 1.72, rise: 0.8, tints: TEAL, eave: 0.25, over: 0.22 });
    k.on('paint', [0, 0.05, 0.84], [0.8, 1.45, 0.06], '#b5694a');
  });

  // cobbles over the square, thinning outwards
  for (let i = 0; i < 230; i += 1) {
    const a = k.r.range(0, 6.283);
    const d = Math.sqrt(k.r.next()) * 6.1;
    const s = k.r.range(0.2, 0.42);
    f.put('flag', 'slab', [Math.cos(a) * d, 0.02, Math.sin(a) * d + 0.3], [s * 1.2, 0.08, s], k.r.pick(['#ffffff', '#e4d6c2', '#cfd3cd']), [0, a * 7, 0]);
  }
  // the trail in larger flags
  trail.forEach((p) =>
    [-0.42, 0.42].forEach((o) => {
      const s = k.r.range(0.4, 0.55);
      f.put('flag', 'slab', [p.x + k.r.range(-0.1, 0.1), land.height(p.x, p.z + o) + 0.02, p.z + o], [s * 1.2, 0.09, s], '#f1e5d2', [0, k.r.range(0, 6), 0]);
    })
  );

  // work left lying around: crates, barrels, planks, a cart
  const crate = (x: number, z: number, s: number, turn: number, y = 0) =>
    k.within(x, y, z, turn, () => {
      k.on('wood', [0, 0, 0], [s, s * 0.82, s], '#a57c52');
      [-1, 1].forEach((e) => {
        k.on('wood', [e * s * 0.46, 0, s * 0.51], [s * 0.12, s * 0.84, 0.03], '#7d5a3a');
        k.box('wood', [0, s * (0.41 + e * 0.35), s * 0.515], [s, s * 0.1, 0.03], '#7d5a3a');
      });
    });
  crate(-6, -3.2, 0.8, 0.2);
  crate(-5.3, -2.7, 0.55, 0.7);
  crate(-6, -3.2, 0.5, 0.5, 0.66);
  crate(6.1, -3.6, 0.7, -0.3);
  crate(11.4, 1.2, 0.6, 0.6);
  [[6.9, -3.2], [-11.2, 0.9]].forEach(([x, z]) => {
    k.cyl('wood', [x, 0, z], 0.36, 0.9, '#8f6844');
    [0.18, 0.66].forEach((y) => k.cyl('metal', [x, y, z], 0.375, 0.06, '#5d6264'));
  });
  for (let i = 0; i < 6; i += 1) k.box('wood', [5.9, 0.08 + i * 0.075, -7.4 + (i % 2) * 0.05], [0.5, 0.06, 2.6], '#b98e60', [0, 0.05 * (i % 3), 0]);

  // outdoors: solar panels, a mast, and a table where someone left a laptop
  k.within(8.1, 0, 7.4, -0.5, () => {
    [-1.05, 0, 1.05].forEach((x) => {
      k.on('metal', [x, 0, -0.3], [0.08, 0.95, 0.08], '#5d6668');
      k.box('gloss', [x, 0.86, 0], [0.98, 0.05, 1.35], '#1d3550', [0.6, 0, 0]);
      [-0.3, 0, 0.3].forEach((z) => f.box('metal', [x, 0.89 - z * 0.56, z * 0.82], [0.96, 0.012, 0.02], '#9fb0b8', [0.6, 0, 0]));
    });
  });
  k.within(-7.9, land.height(-7.9, 7.2), 7.2, 0.4, () => {
    k.cyl('metal', [0, -0.1, 0], 0.07, 4.4, '#7b8688', 'pole');
    [1.6, 2.6, 3.4].forEach((y, i) => k.bar('metal', [-0.5 + i * 0.12, y + 0.6, 0], [0.5 - i * 0.12, y + 0.6, 0], 0.035, '#7b8688', 0.035, 'pole'));
    k.put('plain', 'half', [0.1, 3.1, 0.25], [0.48, 0.2, 0.48], '#a9b0aa', [1.2, 0.3, 0]);
    f.put('glow', 'bead', [0, 4.34, 0], 0.06, new THREE.Color(3, 0.6, 0.3));
  });
  k.within(-1.9, land.height(-1.9, 9), 9, 0.25, () => {
    for (let i = 0; i < 5; i += 1) k.box('wood', [0, 0.74, -0.4 + i * 0.2], [2, 0.06, 0.19], '#b08658', [0, 0, 0], k.r.range(0.85, 1.1));
    [-0.8, 0.8].forEach((x) => {
      k.bar('wood', [x, 0, -0.55], [x, 0.74, 0.1], 0.09, '#7d5a3a');
      k.bar('wood', [x, 0, 0.55], [x, 0.74, -0.1], 0.09, '#7d5a3a');
    });
    [-0.95, 0.95].forEach((z) => k.box('wood', [0, 0.42, z], [2, 0.06, 0.3], '#a57c52'));
    [-0.7, 0.7].forEach((x) => [-0.95, 0.95].forEach((z) => k.on('wood', [x, 0, z], [0.08, 0.42, 0.26], '#7d5a3a')));
    k.box('metal', [-0.35, 0.79, 0], [0.62, 0.03, 0.42], '#8b9496');
    k.box('metal', [-0.35, 1, -0.25], [0.62, 0.42, 0.03], '#8b9496', [-0.25, 0, 0]);
    f.box('glow', [-0.35, 1, -0.228], [0.56, 0.35, 0.01], new THREE.Color(0.35, 1.05, 0.9), [-0.25, 0, 0]);
    k.cyl('plain', [0.42, 0.77, 0.12], 0.07, 0.14, '#cf6e47');
  });

  // poles that carry the lights
  POLES.forEach(([x, z, h]) => {
    k.cyl('wood', [x, 0, z], 0.075, h, '#6b4a30', 'pole');
    k.put('wood', 'ball', [x, h, z], 0.1, '#6b4a30');
  });
  return k;
}
const POLES: [number, number, number][] = [[-6.2, 4.7, 3.9], [6.3, 4.4, 3.9], [-6.3, -2.6, 4.4], [6.4, -2.4, 4.4]];

/** Festoon lights between the workshop and the poles */
function StringLights({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const { wires, spots } = useMemo(() => {
    const w: THREE.BufferGeometry[] = [];
    const s: THREE.Vector3[] = [];
    const run = (a: Vec3, b: Vec3, sag: number) => {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2), new THREE.Vector3(...b));
      const pts = curve.getPoints(12);
      w.push(tube(pts, pts.map(() => 0.016), 4));
      const n = Math.round(curve.getLength() / 0.75);
      for (let i = 1; i < n; i += 1) s.push(curve.getPoint(i / n).add(new THREE.Vector3(0, -0.09, 0)));
    };
    const [fl, fr, bl, br] = POLES.map(([x, z, h]): Vec3 => [x, h, z]);
    run(fl, bl, 1);
    run(fr, br, 1);
    run(bl, [-4.4, 4.6, -3.3], 0.5);
    run(br, [4.4, 4.6, -3.3], 0.5);
    run(bl, fr, 1.9);
    run(br, fl, 1.9);
    return { wires: w, spots: s };
  }, []);
  useEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    spots.forEach((p, i) => {
      d.position.copy(p);
      d.scale.setScalar(0.06);
      d.updateMatrix();
      bulbs.current?.setMatrixAt(i, d.matrix);
      bulbs.current?.setColorAt(i, c.setRGB(3, 1.55, 0.5));
    });
    if (bulbs.current) {
      bulbs.current.instanceMatrix.needsUpdate = true;
      bulbs.current.computeBoundingSphere();
    }
    return () => wires.forEach((g) => g.dispose());
  }, [spots, wires]);
  const c = useMemo(() => new THREE.Color(), []);
  useLife(near, (t) => {
    spots.forEach((_, i) => {
      const k = 1 + Math.sin(t * 1.7 + i * 1.3) * 0.16;
      bulbs.current?.setColorAt(i, c.setRGB(3 * k, 1.55 * k, 0.5 * k));
    });
    if (bulbs.current?.instanceColor) bulbs.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.plain}>
          <meshStandardMaterial color="#2a2622" roughness={0.9} />
        </mesh>
      ))}
      <instancedMesh ref={bulbs} args={[shape.bead, mat.glow, spots.length]} />
    </>
  );
}

/* ---------- Workshop: first builds ---------- */
function Workshop({ near }: { near: boolean }) {
  const cube = useRef<THREE.Group>(null);
  const code = useMemo(() => {
    const t = codeScreen().clone();
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 0.42);
    t.needsUpdate = true;
    return t;
  }, []);
  const kit = useMemo(() => {
    const k = new Kit(321);
    const f = k.fine;
    k.on('masonry', [0, -0.15, 0], [9.6, 0.6, 5]);
    // brick piers with boards between
    cladding(k, 9.1, 4.6, 2.9, 0.42, ['#a0714c', '#91653f', '#ac7d56', '#875d3c']);
    k.on('plain', [0, 0.4, -0.3], [8.9, 2.85, 3.7], '#1c1511');
    [-4.55, -1.6, 1.6, 4.55].forEach((x) => {
      k.on('masonry', [x, 0.3, 2.3], [0.55, 3.2, 0.5], '#d6b096');
      k.on('masonry', [x, 0.3, -2.3], [0.55, 3.2, 0.5], '#d6b096');
    });
    k.box('wood', [0, 3.42, 2.34], [9.8, 0.24, 0.24], '#5c4029');
    // saw-tooth roof: each tooth has a lit glass face and a tiled slope running down from it
    for (let t = 0; t < 4; t += 1) {
      const x = -3.6 + t * 2.4;
      const run = 2.4;
      const up = 1.75;
      const tilt = -Math.atan2(up, run);
      const len = Math.hypot(up, run);
      k.box('plain', [x, 3.42 + up / 2, 0], [len, 0.08, 5.1], '#26201b', [0, 0, tilt]);
      for (let i = 0; i < 9; i += 1) {
        for (let j = 0; j < 15; j += 1) {
          const s = -len / 2 + 0.17 + i * (len / 9);
          k.box('tile', [x + Math.cos(tilt) * s, 3.51 + up / 2 + Math.sin(tilt) * s, -2.45 + j * 0.35], [0.44, 0.05, 0.335], k.r.pick(TERRA), [0, 0, tilt + 0.07], k.r.range(0.78, 1.1));
        }
      }
      f.box('glow', [x - run / 2 - 0.02, 3.42 + up / 2, 0], [0.03, up - 0.25, 4.6], new THREE.Color(1.2, 0.62, 0.24));
      for (let j = 0; j < 7; j += 1) k.box('wood', [x - run / 2, 3.42 + up / 2, -2.35 + j * 0.78], [0.1, up, 0.09], '#5c4029');
      k.box('wood', [x - run / 2 + 0.02, 3.42 + up, 0], [0.2, 0.18, 5.3], '#5c4029');
      // boarded triangle on the front
      for (let i = 0; i < 7; i += 1) {
        const h = up * (1 - (i + 0.5) / 7);
        [2.36, -2.36].forEach((z) => k.on('wood', [x - run / 2 + ((i + 0.5) * run) / 7, 3.42, z], [run / 7 - 0.012, h, 0.08], '#a0714c', [0, 0, 0], k.r.range(0.85, 1.1)));
      }
    }
    // open doors and what you see inside
    f.box('glow', [0, 1.75, 1.58], [2.9, 2.5, 0.03], new THREE.Color(0.75, 0.36, 0.13));
    [-1, 1].forEach((s) => {
      k.within(s * 1.5, 0.45, 2.42, s * 1.05, () => {
        for (let i = 0; i < 5; i += 1) k.on('paint', [s * (0.16 + i * 0.29), 0, 0], [0.28, 2.45, 0.07], '#4d8580', [0, 0, 0], k.r.range(0.85, 1.05));
        [0.4, 2].forEach((y) => k.box('paint', [s * 0.74, y, 0.05], [1.45, 0.14, 0.05], '#3c6b66'));
        k.bar('paint', [s * 0.1, 0.45, 0.05], [s * 1.4, 1.95, 0.05], 0.13, '#3c6b66', 0.05);
      });
    });
    // bench with a laptop, tools on the wall
    k.on('wood', [0, 0.42, 1.95], [2.1, 0.78, 0.62], '#8a6440');
    k.on('wood', [0, 1.2, 1.95], [2.35, 0.08, 0.72], '#b58a5e');
    f.on('metal', [-0.4, 1.28, 2.05], [0.62, 0.03, 0.42], '#8b9496');
    for (let i = 0; i < 7; i += 1) f.box('metal', [-1.2 + i * 0.4, 2.55 - (i % 3) * 0.08, 1.63], [0.07, 0.42, 0.03], '#241d18', [0, 0, i * 0.2 - 0.5]);
    litWindow(k, { x: -3.05, y: 1.2, w: 1.7, h: 1.35, z: 2.32, glow: WARM, bars: 3 });
    litWindow(k, { x: 3.05, y: 1.2, w: 1.7, h: 1.35, z: 2.32, glow: WARM, bars: 3 });
    // chimney and hoist
    for (let y = 2.8; y < 6.6; y += 0.24) k.on('masonry', [5.15, y, -1.2], [0.92 + ((y * 10) % 2) * 0.03, 0.23, 0.92], '#d6b096', [0, 0, 0], k.r.range(0.75, 1.1));
    k.on('masonry', [5.15, 0, -1.2], [1.2, 2.9, 1.2], '#d6b096');
    k.box('wood', [-2.9, 3.7, 2.95], [0.18, 0.22, 1.5], '#6b4a30');
    f.bar('plain', [-2.9, 3.62, 3.5], [-2.9, 3.1, 3.5], 0.025, '#2a2622');
    f.put('metal', 'ring', [-2.9, 3, 3.5], 0.12, '#4a4f50');
    // stand for the turning cube: 3D websites
    k.on('wood', [2.5, 0.3, 3.1], [0.9, 0.62, 0.7], '#8a6440');
    return k;
  }, []);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.62, 0.62, 0.62)), []);
  useEffect(() => () => {
    edges.dispose();
    code.dispose();
  }, [edges, code]);
  useLife(near, (t) => {
    code.offset.y = (-t * 0.02) % 1;
    if (cube.current) cube.current.rotation.set(t * 0.3, t * 0.5, 0);
  });
  return (
    <Landmark id="creator-workshop">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <Panel map={code} at={[-0.4, 1.51, 1.87]} size={[0.6, 0.4]} turn={[-0.18, 0, 0]} glow={1.3} />
      <Panel map={sign('First builds', 512, 110, '#f3ead6', '#33261d', SERIF, 600)} at={[0, 3.42, 2.48]} size={[2.1, 0.44]} />
      <group ref={cube} position={[2.5, 1.55, 3.1]}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={new THREE.Color(1, 2, 1.8)} />
        </lineSegments>
        <mesh>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="#5eead4" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      </group>
    </Landmark>
  );
}

/** Name board hung on each installation */
function NameBoard({ text, at, w = 1.7 }: { text: string; at: Vec3; w?: number }) {
  return <Panel map={sign(text, 512, 110, '#f6eedb', '#24383b', SANS)} at={at} size={[w, w * 0.215]} />;
}

/* ---------- PRAGYA: documents in, chunks found, a grounded answer out ---------- */
const COLS = 5;
const ROWS = 5;
const PICKS = [[7, 13, 16], [2, 11, 18], [9, 14, 21], [5, 12, 23]];
function Pragya({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const chunks = useRef<THREE.InstancedMesh>(null);
  const pages = useRef<(THREE.Group | null)[]>([]);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const answer = useRef<THREE.MeshBasicMaterial>(null);
  const cell = (i: number): Vec3 => [-0.95 + (i % COLS) * 0.475, 3.55 - Math.floor(i / COLS) * 0.46, -0.72];
  const kit = useMemo(() => {
    const k = new Kit(331);
    const f = k.fine;
    k.cyl('masonry', [0, -0.1, 0], 2, 0.34);
    k.cyl('wood', [0, 0.24, 0], 1.82, 0.07, '#a97f55');
    // index cabinet
    k.on('wood', [0, 0.3, -0.98], [2.75, 3.7, 0.34], '#5c4029');
    [-1.32, 1.32].forEach((x) => k.on('wood', [x, 0.3, -0.84], [0.13, 3.85, 0.42], '#7d5a3a'));
    k.box('wood', [0, 4.12, -0.86], [2.95, 0.14, 0.52], '#7d5a3a');
    for (let r = 0; r <= ROWS; r += 1) k.box('wood', [0, 3.79 - r * 0.46, -0.76], [2.6, 0.04, 0.14], '#7d5a3a');
    // stack of source documents
    for (let i = 0; i < 9; i += 1) k.box('plain', [-1.5, 0.95 + i * 0.075, 0.62], [0.62, 0.06, 0.48], i % 3 ? '#efe6d0' : '#d9cba8', [0, k.r.range(-0.14, 0.14), 0]);
    k.on('wood', [-1.5, 0.3, 0.62], [0.78, 0.62, 0.62], '#8a6440');
    // belt and cutter
    k.box('plain', [-0.35, 0.98, 0.62], [1.75, 0.08, 0.5], '#2b2f31');
    [-1.1, 0.4].forEach((x) => [0.42, 0.82].forEach((z) => k.on('metal', [x, 0.3, z], [0.06, 0.66, 0.06], '#6b7678')));
    [0.34, 0.9].forEach((z) => k.on('brass', [0.12, 0.98, z], [0.1, 0.72, 0.08]));
    k.box('brass', [0.12, 1.72, 0.62], [0.16, 0.12, 0.68]);
    f.box('metal', [0.12, 1.5, 0.62], [0.03, 0.3, 0.46], '#dfe6e6');
    // answer desk
    k.on('wood', [1.35, 0.3, 0.7], [0.62, 0.86, 0.46], '#8a6440');
    k.box('wood', [1.35, 1.24, 0.72], [0.86, 0.06, 0.68], '#b58a5e', [0.5, 0, 0]);
    return k;
  }, []);
  const page = useMemo(
    () =>
      drawn('source-page', 128, 96, (g, r) => {
        g.fillStyle = '#f3ead4';
        g.fillRect(0, 0, 128, 96);
        g.fillStyle = 'rgba(60,55,48,0.6)';
        for (let y = 12; y < 88; y += 11) g.fillRect(10, y, r.range(60, 106), 4);
      }),
    []
  );
  const reply = useMemo(
    () =>
      drawn('answer', 160, 128, (g, r) => {
        g.fillStyle = '#fff6df';
        g.fillRect(0, 0, 160, 128);
        g.fillStyle = '#3a4a48';
        for (let y = 14; y < 74; y += 13) g.fillRect(12, y, r.range(90, 134), 5);
        g.fillStyle = '#1f8f80';
        [0, 1, 2].forEach((i) => g.fillRect(12 + i * 46, 92, 38, 20));
      }),
    []
  );
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    for (let i = 0; i < COLS * ROWS; i += 1) {
      d.position.set(...cell(i));
      d.scale.set(0.39, 0.34, 0.06);
      d.updateMatrix();
      chunks.current?.setMatrixAt(i, d.matrix);
      chunks.current?.setColorAt(i, c.setRGB(0.3, 0.26, 0.19));
    }
    if (chunks.current) {
      chunks.current.instanceMatrix.needsUpdate = true;
      chunks.current.computeBoundingSphere();
    }
  }, [d, c]);
  useLife(near, (t) => {
    const cycle = t / 5;
    const u = cycle % 1;
    const pick = PICKS[Math.floor(cycle) % PICKS.length];
    // search sweeps the shelves, then the best three stay lit
    for (let i = 0; i < COLS * ROWS; i += 1) {
      const sweep = Math.exp(-(((u * 2.4 - (i % COLS) / COLS - 0.1) * 6) ** 2)) * 0.35;
      const hit = pick.includes(i) ? THREE.MathUtils.smoothstep(u, 0.4, 0.5) * (1 - THREE.MathUtils.smoothstep(u, 0.93, 1)) : 0;
      chunks.current?.setColorAt(i, c.setRGB(0.3 + sweep + hit * 0.8, 0.26 + sweep * 1.5 + hit * 1.6, 0.19 + sweep * 1.4 + hit * 1.35));
    }
    if (chunks.current?.instanceColor) chunks.current.instanceColor.needsUpdate = true;
    pick.forEach((n, i) => {
      const [x, y, z] = cell(n);
      for (let j = 0; j < 4; j += 1) {
        const k = THREE.MathUtils.clamp((u - 0.5 - i * 0.05 - j * 0.02) / 0.28, 0, 1);
        d.position.set(x + (1.35 - x) * k, y + (1.35 - y) * k + Math.sin(k * Math.PI) * 0.5, z + (0.75 - z) * k);
        d.scale.setScalar(k > 0 && k < 1 ? 0.06 - j * 0.011 : 0);
        d.updateMatrix();
        sparks.current?.setMatrixAt(i * 4 + j, d.matrix);
      }
    });
    if (sparks.current) sparks.current.instanceMatrix.needsUpdate = true;
    const lit = THREE.MathUtils.smoothstep(u, 0.72, 0.82) * (1 - THREE.MathUtils.smoothstep(u, 0.95, 1));
    answer.current?.color.setScalar(0.35 + lit * 0.95);
    pages.current.forEach((g, i) => {
      if (!g) return;
      const k = (t * 0.16 + i / 3) % 1;
      const cut = k > 0.72;
      g.position.set(-1.35 + k * 1.75, 1.06, 0.62);
      g.visible = k > 0.02;
      g.children.forEach((m, j) => {
        m.position.x = (j - 1) * (cut ? 0.2 + (k - 0.72) * 0.35 : 0.145);
        m.scale.y = 1;
      });
    });
  });
  return (
    <Landmark id="project-pragya">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={chunks} args={[shape.box, mat.glow, COLS * ROWS]} />
      <instancedMesh ref={sparks} args={[shape.bead, mat.glow, 12]} frustumCulled={false}>
        <meshBasicMaterial color={new THREE.Color(1.1, 2.4, 2)} />
      </instancedMesh>
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => (pages.current[i] = g)}>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[(j - 1) * 0.145, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.14, 0.36]} />
              <meshStandardMaterial map={page} side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[1.35, 1.29, 0.74]} rotation={[0.5 - Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.66, 0.52]} />
        <meshBasicMaterial ref={answer} map={reply} />
      </mesh>
      <NameBoard text="PRAGYA" at={[0, 4.42, -0.62]} />
    </Landmark>
  );
}

/* ---------- KAVACH: messages pass a gate, a risky one is held with a warning ---------- */
const shield = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 1.5);
  s.quadraticCurveTo(0.85, 1.4, 1.2, 1.1);
  s.lineTo(1.12, 0.1);
  s.quadraticCurveTo(0.85, -0.95, 0, -1.5);
  s.quadraticCurveTo(-0.85, -0.95, -1.12, 0.1);
  s.lineTo(-1.2, 1.1);
  s.quadraticCurveTo(-0.85, 1.4, 0, 1.5);
  return new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
})();
const bubble = (key: string, glyph: string, risky = false) =>
  drawn(`bubble-${key}`, 192, 144, (g) => {
    g.clearRect(0, 0, 192, 144);
    g.fillStyle = risky ? '#f7c48f' : '#eef4ee';
    g.beginPath();
    g.roundRect(6, 6, 180, 106, 20);
    g.fill();
    g.beginPath();
    g.moveTo(40, 108);
    g.lineTo(44, 140);
    g.lineTo(82, 108);
    g.fill();
    g.fillStyle = risky ? '#8f3a17' : '#23504c';
    g.font = `700 58px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(glyph, 50, 60);
    [0, 1, 2].forEach((i) => g.fillRect(88, 32 + i * 21, [78, 62, 70][i], 8));
  });
function Kavach({ near }: { near: boolean }) {
  const slips = useRef<(THREE.Mesh | null)[]>([]);
  const crest = useRef<THREE.MeshStandardMaterial>(null);
  const alarm = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const k = new Kit(341);
    const f = k.fine;
    k.cyl('masonry', [0, -0.1, 0], 1.85, 0.32);
    // belt
    k.box('plain', [0, 0.92, 0], [3.5, 0.1, 0.72], '#2b2f31');
    k.box('wood', [0, 0.8, 0], [3.6, 0.14, 0.82], '#7d5a3a');
    for (let i = 0; i < 9; i += 1) f.put('metal', 'pole', [-1.6 + i * 0.4, 0.975, 0], [0.045, 0.7, 0.045], '#8b9496', [Math.PI / 2, 0, 0]);
    [-1.5, 1.5].forEach((x) => [-0.3, 0.3].forEach((z) => k.on('wood', [x, 0.2, z], [0.12, 0.62, 0.12], '#7d5a3a')));
    // gate
    [-0.62, 0.62].forEach((z) => {
      k.on('plaster', [0, 0.2, z * 1.12], [0.3, 2.35, 0.26], '#d9cfbd');
      [-1, 1].forEach((e) => f.box('glow', [e * 0.16, 1.45, z * 1.12], [0.02, 1.5, 0.06], new THREE.Color(0.4, 1.4, 1.2)));
    });
    k.on('plaster', [0, 2.5, 0], [0.5, 0.34, 1.75], '#d9cfbd');
    return k;
  }, []);
  const maps = useMemo(() => [bubble('a', 'A'), bubble('ta', 'அ'), bubble('hi', 'अ'), bubble('risk', '₹', true)], []);
  const warn = useMemo(
    () =>
      drawn('why-flagged', 256, 200, (g) => {
        g.fillStyle = '#3a1d0e';
        g.fillRect(0, 0, 256, 200);
        g.fillStyle = '#ffb067';
        g.beginPath();
        g.moveTo(52, 24);
        g.lineTo(92, 92);
        g.lineTo(12, 92);
        g.fill();
        g.fillStyle = '#3a1d0e';
        g.fillRect(48, 46, 8, 24);
        g.fillRect(48, 76, 8, 8);
        g.fillStyle = '#ffd9b0';
        g.font = `700 34px ${SANS}`;
        g.fillText('Why?', 110, 74);
        [0, 1, 2].forEach((i) => {
          g.fillStyle = '#ffb067';
          g.fillRect(16, 116 + i * 26, 12, 12);
          g.fillStyle = '#ffd9b0';
          g.fillRect(40, 118 + i * 26, [180, 140, 164][i], 8);
        });
      }),
    []
  );
  useLife(near, (t) => {
    let held = 0;
    slips.current.forEach((m, i) => {
      if (!m) return;
      const u = (t * 0.085 + i / 4) % 1;
      m.position.set(-1.75 + u * 3.5, 1.42 + Math.sin(t * 2 + i) * 0.02, 0.05);
      m.scale.setScalar(THREE.MathUtils.smoothstep(u, 0, 0.06) * (1 - THREE.MathUtils.smoothstep(u, 0.94, 1)));
      if (i === 3 && u > 0.42) {
        // held in the gate until its warning has been read
        const k = THREE.MathUtils.smoothstep(u, 0.42, 0.5);
        const out = THREE.MathUtils.smoothstep(u, 0.9, 1);
        m.position.set(-0.28 + k * 0.1, 1.42 + k * 0.16, 0.05 + k * 0.95);
        m.scale.setScalar(1 + k * 0.25 - out * 1.25);
        held = k * (1 - out);
      }
    });
    if (crest.current) {
      crest.current.color.setRGB(0.05 + held * 0.75, 0.3 - held * 0.06, 0.27 - held * 0.22);
      crest.current.emissive.setRGB(held * (0.9 + Math.sin(t * 6) * 0.25), held * 0.3, 0);
    }
    if (alarm.current) {
      alarm.current.scale.setScalar(Math.max(0.001, held));
      alarm.current.visible = held > 0.02;
    }
  });
  return (
    <Landmark id="project-kavach">
      <HitArea size={[2.8, 4.2, 2.8]} />
      <group rotation={[0, 0.72, 0]}>
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <mesh geometry={shield} position={[0, 3.5, 0]} rotation={[0, -0.72, 0]} scale={0.5} castShadow>
        <meshStandardMaterial ref={crest} color="#1f8278" roughness={0.45} metalness={0.3} />
      </mesh>
      {maps.map((m, i) => (
        <mesh key={i} ref={(g) => (slips.current[i] = g)} rotation={[0, -0.5, 0]} castShadow>
          <planeGeometry args={[0.78, 0.585]} />
          <meshStandardMaterial map={m} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.7} emissive={i === 3 ? '#a04a12' : '#000000'} />
        </mesh>
      ))}
      <group ref={alarm} position={[1.02, 2.15, 0.85]} rotation={[0, -0.6, 0]}>
        <Panel map={warn} at={[0, 0, 0]} size={[1.25, 0.98]} glow={1.15} />
      </group>
      </group>
      <NameBoard text="KAVACH" at={[0, 0.42, 1.72]} w={1.5} />
    </Landmark>
  );
}

/* ---------- SAFEWAY: a map table where water rises and the route goes round it ---------- */
const relief = (x: number, z: number) => {
  const river = Math.abs(z * 0.86 + x * 0.32 + Math.sin(x * 1.8) * 0.22);
  return 0.08 + Math.min(0.3, river * 0.36) + noise(x * 2.2 + 5, 3, z * 2.2) * 0.075 + Math.max(0, 0.42 - Math.hypot(x + 0.62, z + 0.92) * 0.6) + Math.max(0, 0.34 - Math.hypot(x - 1, z - 0.62) * 0.6);
};
const START: [number, number] = [-1.1, 0.72];
const END: [number, number] = [0.86, -0.88];
const SAFE: [number, number][] = [START, [-0.6, 1.02], [0.1, 1.08], [0.8, 0.95], [1.32, 0.42], [1.42, -0.18], [1.2, -0.62], END];
const SHORT: [number, number][] = [START, [-0.6, 0.34], [-0.1, -0.02], [0.4, -0.44], END];
function Safeway({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const water = useRef<THREE.Mesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const blocked = useRef<THREE.MeshBasicMaterial>(null);
  const kit = useMemo(() => {
    const k = new Kit(351);
    const f = k.fine;
    k.cyl('masonry', [0, -0.1, 0], 1.85, 0.3);
    k.cyl('wood', [0, 0.2, 0], 0.62, 0.62, '#7d5a3a', 'taper');
    k.cyl('wood', [0, 0.8, 0], 1.82, 0.16, '#8a6440');
    // houses on the high ground, graph nodes along the roads
    [[-0.75, -0.75], [-0.45, -1], [-0.85, -1.1], [0.95, 0.72], [1.15, 0.5], [-1.2, 0.9]].forEach(([x, z]) => {
      const y = 0.96 + relief(x, z);
      f.on('plain', [x, y, z], [0.15, 0.12, 0.13], '#f0e4cb');
      f.put('plain', 'cone', [x, y + 0.16, z], [0.12, 0.1, 0.12], '#c4694a', [0, 0.78, 0]);
    });
    [...SAFE, ...SHORT.slice(1, -1), [-0.2, 0.7], [0.5, 0.5], [0.1, -0.95], [-1.3, 0.1]].forEach(([x, z]) => f.put('glow', 'bead', [x, 0.99 + relief(x, z), z], 0.036, new THREE.Color(0.9, 0.95, 0.85)));
    // pins
    ([[START, '#2f8f84'], [END, '#d8623c']] as const).forEach(([[x, z], c]) => {
      const y = 0.98 + relief(x, z);
      k.put('gloss', 'cone', [x, y + 0.24, z], [0.11, 0.42, 0.11], c, [Math.PI, 0, 0]);
      k.put('gloss', 'ball', [x, y + 0.52, z], 0.165, c);
      f.put('plain', 'bead', [x, y + 0.54, z + 0.12], 0.07, '#fff6e2');
    });
    // sign post
    k.cyl('wood', [0, 0.1, -1.72], 0.07, 4, '#6b4a30', 'pole');
    k.box('wood', [0, 3.62, -1.7], [2, 0.62, 0.08], '#5c4029');
    k.put('gloss', 'cone', [0, 4.42, -1.72], [0.3, 0.78, 0.3], '#d8623c', [Math.PI, 0, 0]);
    k.put('gloss', 'ball', [0, 4.92, -1.72], 0.37, '#d8623c');
    k.put('plain', 'ball', [0, 4.96, -1.45], 0.17, '#fff6e2');
    return k;
  }, []);
  const map = useMemo(() => {
    const g = new THREE.CircleGeometry(1.68, 44, 0, Math.PI * 2);
    const ring = new THREE.RingGeometry(0.001, 1.68, 56, 18);
    g.dispose();
    const p = ring.attributes.position;
    const col: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i);
      const z = -p.getY(i);
      const h = relief(x, z);
      p.setXYZ(i, x, h, z);
      c.set('#b9a06c').lerp(new THREE.Color('#5f8a45'), THREE.MathUtils.smoothstep(h, 0.14, 0.32)).lerp(new THREE.Color('#dcd6bd'), THREE.MathUtils.smoothstep(h, 0.5, 0.75));
      col.push(c.r, c.g, c.b);
    }
    ring.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    ring.computeVertexNormals();
    return ring;
  }, []);
  const [safe, short] = useMemo(() => {
    const line = (pts: [number, number][], r: number) => {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
      const p = c.getPoints(40).map((q) => q.setY(0.985 + relief(q.x, q.z) + 0.02));
      return { p, g: tube(p, p.map(() => r), 5) };
    };
    return [line(SAFE, 0.026), line(SHORT, 0.02)];
  }, []);
  useEffect(() => () => {
    map.dispose();
    safe.g.dispose();
    short.g.dispose();
  }, [map, safe, short]);
  const d = useMemo(() => new THREE.Object3D(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useLife(near, (t) => {
    const flood = 0.5 - 0.5 * Math.cos(t * 0.35);
    if (water.current) water.current.position.y = 1.1 + flood * 0.16;
    blocked.current?.color.setRGB(0.55 + flood * 1.3, 0.5 - flood * 0.36, 0.42 - flood * 0.36);
    for (let i = 0; i < 16; i += 1) {
      const u = ((t * 0.09 + i / 16) % 1) * 40;
      const a = Math.floor(u);
      v.copy(safe.p[a]).lerp(safe.p[Math.min(40, a + 1)], u - a);
      d.position.copy(v).setY(v.y + 0.03);
      d.scale.setScalar(0.046);
      d.updateMatrix();
      beads.current?.setMatrixAt(i, d.matrix);
    }
    if (beads.current) beads.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <Landmark id="project-safeway">
      <HitArea size={[3.4, 5, 3.4]} />
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <mesh geometry={map} position={[0, 0.96, 0]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={water} position={[0, 1.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.62, 40]} />
        <meshStandardMaterial color="#2f8fa3" roughness={0.12} transparent opacity={0.78} />
      </mesh>
      <mesh geometry={safe.g}>
        <meshBasicMaterial color={new THREE.Color(0.35, 1.1, 0.95)} />
      </mesh>
      <mesh geometry={short.g}>
        <meshBasicMaterial ref={blocked} />
      </mesh>
      <instancedMesh ref={beads} args={[shape.bead, mat.glow, 16]} frustumCulled={false}>
        <meshBasicMaterial color={new THREE.Color(1.6, 2.8, 2.4)} />
      </instancedMesh>
      <NameBoard text="SAFEWAY" at={[0, 3.62, -1.65]} w={1.8} />
    </Landmark>
  );
}

/* ---------- NAMMA QUEUE: tokens, a counter, and a line that moves ---------- */
const PEOPLE = 6;
const SHIRTS = ['#cf6e47', '#2f7a72', '#d9a94f', '#5a6f8a', '#8c5a6a', '#6d8a45'];
function NammaQueue({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const tags = useRef<THREE.InstancedMesh>(null);
  const board = useRef<THREE.MeshBasicMaterial>(null);
  const numbers = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) =>
        drawn(`serving-${i + 1}`, 320, 160, (g) => {
          g.fillStyle = '#10211f';
          g.fillRect(0, 0, 320, 160);
          g.fillStyle = '#8fb7b0';
          g.font = `600 30px ${SANS}`;
          g.textAlign = 'center';
          g.fillText('Now serving', 160, 42);
          g.fillStyle = '#ffc27d';
          g.font = `700 92px ${MONO}`;
          g.fillText(`0${i + 1}`, 160, 134);
        })
      ),
    []
  );
  const kit = useMemo(() => {
    const k = new Kit(361);
    const f = k.fine;
    k.on('wood', [0, 0, 0], [4.4, 0.16, 2.9], '#a97f55');
    // counter with an awning
    k.on('wood', [1.35, 0.16, -0.5], [1.35, 1, 0.75], '#7d5a3a');
    k.on('wood', [1.35, 1.14, -0.45], [1.55, 0.09, 0.95], '#c39a6b');
    [0.62, 2.08].forEach((x) => k.on('wood', [x, 0.16, -1], [0.11, 2.5, 0.11], '#6b4a30'));
    [0.62, 2.08].forEach((x) => k.on('wood', [x, 0.16, 0.12], [0.09, 2.15, 0.09], '#6b4a30'));
    k.on('plain', [1.35, 0.16, -1], [1.42, 2.45, 0.06], '#33544f');
    for (let i = 0; i < 8; i += 1) k.box('plain', [0.55 + i * 0.23, 2.48, -0.42], [0.225, 0.04, 1.65], i % 2 ? '#f3e8d2' : '#cf6e47', [0.26, 0, 0]);
    for (let i = 0; i < 8; i += 1) f.put('plain', 'pole', [0.55 + i * 0.23, 2.27, 0.38], [0.112, 0.02, 0.112], i % 2 ? '#f3e8d2' : '#cf6e47', [Math.PI / 2, 0, 0]);
    // token machine
    k.on('gloss', [-1.95, 0.16, -0.75], [0.42, 1.25, 0.36], '#2f7a72');
    f.on('glow', [-1.95, 1.08, -0.56], [0.28, 0.18, 0.02], new THREE.Color(1.6, 1.1, 0.5));
    f.on('plain', [-1.95, 0.86, -0.52], [0.16, 0.13, 0.02], '#fbf3dd');
    // rail and a bench for waiting without standing
    [-1.5, -0.7, 0.1].forEach((x) => k.cyl('brass', [x, 0.16, 0.95], 0.03, 0.8, '#ffffff', 'pole'));
    k.bar('plain', [-1.5, 0.92, 0.95], [0.1, 0.92, 0.95], 0.035, '#a8472f');
    k.box('wood', [-0.75, 0.58, -1.05], [1.7, 0.07, 0.42], '#c39a6b');
    [-1.4, -0.1].forEach((x) => k.on('wood', [x, 0.16, -1.05], [0.09, 0.4, 0.36], '#7d5a3a'));
    return k;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < PEOPLE; i += 1) {
      bodies.current?.setColorAt(i, c.set(SHIRTS[i]));
      heads.current?.setColorAt(i, c.set(['#8a5a3c', '#a06f4a', '#74482e'][i % 3]));
      tags.current?.setColorAt(i, c.set('#fbf3dd'));
    }
  }, []);
  useLife(near, (t) => {
    const beat = t / 3.2;
    const n = Math.floor(beat);
    const step = THREE.MathUtils.smoothstep(beat - n, 0.62, 1);
    if (board.current && board.current.map !== numbers[n % 9]) {
      board.current.map = numbers[n % 9];
      board.current.needsUpdate = true;
    }
    for (let i = 0; i < PEOPLE; i += 1) {
      // place 0 is at the counter; everyone moves up one place per beat
      const place = (((i - n) % PEOPLE) + PEOPLE) % PEOPLE - step;
      const x = 1.15 - Math.max(place, -0.4) * 0.66;
      const leave = place < 0 ? -place : 0;
      const hop = Math.abs(Math.sin(step * Math.PI * 2)) * 0.05;
      const s = Math.min(1, (PEOPLE - 1 - place) * 3 + 0.001) * (1 - leave);
      d.rotation.set(0, 0, 0);
      d.position.set(x, 0.16 + 0.42 * s + hop, 0.42 + leave * 0.6);
      d.scale.set(0.19 * s, 0.84 * s, 0.16 * s);
      d.updateMatrix();
      bodies.current?.setMatrixAt(i, d.matrix);
      d.position.y = 0.16 + 1 * s + hop;
      d.scale.setScalar(0.155 * s);
      d.updateMatrix();
      heads.current?.setMatrixAt(i, d.matrix);
      d.position.set(x, 0.16 + 0.55 * s + hop, 0.42 + leave * 0.6 + 0.17);
      d.scale.set(0.17 * s, 0.13 * s, 0.02);
      d.updateMatrix();
      tags.current?.setMatrixAt(i, d.matrix);
    }
    [bodies, heads, tags].forEach((r) => r.current && (r.current.instanceMatrix.needsUpdate = true));
  });
  return (
    <Landmark id="project-namma-queue">
      <HitArea size={[4.2, 2.9, 2.7]} />
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={bodies} args={[shape.taper, mat.plain, PEOPLE]} castShadow frustumCulled={false} />
      <instancedMesh ref={heads} args={[shape.ball, mat.plain, PEOPLE]} castShadow frustumCulled={false} />
      <instancedMesh ref={tags} args={[shape.box, mat.plain, PEOPLE]} frustumCulled={false} />
      <mesh position={[1.35, 1.62, -0.95]}>
        <planeGeometry args={[1.2, 0.6]} />
        <meshBasicMaterial ref={board} map={numbers[0]} />
      </mesh>
      <NameBoard text="NAMMA QUEUE" at={[1.35, 2.86, 0.02]} w={1.7} />
    </Landmark>
  );
}

const TREES: TreeSpot[] = [
  { x: -6, z: -9.6, s: 1.2, shape: 0, tint: '#8a9a45' },
  { x: 6.4, z: -9.6, s: 1.15, shape: 2, tint: '#a09a45' },
  { x: -11.9, z: -3.2, s: 0.85, shape: 1, tint: '#93994a' },
  { x: 12, z: -2.9, s: 0.8, shape: 1, tint: '#a8a04c' },
  { x: 11.2, z: 4.6, s: 0.85, shape: 0, tint: '#8b9c48' },
  { x: 0.4, z: -10.9, s: 0.9, shape: 1, tint: '#87943f' },
];
const BUSHES: [number, number, number][] = [
  [-6.8, -7.2, 0.6], [6.6, -8, 0.5], [-8.9, 6.6, 0.55], [2.6, 10.3, 0.5], [-2, 11, 0.42], [-11.8, 2, 0.45], [9.7, 7, 0.4],
];

/** 03 The Creator: a village of makers and four machines that do what the projects do. */
export const Creator = memo(function Creator({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root);
  const { q } = useShared();
  const town = useMemo(village, []);
  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[10.8, 3.2, 0.55], [-7.4, 8.4, 0.5], [5.6, 9.6, 0.62], [-12, -1, 0.5], [3.2, -11.2, 0.6]]} falls={[0.95]} vines={52} roots={22} />
      <Cascade land={land} angle={0.95} width={0.4} near={near} from={1.2} />
      {stage > 1 && (
        <>
          <Build kit={town} />
          <group visible={near}>
            <Build kit={town.fine} fine />
          </group>
          <Workshop near={near} />
          <Pragya near={near} />
          <Kavach near={near} />
          <Safeway near={near} />
          <NammaQueue near={near} />
          <StringLights near={near} />
          <Lamp island={I} at={[0, 1.9, -2.2]} colour="#ffb765" power={12} distance={8} order={0} steady />
          <Lamp island={I} at={[-8.4, 2.4, 1.2]} colour="#ffd9a6" power={6} distance={6} order={1} steady />
          <Lamp island={I} at={[8.8, 2.3, 1.2]} colour="#ffc489" power={6} distance={6} order={2} steady />
          <Lamp island={I} at={[-3.3, 2.6, 3.4]} colour="#ffd0a0" power={5} distance={5} order={3} steady />
          <Lamp island={I} at={[3.4, 2.8, 3.2]} colour="#ffd0a0" power={5} distance={5} order={4} steady />
        </>
      )}
      {stage > 2 && (
        <>
          <Plants land={land} near={near} trees={TREES} bushes={BUSHES} grass={8600} tall={0.9}
            flowers={[[-7.4, 5.4, 1.1, ['#ffd98a', '#fff0cf']], [7.4, 5.6, 1.1, ['#f2a37e', '#ffd2a8']], [0.4, 9.3, 1.5, ['#fff3dc', '#ffd98a']], [-4.4, 8.8, 1, ['#f0b48c']], [10.2, 1.6, 0.8, ['#fff3dc']]]} />
          <group visible={near}>
            <SoftParticles seed={31} count={Math.round(20 * q.particles)} origin={[5.15, 6.9, -6.8]} scatter={[0.14, 0.05, 0.14]} drift={[-2.2, 3.4, 0.5]} life={7} size={[0.4, 2.4]} colour="#b9b0a6" opacity={0.32} />
          </group>
        </>
      )}
    </group>
  );
});
