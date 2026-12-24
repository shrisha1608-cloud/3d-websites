import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cascade, Panel, Pool, useLife, useNear, type IslandProps } from '../kit/bits';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { drawn, sign, MONO, SANS } from '../kit/screens';
import { useShared } from '../kit/shared';
import { Landmark } from '../Landmark';
import { trailOn } from '../layout';
import type { Vec3 } from '../places';

const I = 4;
const trail = trailOn(I);
const zones: Zone[] = [
  { x: 0, z: -2.6, r: 4.6, shade: true },
  { x: 0, z: -6.4, hx: 6, hz: 2.2, shade: true },
  { x: -6.6, z: 0.6, r: 2.4, shade: true },
  { x: 6.6, z: 0.6, r: 2.4, shade: true },
];
const land = makeLand({ index: I, seed: 5, zones, hills: [[-8.6, 5.2, 0.55, 1.6], [8.8, 5.4, 0.6, 1.6], [0, 9.8, 0.35, 2]], roll: 0.26, lobes: [0.03, 7], depth: 1.7, columns: true });
const TINT = { grassA: '0.026, 0.070, 0.040', grassB: '0.066, 0.128, 0.060', dry: '0.105, 0.150, 0.070', earthA: '0.080, 0.088, 0.090', earthB: '0.165, 0.175, 0.170', rock: '0.62, 0.72, 0.80' };
const PALE = '#dfe2dd';
const DARK = '#23302f';
const STEEL = '#46565a';
const TEAL = new THREE.Color(0.35, 1.5, 1.25);

/* ---------- The lab: a long curved building behind the sculpture ---------- */
function lab() {
  const k = new Kit(501);
  const f = k.fine;
  const R = 11.5;
  const cz = -5.6 + R - 1.4;
  const n = 17;
  for (let i = 0; i < n; i += 1) {
    const a = -0.62 + (i / (n - 1)) * 1.24;
    k.within(Math.sin(a) * R, 0, cz - Math.cos(a) * R, -a, () => {
      const w = 0.9;
      k.on('concrete', [0, -0.1, 0], [w, 0.4, 3], PALE);
      k.on('plain', [0, 0.3, -0.35], [w, 2.75, 1.9], '#1a2424');
      f.on('glow', [0, 0.45, 0.66], [w, 2.2, 0.02], new THREE.Color(0.34, 0.16, 0.06).lerp(new THREE.Color(0.04, 0.2, 0.18), (Math.sin(i * 1.7) + 1) * 0.35));
      // what stands behind the glass: racks and benches
      if (i % 3 === 0) f.on('plain', [0.05, 0.35, 0.72], [0.5, 1.7, 0.16], '#1d2a2b');
      else f.on('plain', [0, 0.35, 0.74], [w, 0.62, 0.18], '#3a4a48');
      if (i % 3 === 0) for (let j = 0; j < 5; j += 1) f.box('glow', [0.05, 0.65 + j * 0.28, 0.81], [0.36, 0.03, 0.01], TEAL);
      k.on('glass', [0, 0.3, 1.05], [w, 2.7, 0.03]);
      k.on('metal', [-w / 2, 0.3, 1.05], [0.07, 2.75, 0.14], STEEL);
      k.on('concrete', [0, 3.05, 0.1], [w + 0.06, 0.34, 3.3], PALE);
      f.box('glow', [0, 3.03, 1.6], [w + 0.05, 0.035, 0.05], new THREE.Color(0.5, 1.9, 1.6));
      // planted roof
      k.on('soil', [0, 3.36, -0.1], [w, 0.12, 2.5]);
      if (i % 4 === 2) k.box('gloss', [0, 3.75, -0.3], [0.8, 0.05, 1.2], '#1d3550', [0.45, 0, 0]);
    });
  }
  [-0.665, 0.665].forEach((a) => k.within(Math.sin(a) * R, 0, cz - Math.cos(a) * R, -a, () => k.on('concrete', [0, -0.1, 0.05], [0.3, 3.6, 3.3], PALE)));
  // dark paving with fine lines of light that all lead to the sculpture
  trail.forEach((p, i) => {
    const m = trail[Math.min(trail.length - 1, i + 1)];
    const q = trail[Math.max(0, i - 1)];
    const yaw = Math.atan2(m.x - q.x, m.z - q.z);
    const y = land.height(p.x, p.z);
    for (let c = -1; c <= 1; c += 1) k.put('flag', 'box', [p.x + Math.cos(yaw) * c * 0.62, y + 0.02 + k.r.range(0, 0.03), p.z - Math.sin(yaw) * c * 0.62], [0.58, 0.12, 0.8], '#8fa3a6', [0, yaw, 0], k.r.range(0.75, 1.1));
  });
  const wire = (pts: [number, number][]) =>
    pts.slice(1).forEach(([x, z], i) => {
      const [ax, az] = pts[i];
      const len = Math.hypot(x - ax, z - az);
      f.box('glow', [(x + ax) / 2, 0.075, (z + az) / 2], [0.055, 0.02, len + 0.05], new THREE.Color(0.3, 1.25, 1.05), [0, Math.atan2(x - ax, z - az), 0]);
    });
  wire([[-4.4, 0.6], [-3.2, 0.6], [-2.4, -0.3]]);
  wire([[4.4, 0.6], [3.2, 0.6], [2.4, -0.3]]);
  wire([[-0.4, 5.1], [-0.4, 3.2], [-0.15, 2.5], [-0.15, 1.7]]);
  wire([[0.4, 5.1], [0.4, 3], [0.15, 2.3], [0.15, 1.7]]);
  // light bollards
  ([[-3.6, 4.4], [3.6, 4.2], [-7.4, 4.2], [7.6, 3.9]] as const).forEach(([x, z]) => {
    k.cyl('metal', [x, land.height(x, z) - 0.1, z], 0.07, 0.95, DARK, 'pole');
    f.cyl('glow', [x, land.height(x, z) + 0.72, z], 0.085, 0.16, new THREE.Color(0.6, 2.1, 1.8), 'pole');
  });
  return k;
}

/* ---------- Neural network: a signal runs through it, layer by layer ---------- */
const LAYERS = [4, 6, 7, 6, 3];
const SPREAD = 1.75;
const nodes: { p: THREE.Vector3; layer: number }[] = [];
LAYERS.forEach((n, l) => {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + l * 0.5;
    const r = n * 0.215;
    nodes.push({ layer: l, p: new THREE.Vector3((l - 2) * SPREAD, 4.05 + Math.cos(a) * r, Math.sin(a) * r * 0.85) });
  }
});
const links: [number, number, number][] = [];
nodes.forEach((a, i) =>
  nodes.forEach((b, j) => {
    if (b.layer === a.layer + 1) links.push([i, j, a.layer]);
  })
);
function Network({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const beads = useRef<THREE.InstancedMesh>(null);
  const wires = useRef<THREE.InstancedMesh>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const k = new Kit(511);
    const f = k.fine;
    k.cyl('concrete', [0, -0.15, 0], 4.3, 0.32, PALE);
    k.cyl('plain', [0, 0.12, 0], 3.9, 0.12, '#1b2627');
    f.halo(0, 0.25, 0, 3.92, new THREE.Color(0.35, 1.7, 1.45));
    // two leaning masts and the rings that hold each layer
    LAYERS.forEach((n, l) => {
      const x = (l - 2) * SPREAD;
      const r = n * 0.215 + 0.42;
      k.put('brass', 'ring', [x, 4.05, 0], [r * 0.85, r, 0.75], '#ffffff', [0, Math.PI / 2, 0]);
      k.bar('metal', [x, 0.2, 0], [x, 4.05 - r, 0], 0.1, STEEL, 0.1, 'pole');
      k.cyl('metal', [x, 0.2, 0], 0.3, 0.16, STEEL, 'taper');
    });
    return k;
  }, []);
  const c = useMemo(() => new THREE.Color(), []);
  const d = useMemo(() => new THREE.Object3D(), []);
  // Only a readable share of the links carries a travelling pulse.
  const live = useMemo(() => links.filter((_, i) => i % 3 === 0), []);
  useEffect(() => {
    nodes.forEach((n, i) => {
      d.position.copy(n.p);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(0.17);
      d.updateMatrix();
      beads.current?.setMatrixAt(i, d.matrix);
      beads.current?.setColorAt(i, c.setRGB(0.3, 0.8, 0.7));
    });
    const up = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    links.forEach(([a, b], i) => {
      v.copy(nodes[b].p).sub(nodes[a].p);
      const len = v.length();
      d.position.copy(nodes[a].p).addScaledVector(v, 0.5);
      d.quaternion.setFromUnitVectors(up, v.normalize());
      d.scale.set(0.012, len, 0.012);
      d.updateMatrix();
      wires.current?.setMatrixAt(i, d.matrix);
      wires.current?.setColorAt(i, c.setRGB(0.1, 0.22, 0.21));
    });
    [beads.current, wires.current].forEach((m) => {
      if (!m) return;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }, [c, d]);
  useLife(near, (t) => {
    const u = ((t * 0.62) % 6) - 0.5;
    nodes.forEach((n, i) => {
      const k = Math.exp(-(((u - n.layer) * 2.2) ** 2)) * (0.35 + 0.65 * Math.abs(Math.sin(i * 7.3 + Math.floor(t * 0.103) * 2.1)));
      // the last layer answers in warm light
      if (n.layer === LAYERS.length - 1) c.setRGB(0.35 + k * 3, 0.45 + k * 1.3, 0.35 + k * 0.2);
      else c.setRGB(0.18 + k * 1.2, 0.5 + k * 2.4, 0.45 + k * 2);
      beads.current?.setColorAt(i, c);
    });
    links.forEach(([, , l], i) => {
      const k = Math.exp(-(((u - l - 0.5) * 2.2) ** 2)) * ((i * 37) % 10 > 5 ? 1 : 0.25);
      wires.current?.setColorAt(i, c.setRGB(0.07 + k * 0.4, 0.16 + k * 1.1, 0.155 + k * 0.95));
    });
    live.forEach(([a, b, l], i) => {
      const k = THREE.MathUtils.clamp(u - l + ((i * 13) % 7) * 0.02, 0, 1);
      d.position.lerpVectors(nodes[a].p, nodes[b].p, k);
      d.quaternion.identity();
      d.scale.setScalar(k > 0 && k < 1 ? 0.055 : 0);
      d.updateMatrix();
      pulses.current?.setMatrixAt(i, d.matrix);
    });
    [beads.current, wires.current].forEach((m) => m?.instanceColor && (m.instanceColor.needsUpdate = true));
    if (pulses.current) pulses.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <Landmark id="ai-network">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={wires} args={[shape.pole, mat.glow, links.length]} />
      <instancedMesh ref={beads} args={[shape.ball, mat.glow, nodes.length]} />
      <instancedMesh ref={pulses} args={[shape.bead, mat.glow, live.length]} frustumCulled={false}>
        <meshBasicMaterial color={new THREE.Color(1.6, 3, 2.6)} />
      </instancedMesh>
    </Landmark>
  );
}

/* ---------- RAG: curved shelves of documents; the right ones slide out and light the desk ---------- */
const SHELVES = 5;
const PER = 26;
const FOUND = [[7, 58, 101], [30, 71, 112], [16, 63, 92], [40, 83, 120]];
function RagShelves({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const files = useRef<THREE.InstancedMesh>(null);
  const beam = useRef<THREE.InstancedMesh>(null);
  const page = useRef<THREE.MeshBasicMaterial>(null);
  const spots = useMemo(() => {
    const k = new Kit(521);
    return Array.from({ length: SHELVES * PER }, (_, i) => {
      const s = Math.floor(i / PER);
      const a = -0.92 + ((i % PER) + 0.5) * (1.84 / PER);
      return { a, y: 0.62 + s * 0.74, h: k.r.range(0.44, 0.6), tone: k.r.pick(['#d8d2c2', '#c9a677', '#8fa8a4', '#e6dcc6', '#6f8f8c', '#b9805c']) };
    });
  }, []);
  const RAD = 1.95;
  const kit = useMemo(() => {
    const k = new Kit(522);
    const f = k.fine;
    k.cyl('concrete', [0, -0.1, 0], 2.3, 0.28, PALE);
    for (let i = 0; i < 13; i += 1) {
      const a = -0.98 + (i / 12) * 1.96;
      k.within(Math.sin(a) * (RAD + 0.12), 0, -Math.cos(a) * (RAD + 0.12) + 0.35, -a, () => {
        k.on('wood', [0, 0.18, -0.2], [0.36, 4.05, 0.05], '#5f4a38');
        for (let s = 0; s <= SHELVES; s += 1) k.box('wood', [0, 0.58 + s * 0.74, 0], [0.36, 0.045, 0.44], '#8f6d4e');
        if (i % 4 === 0) k.on('wood', [0, 0.18, 0], [0.06, 4.1, 0.46], '#7d5f44');
        for (let s = 0; s < SHELVES; s += 1) f.box('glow', [0, 1.28 + s * 0.74, 0.16], [0.35, 0.02, 0.03], new THREE.Color(1.5, 0.95, 0.5));
      });
    }
    // reading desk
    k.cyl('metal', [0, 0.18, 0.75], 0.09, 0.85, STEEL);
    k.cyl('metal', [0, 0.18, 0.75], 0.34, 0.06, STEEL);
    k.box('wood', [0, 1.1, 0.78], [1.1, 0.07, 0.78], '#b58d63', [0.45, 0, 0]);
    // library ladder
    k.bar('brass', [1.05, 0.18, 0.45], [1.3, 4.15, -0.45], 0.04, '#ffffff', 0.04, 'pole');
    k.bar('brass', [1.4, 0.18, 0.2], [1.62, 4.15, -0.65], 0.04, '#ffffff', 0.04, 'pole');
    for (let i = 0; i < 9; i += 1) {
      const t = 0.08 + i * 0.105;
      f.bar('brass', [1.05 + 0.25 * t, 0.18 + 3.97 * t, 0.45 - 0.9 * t], [1.4 + 0.22 * t, 0.18 + 3.97 * t, 0.2 - 0.85 * t], 0.026, '#ffffff', 0.026, 'pole');
    }
    return k;
  }, []);
  const answer = useMemo(
    () =>
      drawn('grounded', 220, 150, (g, r) => {
        g.fillStyle = '#fbf3dd';
        g.fillRect(0, 0, 220, 150);
        g.fillStyle = '#33474a';
        for (let y = 16; y < 92; y += 15) g.fillRect(16, y, r.range(120, 188), 6);
        g.font = `700 20px ${MONO}`;
        [1, 2, 3].forEach((n, i) => {
          g.fillStyle = '#1f8f80';
          g.fillRect(16 + i * 64, 106, 52, 28);
          g.fillStyle = '#fbf3dd';
          g.fillText(`[${n}]`, 24 + i * 64, 127);
        });
      }),
    []
  );
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const place = (i: number, out: number) => {
    const { a, y, h } = spots[i];
    const r = RAD - out;
    d.position.set(Math.sin(a) * r, y + h / 2, -Math.cos(a) * r + 0.35);
    d.rotation.set(0, -a, 0);
    d.scale.set(0.115, h, 0.3);
    d.updateMatrix();
    files.current?.setMatrixAt(i, d.matrix);
  };
  useEffect(() => {
    spots.forEach((s, i) => {
      place(i, 0);
      files.current?.setColorAt(i, c.set(s.tone));
    });
    if (files.current) {
      files.current.instanceMatrix.needsUpdate = true;
      files.current.computeBoundingSphere();
    }
  });
  useLife(near, (t) => {
    const cycle = t / 5.5;
    const u = cycle % 1;
    const now = FOUND[Math.floor(cycle) % FOUND.length];
    const before = FOUND[(Math.floor(cycle) + FOUND.length - 1) % FOUND.length];
    const open = THREE.MathUtils.smoothstep(u, 0.12, 0.28) * (1 - THREE.MathUtils.smoothstep(u, 0.86, 0.98));
    before.forEach((i) => {
      if (now.includes(i)) return;
      place(i, 0);
      files.current?.setColorAt(i, c.set(spots[i].tone));
    });
    now.forEach((i, n) => {
      place(i, open * 0.34);
      files.current?.setColorAt(i, c.set(spots[i].tone).lerp(new THREE.Color(1.6, 2.6, 2.2), open));
      const from = spots[i];
      for (let j = 0; j < 7; j += 1) {
        const k = THREE.MathUtils.clamp((u - 0.28 - n * 0.05 - j * 0.022) / 0.3, 0, 1);
        const r = RAD - 0.4;
        const x = Math.sin(from.a) * r;
        const y = from.y + 0.25;
        const z = -Math.cos(from.a) * r + 0.35;
        d.position.set(x * (1 - k), y + (1.25 - y) * k + Math.sin(k * Math.PI) * 0.35, z + (0.8 - z) * k);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(k > 0 && k < 1 ? 0.055 - j * 0.006 : 0);
        d.updateMatrix();
        beam.current?.setMatrixAt(n * 7 + j, d.matrix);
      }
    });
    if (files.current) {
      files.current.instanceMatrix.needsUpdate = true;
      if (files.current.instanceColor) files.current.instanceColor.needsUpdate = true;
    }
    if (beam.current) beam.current.instanceMatrix.needsUpdate = true;
    page.current?.color.setScalar(0.4 + THREE.MathUtils.smoothstep(u, 0.55, 0.68) * (1 - THREE.MathUtils.smoothstep(u, 0.92, 1)) * 0.95);
  });
  return (
    <Landmark id="ai-rag">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={files} args={[shape.box, mat.plain, SHELVES * PER]} castShadow />
      <instancedMesh ref={beam} args={[shape.bead, mat.glow, 21]} frustumCulled={false}>
        <meshBasicMaterial color={new THREE.Color(1.3, 2.8, 2.4)} />
      </instancedMesh>
      <mesh position={[0, 1.15, 0.8]} rotation={[0.45 - Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.62]} />
        <meshBasicMaterial ref={page} map={answer} />
      </mesh>
      <Panel map={sign('RAG', 256, 110, '#eaf5f1', '#24383b', SANS)} at={[0, 4.62, -1.42]} size={[1.15, 0.5]} />
    </Landmark>
  );
}

/* ---------- LLM console: a prompt, then the next word, and the next ---------- */
const WORDS: [number, number][] = [];
{
  let x = 0;
  let y = 0;
  [0.3, 0.2, 0.42, 0.26, 0.34, 0.18, 0.38, 0.3, 0.24, 0.44, 0.2, 0.32, 0.36, 0.22, 0.28, 0.4, 0.26, 0.3].forEach((w) => {
    if (x + w > 2) {
      x = 0;
      y += 1;
    }
    WORDS.push([x + w / 2, y]);
    x += w + 0.07;
  });
}
const WIDTHS = [0.3, 0.2, 0.42, 0.26, 0.34, 0.18, 0.38, 0.3, 0.24, 0.44, 0.2, 0.32, 0.36, 0.22, 0.28, 0.4, 0.26, 0.3];
function Console({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const words = useRef<THREE.InstancedMesh>(null);
  const bars = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const k = new Kit(531);
    const f = k.fine;
    k.cyl('concrete', [0, -0.1, 0], 2.2, 0.28, PALE);
    // curved desk
    for (let i = 0; i < 9; i += 1) {
      const a = -0.85 + (i / 8) * 1.7;
      k.within(Math.sin(a) * 1.45, 0, Math.cos(a) * 1.45 - 0.75, a, () => {
        k.on('plain', [0, 0.18, 0], [0.34, 0.78, 0.5], DARK);
        k.box('wood', [0, 1, 0.02], [0.36, 0.06, 0.72], '#b58d63', [0.12, 0, 0]);
        f.box('glow', [0, 0.32, 0.262], [0.33, 0.025, 0.01], TEAL);
      });
    }
    for (let i = 0; i < 24; i += 1) f.box('plain', [-0.42 + (i % 8) * 0.12, 1.06, 0.62 + Math.floor(i / 8) * 0.1], [0.095, 0.03, 0.075], i === 13 ? '#cf6e47' : '#d5dad4', [0.12, 0, 0]);
    // the screen stands on two arms
    [-1.02, 1.02].forEach((x) => k.on('metal', [x, 0.18, -0.95], [0.1, 1.5, 0.1], STEEL));
    k.box('plain', [0, 2.7, -0.95], [2.72, 2.35, 0.1], '#10191a');
    f.box('glow', [0, 2.7, -0.888], [2.58, 2.2, 0.01], new THREE.Color(0.012, 0.045, 0.045));
    f.box('glow', [0, 3.5, -0.88], [2.3, 0.32, 0.005], new THREE.Color(0.05, 0.13, 0.13));
    [0.55, 0.38, 0.62].reduce((x, w) => {
      f.box('glow', [x + w / 2, 3.5, -0.875], [w, 0.07, 0.004], new THREE.Color(1.3, 0.75, 0.38));
      return x + w + 0.08;
    }, -1.03);
    return k;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useLife(near, (t) => {
    const u = (t * 2.6) % (WORDS.length + 9);
    WORDS.forEach(([x, row], i) => {
      const k = THREE.MathUtils.clamp((u - i) * 3, 0, 1) * (u > WORDS.length + 8 ? 0 : 1);
      d.position.set(-1.03 + x, 3.12 - row * 0.2, -0.875);
      d.scale.set(WIDTHS[i] * k, k ? 0.075 : 0, 0.004);
      d.updateMatrix();
      words.current?.setMatrixAt(i, d.matrix);
      const fresh = Math.exp(-Math.max(0, u - i) * 0.9);
      words.current?.setColorAt(i, c.setRGB(0.45 + fresh * 0.4, 0.95 + fresh * 1.5, 0.85 + fresh * 1.2));
    });
    // the odds for the next word, below
    const n = Math.floor(u);
    for (let i = 0; i < 5; i += 1) {
      const h = 0.08 + (i === n % 5 ? 0.42 : Math.abs(Math.sin(n * 2.3 + i * 1.9)) * 0.2);
      d.position.set(-0.9 + i * 0.45, 1.74 + h / 2, -0.875);
      d.scale.set(0.3, h, 0.004);
      d.updateMatrix();
      bars.current?.setMatrixAt(i, d.matrix);
      bars.current?.setColorAt(i, i === n % 5 ? c.setRGB(2, 1.05, 0.45) : c.setRGB(0.12, 0.42, 0.38));
    }
    [words.current, bars.current].forEach((m) => {
      if (!m) return;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  });
  return (
    <Landmark id="ai-llm">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={words} args={[shape.box, mat.glow, WORDS.length]} frustumCulled={false} />
      <instancedMesh ref={bars} args={[shape.box, mat.glow, 5]} frustumCulled={false} />
      <Panel map={sign('LLM', 256, 110, '#eaf5f1', '#24383b', SANS)} at={[0, 4.16, -0.9]} size={[1.05, 0.45]} />
    </Landmark>
  );
}

const TREES: TreeSpot[] = [
  { x: -8.4, z: -5, s: 0.95, shape: 3, tint: '#5f9a6a' },
  { x: 8.6, z: -4.8, s: 0.98, shape: 3, tint: '#5a9464' },
  { x: -9.9, z: -1.4, s: 0.74, shape: 3, tint: '#6ba572' },
  { x: 10.1, z: -1.2, s: 0.7, shape: 3, tint: '#5f9a6a' },
  { x: 3.6, z: -9.6, s: 0.9, shape: 1, tint: '#5a8f5e' },
  { x: -9.3, z: 4.8, s: 0.66, shape: 1, tint: '#6ba06a' },
  { x: 9.4, z: 5, s: 0.62, shape: 2, tint: '#639a66' },
];
const BUSHES: [number, number, number][] = [
  [-4.6, 3.6, 0.5], [4.9, 3.3, 0.48], [-6.8, 5.6, 0.62], [6.9, 5.8, 0.6], [-2.6, 8.4, 0.56], [2.9, 8.2, 0.52], [-9.8, 1.6, 0.5], [10, 2.2, 0.48], [0, 10.4, 0.5], [-5.4, 8.4, 0.44], [5.7, 8.3, 0.46],
];
const POOL_A: [number, number] = [1.5, 1.5];

/** 05 AI Exploration: a lab in a cool, mossy garden on basalt columns. */
export const AiExploration = memo(function AiExploration({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root);
  const building = useMemo(lab, []);
  const spots = useMemo((): Vec3[] => [[-3.4, 0.06, 7], [3.3, 0.06, 6.9]], []);
  const off = useMemo(() => (x: number, z: number) => spots.some(([a, , b]) => Math.hypot(x - a, z - b) < 1.45), [spots]);
  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[-4.8, 6.4, 0.42], [-2.1, 6.2, 0.36], [-3.9, 8.4, 0.38], [4.7, 6.2, 0.4], [2, 6.1, 0.34], [3.6, 8.4, 0.42], [-8.4, 6.9, 0.6], [8.6, 7, 0.55], [0.4, 9, 0.4]]} falls={[1.35, 1.95]} vines={26} roots={8} />
      <Cascade land={land} angle={1.35} width={0.32} near={near} from={1} fall={12} />
      <Cascade land={land} angle={1.95} width={0.4} near={near} from={1} fall={14} />
      {stage > 1 && (
        <>
          {spots.map((p) => (
            <Pool key={p[0]} at={[p[0], land.height(p[0], p[2]) + 0.16, p[2]]} size={POOL_A} round />
          ))}
          <Build kit={building} />
          <group visible={near}>
            <Build kit={building.fine} fine />
          </group>
          <Network near={near} />
          <RagShelves near={near} />
          <Console near={near} />
          <Lamp island={I} at={[0, 3.6, 0.2]} colour="#7fe6d2" power={9} distance={8} order={0} steady />
          <Lamp island={I} at={[-6.6, 2.8, 1.6]} colour="#ffca92" power={8} distance={6} order={1} steady />
          <Lamp island={I} at={[6.6, 2.5, 0.8]} colour="#7fe6d2" power={6} distance={6} order={2} steady />
          <Lamp island={I} at={[-3.4, 1.8, -4.4]} colour="#ffc489" power={8} distance={7} order={3} steady />
          <Lamp island={I} at={[3.4, 1.8, -4.4]} colour="#9fead9" power={7} distance={7} order={4} steady />
        </>
      )}
      {stage > 2 && (
        <Plants land={land} near={near} trees={TREES} bushes={BUSHES} bushTints={['#5a8f58', '#6ba066', '#4c8052']} grass={8200} tall={0.72} greens={['#3a6e42', '#477f4a', '#568c50', '#2f6040', '#7f9f58']} keepOff={off}
          flowers={[[-6, 3.8, 0.9, ['#dff5ea', '#bfe8dc']], [6.2, 3.9, 0.9, ['#dff5ea', '#ffe9c9']], [0.2, 8, 1, ['#dff5ea', '#bfe8dc']], [-7.8, 7.6, 0.8, ['#ffe9c9']]]} />
      )}
    </group>
  );
});
