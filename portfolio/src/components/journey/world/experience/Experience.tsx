import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Cascade, Panel, Pool, useLife, useNear, type IslandProps } from '../kit/bits';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { articleScreen, codeScreen, drawn, networkScreen, shopScreen, sign, SANS, SERIF } from '../kit/screens';
import { useShared } from '../kit/shared';
import { Landmark } from '../Landmark';
import { trailOn } from '../layout';

const I = 3;
const trail = trailOn(I);
const zones: Zone[] = [
  { x: 0, z: -4.6, hx: 3.9, hz: 3.1, shade: true },
  { x: -7.2, z: -0.6, hx: 3.1, hz: 2.7, shade: true },
  { x: 7.2, z: -0.6, hx: 3.1, hz: 2.7, shade: true },
  { x: 0, z: 1.2, hx: 4.2, hz: 3 },
  { x: 0, z: 8.7, hx: 2.4, hz: 1, lawn: true },
];
const land = makeLand({ index: I, seed: 4, zones, hills: [[-7.6, 7.2, 0.5, 2], [8.2, 6.4, 0.6, 2], [-6.5, -7.6, 0.6, 2]], roll: 0.16, lobes: [0.035, 6], depth: 1.35, ledge: 2.1, crag: 0.5, spur: 0.2 });
const TINT = { grassA: '0.040, 0.078, 0.030', grassB: '0.096, 0.146, 0.052', dry: '0.150, 0.160, 0.070', earthA: '0.180, 0.165, 0.145', earthB: '0.300, 0.280, 0.250', rock: '0.88, 0.96, 1.02' };
const STEEL = '#3b4448';
const SLAB = '#e7e4dc';

/** A glazed room: floor and roof slabs, steel frame, timber back wall, warm light inside. */
function room(k: Kit, w: number, d: number, h: number, y = 0, bays = 4) {
  const f = k.fine;
  k.on('concrete', [0, y, 0], [w + 0.5, 0.26, d + 0.5], SLAB);
  k.on('wood', [0, y + 0.26, 0], [w, 0.04, d], '#b58d63');
  k.on('concrete', [0, y + h, 0.12], [w + 1, 0.3, d + 1.1], SLAB);
  k.on('plain', [0, y + h - 0.05, 0.12], [w + 0.8, 0.05, d + 0.9], '#a5825e');
  // back and one flank are solid; the rest is glass
  f.on('glow', [0, y + 0.3, -d / 2 + 0.12], [w - 0.1, h - 0.34, 0.03], new THREE.Color(0.5, 0.275, 0.125));
  for (let x = -w / 2 + 0.1; x < w / 2; x += 0.2) f.on('wood', [x, y + 0.3, -d / 2 + 0.17], [0.075, h - 0.34, 0.05], '#a87b52');
  for (let i = 0; i <= bays; i += 1) {
    const x = -w / 2 + (w * i) / bays;
    k.on('metal', [x, y + 0.26, d / 2], [0.075, h - 0.26, 0.11], STEEL);
    k.on('metal', [x, y + 0.26, -d / 2], [0.075, h - 0.26, 0.11], STEEL);
  }
  [-1, 1].forEach((s) => {
    k.on('metal', [(s * w) / 2, y + 0.26, 0], [0.09, h - 0.26, 0.09], STEEL);
    k.on('glass', [(s * w) / 2, y + 0.26, 0], [0.03, h - 0.28, d]);
    k.box('metal', [(s * w) / 2, y + h - 0.08, 0], [0.09, 0.12, d], STEEL);
  });
  k.on('glass', [0, y + 0.26, d / 2], [w, h - 0.28, 0.03]);
  [0.32, h - 0.08].forEach((yy) => k.box('metal', [0, y + yy, d / 2], [w, 0.1, 0.1], STEEL));
  // ceiling lights
  for (let i = 0; i < bays; i += 1) f.box('glow', [-w / 2 + (w * (i + 0.5)) / bays, y + h - 0.09, 0.2], [0.09, 0.03, d * 0.62], new THREE.Color(3, 2.2, 1.35));
}
const chair = (k: Kit, x: number, y: number, z: number, turn: number, c = '#33464a') =>
  k.within(x, y, z, turn, () => {
    k.fine.box('plain', [0, 0.46, 0], [0.46, 0.08, 0.44], c);
    k.fine.box('plain', [0, 0.8, 0.22], [0.44, 0.52, 0.06], c, [0.1, 0, 0]);
    k.fine.cyl('metal', [0, 0.06, 0], 0.035, 0.4, STEEL, 'pole');
    k.fine.cyl('metal', [0, 0, 0], 0.22, 0.05, STEEL);
  });
const desk = (k: Kit, x: number, y: number, z: number, w: number, d = 0.75) => {
  k.box('wood', [x, y + 0.76, z], [w, 0.06, d], '#c79d6d');
  [-1, 1].forEach((s) => k.on('metal', [x + s * (w / 2 - 0.08), y, z], [0.05, 0.74, d - 0.12], STEEL));
};
const monitor = (k: Kit, x: number, y: number, z: number, w: number, h: number, turn = 0) =>
  k.within(x, y, z, turn, () => {
    k.box('plain', [0, 0.18 + h / 2, -0.02], [w + 0.06, h + 0.06, 0.04], '#15191b');
    k.fine.on('metal', [0, 0, -0.04], [0.07, 0.24, 0.05], STEEL);
    k.fine.on('metal', [0, 0, 0], [0.32, 0.02, 0.2], STEEL);
  });

/** Role title in raised-looking type on the roof's edge */
function RoleSign({ text, y, z, w }: { text: string; y: number; z: number; w: number }) {
  return <Panel map={sign(text, 1024, 96, '#22343a', '#e7e4dc', SANS, 600)} at={[0, y, z]} size={[w, w * 0.094]} />;
}

/* ---------- AI Application Intern: a model on one screen, the app it powers on another ---------- */
function AiRoom({ near }: { near: boolean }) {
  const reply = useRef<(THREE.Mesh | null)[]>([]);
  const nodes = useRef<THREE.InstancedMesh>(null);
  const { shape, mat } = useShared();
  const kit = useMemo(() => {
    const k = new Kit(401);
    const f = k.fine;
    room(k, 5.4, 4.4, 3.2);
    desk(k, -1.05, 0.3, 0.35, 2.4);
    monitor(k, -1.55, 1.09, 0.2, 0.95, 0.58, 0.16);
    monitor(k, -0.5, 1.09, 0.2, 0.95, 0.58, -0.16);
    f.box('plain', [-1, 1.105, 0.55], [0.6, 0.02, 0.2], '#dcd8cc');
    chair(k, -1.05, 0.3, 1.25, 0.3, '#2f6a63');
    // compute box
    k.on('plain', [0.55, 0.3, 0], [0.42, 0.95, 0.75], '#1f2a2d');
    for (let i = 0; i < 5; i += 1) f.box('glow', [0.55, 0.52 + i * 0.15, 0.385], [0.28, 0.025, 0.01], new THREE.Color(0.4, 1.7, 1.45));
    // stand for the app
    k.on('wood', [1.75, 0.3, 0.55], [0.9, 0.16, 0.7], '#a87b52');
    k.on('metal', [1.75, 0.46, 0.45], [0.09, 0.42, 0.09], STEEL);
    k.box('plain', [1.75, 1.72, 0.45], [1.02, 1.82, 0.08], '#15191b');
    // whiteboard on the timber wall
    k.box('plain', [-1.2, 2.32, -1.98], [2.2, 1.15, 0.05], '#f4f1e8');
    // plant
    k.cyl('plain', [2.3, 0.3, -1.4], 0.24, 0.42, '#d8d2c4', 'taper');
    return k;
  }, []);
  const board = useMemo(
    () =>
      drawn('ai-app-flow', 440, 230, (g) => {
        g.fillStyle = '#f4f1e8';
        g.fillRect(0, 0, 440, 230);
        g.lineWidth = 5;
        g.font = `600 24px ${SANS}`;
        g.textAlign = 'center';
        ['Input', 'Model', 'App'].forEach((t, i) => {
          const x = 76 + i * 144;
          g.strokeStyle = ['#2f7a72', '#cf6e47', '#2f7a72'][i];
          g.strokeRect(x - 50, 70, 100, 62);
          g.fillStyle = '#2b3a3d';
          g.fillText(t, x, 110);
          if (i < 2) {
            g.beginPath();
            g.moveTo(x + 54, 101);
            g.lineTo(x + 90, 101);
            g.stroke();
          }
        });
        g.fillStyle = 'rgba(43,58,61,0.5)';
        [160, 180].forEach((y, i) => g.fillRect(30, y, 330 - i * 90, 7));
      }),
    []
  );
  const chat = useMemo(
    () =>
      drawn('chat-frame', 200, 360, (g) => {
        g.fillStyle = '#0f2023';
        g.fillRect(0, 0, 200, 360);
        g.fillStyle = '#1b3a3c';
        g.fillRect(0, 0, 200, 44);
        g.fillStyle = '#5eead4';
        g.beginPath();
        g.arc(26, 22, 10, 0, 7);
        g.fill();
        g.fillStyle = '#dcebe7';
        g.fillRect(46, 17, 84, 10);
        g.fillStyle = '#1b3a3c';
        g.fillRect(14, 318, 172, 28);
      }),
    []
  );
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useLife(near, (t) => {
    // question, thinking, answer: bubbles arrive one after another
    const u = (t / 6) % 1;
    reply.current.forEach((m, i) => {
      if (!m) return;
      const k = THREE.MathUtils.smoothstep(u, 0.06 + i * 0.2, 0.12 + i * 0.2) * (1 - THREE.MathUtils.smoothstep(u, 0.95, 1));
      m.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1);
    });
    for (let i = 0; i < 7; i += 1) {
      const a = t * 0.5 + (i / 7) * 6.283;
      d.position.set(-1.03 + Math.cos(a) * 0.52, 2.62 + Math.sin(a * 2 + i) * 0.07, 0.2 + Math.sin(a) * 0.3);
      d.scale.setScalar(0.05);
      d.updateMatrix();
      nodes.current?.setMatrixAt(i, d.matrix);
      const g = 0.6 + 0.4 * Math.sin(t * 2.4 + i);
      nodes.current?.setColorAt(i, c.setRGB(0.6 * g, 2 * g, 1.7 * g));
    }
    if (nodes.current) {
      nodes.current.instanceMatrix.needsUpdate = true;
      if (nodes.current.instanceColor) nodes.current.instanceColor.needsUpdate = true;
    }
  });
  return (
    <Landmark id="role-ai-intern">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <Panel map={networkScreen()} at={[-1.55, 1.56, 0.205]} size={[0.93, 0.56]} turn={[0, 0.16, 0]} glow={1.35} />
      <Panel map={codeScreen()} at={[-0.5, 1.56, 0.205]} size={[0.93, 0.56]} turn={[0, -0.16, 0]} glow={1.2} />
      <Panel map={board} at={[-1.2, 2.32, -1.945]} size={[2.1, 1.08]} glow={0.75} />
      <Panel map={chat} at={[1.75, 1.72, 0.5]} size={[0.94, 1.72]} glow={1.25} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={(m) => (reply.current[i] = m)} position={[1.75 + (i % 2 ? 0.12 : -0.12), 2.2 - i * 0.29, 0.51]}>
          <planeGeometry args={[i === 1 ? 0.4 : 0.6, 0.2]} />
          <meshBasicMaterial color={i % 2 ? new THREE.Color(0.35, 1.05, 0.92) : new THREE.Color(0.85, 0.82, 0.72)} />
        </mesh>
      ))}
      <instancedMesh ref={nodes} args={[shape.bead, mat.glow, 7]} frustumCulled={false} />
      <RoleSign text="AI Application Intern" y={3.36} z={2.88} w={3.6} />
    </Landmark>
  );
}

/* ---------- Full-Stack Developer: an agro store, from server to parcel ---------- */
function StoreRoom({ near }: { near: boolean }) {
  const parcels = useRef<THREE.InstancedMesh>(null);
  const leds = useRef<THREE.InstancedMesh>(null);
  const { shape, mat } = useShared();
  const code = useMemo(() => {
    const t = codeScreen().clone();
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 0.5);
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => code.dispose(), [code]);
  const kit = useMemo(() => {
    const k = new Kit(411);
    const f = k.fine;
    room(k, 6.8, 5, 3.5, 0, 5);
    room(k, 6.2, 4.4, 2.9, 3.8, 5);
    // ground floor: the shop wall and a packing line
    k.box('plain', [-0.9, 2.05, -1.6], [3.3, 2.05, 0.08], '#15191b');
    k.box('plain', [0, 0.98, 1.05], [5.2, 0.1, 0.72], '#2b2f31');
    k.box('metal', [0, 0.88, 1.05], [5.3, 0.1, 0.8], '#8b9496');
    [-2.3, -0.8, 0.8, 2.3].forEach((x) => k.on('metal', [x, 0.3, 1.05], [0.08, 0.56, 0.6], STEEL));
    // produce
    const crop = ['#d9572f', '#e5a835', '#6f9a3e', '#8a5a8f'];
    crop.forEach((c, i) => {
      const x = 1.35 + (i % 2) * 0.92;
      const y = 0.3 + Math.floor(i / 2) * 0.62;
      k.within(x, y, -0.95, 0, () => {
        k.on('wood', [0, 0, 0], [0.82, 0.06, 0.6], '#b98e60');
        [-1, 1].forEach((s) => {
          k.on('wood', [0, 0, s * 0.29], [0.82, 0.34, 0.03], '#b98e60');
          k.on('wood', [s * 0.4, 0, 0], [0.03, 0.34, 0.6], '#b98e60');
        });
        for (let n = 0; n < 15; n += 1) f.put('gloss', 'bead', [-0.3 + (n % 5) * 0.15, 0.32 + k.r.range(0, 0.07), -0.17 + Math.floor(n / 5) * 0.17], 0.085, c);
      });
    });
    // upstairs: two developers' desks and a rack
    [-1.7, 0.35].forEach((x) => {
      desk(k, x, 4.1, 0.35, 1.7);
      monitor(k, x, 4.89, 0.2, 1.05, 0.64);
      f.box('plain', [x, 4.905, 0.56], [0.6, 0.02, 0.2], '#dcd8cc');
      chair(k, x, 4.1, 1.15, x * 0.2, '#b5694a');
    });
    k.on('plain', [2.25, 4.1, -0.5], [0.95, 2.2, 0.8], '#1b2326');
    for (let i = 0; i < 8; i += 1) f.box('metal', [2.25, 4.32 + i * 0.25, -0.09], [0.82, 0.19, 0.02], '#37454a');
    // stair at the side, green roof on top
    for (let i = 0; i < 12; i += 1) k.box('concrete', [-3.95, 0.32 + i * 0.3, 1.6 - i * 0.3], [0.9, 0.09, 0.32], SLAB);
    k.bar('metal', [-4.38, 1.1, 1.75], [-4.38, 4.7, -1.85], 0.04, STEEL, 0.04, 'pole');
    k.on('soil', [0, 6.98, 0], [5.6, 0.1, 3.8]);
    k.on('metal', [1.9, 7.05, -0.9], [1.2, 0.55, 0.9], '#c9ccc6');
    return k;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    for (let i = 0; i < 5; i += 1) parcels.current?.setColorAt(i, c.set(['#c79d6d', '#b98e60', '#d3ab7c'][i % 3]));
  }, [c]);
  useLife(near, (t) => {
    code.offset.y = (-t * 0.03) % 1;
    for (let i = 0; i < 5; i += 1) {
      const u = (t * 0.07 + i / 5) % 1;
      const s = THREE.MathUtils.smoothstep(u, 0, 0.05) * (1 - THREE.MathUtils.smoothstep(u, 0.95, 1));
      d.position.set(-2.5 + u * 5, 1.05 + 0.21 * s, 1.05);
      d.rotation.y = i * 0.4;
      d.scale.set(0.5 * s, 0.4 * s, 0.42 * s);
      d.updateMatrix();
      parcels.current?.setMatrixAt(i, d.matrix);
    }
    d.rotation.y = 0;
    for (let i = 0; i < 24; i += 1) {
      const row = Math.floor(i / 3);
      d.position.set(1.95 + (i % 3) * 0.1, 4.32 + row * 0.25, -0.07);
      d.scale.set(0.05, 0.05, 0.01);
      d.updateMatrix();
      leds.current?.setMatrixAt(i, d.matrix);
      const on = Math.sin(t * (3 + (i % 5)) + i * 2.3) > -0.2 ? 1 : 0.12;
      leds.current?.setColorAt(i, i % 7 === 3 ? c.setRGB(2.4 * on, 1.1 * on, 0.3 * on) : c.setRGB(0.4 * on, 2 * on, 1.5 * on));
    }
    [parcels.current, leds.current].forEach((m) => {
      if (!m) return;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  });
  return (
    <Landmark id="role-fullstack-dev">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <Panel map={shopScreen()} at={[-0.9, 2.05, -1.55]} size={[3.15, 1.92]} glow={0.95} />
      {[-1.7, 0.35].map((x) => (
        <Panel key={x} map={code} at={[x, 5.39, 0.205]} size={[1.03, 0.62]} glow={1.3} />
      ))}
      <Panel map={sign('PrestaShop   PHP   MySQL', 1024, 120, '#dff3ee', '#20343a', SANS, 600)} at={[-0.55, 6.2, -1.98]} size={[3.6, 0.42]} glow={0.9} />
      <instancedMesh ref={parcels} args={[shape.block, mat.paint, 5]} castShadow frustumCulled={false} />
      <instancedMesh ref={leds} args={[shape.box, mat.glow, 24]} frustumCulled={false} />
      <RoleSign text="Full-Stack Developer" y={3.65} z={3.19} w={3.8} />
    </Landmark>
  );
}

/* ---------- Content Strategist: research, a plan on the wall, a piece being written ---------- */
function WritingRoom({ near }: { near: boolean }) {
  const lines = useRef<THREE.InstancedMesh>(null);
  const { shape, mat } = useShared();
  const kit = useMemo(() => {
    const k = new Kit(421);
    const f = k.fine;
    room(k, 5.4, 4.4, 3.2);
    desk(k, 0.95, 0.3, 0.45, 2.2, 0.85);
    // laptop, notebook, cup, lamp
    f.box('metal', [0.75, 1.1, 0.5], [0.66, 0.025, 0.44], '#b9bfbd');
    k.box('plain', [0.75, 1.36, 0.27], [0.68, 0.48, 0.03], '#15191b', [-0.22, 0, 0]);
    f.box('plain', [1.5, 1.1, 0.55], [0.4, 0.035, 0.52], '#f3ead4', [0, -0.25, 0]);
    f.cyl('plain', [0.18, 1.09, 0.62], 0.06, 0.12, '#cf6e47');
    f.cyl('metal', [1.85, 1.09, 0.3], 0.12, 0.03, '#d9a55a');
    f.bar('brass', [1.85, 1.1, 0.3], [1.72, 1.62, 0.3], 0.025, '#ffffff', 0.025, 'pole');
    f.put('brass', 'cone', [1.66, 1.64, 0.34], [0.16, 0.18, 0.16], '#ffffff', [0.3, 0, 0.3]);
    f.put('glow', 'bead', [1.66, 1.56, 0.36], 0.06, new THREE.Color(3.6, 2.2, 1));
    chair(k, 0.95, 0.3, 1.35, -0.25, '#b5694a');
    // planning wall
    k.box('plain', [-1.1, 1.95, -1.98], [2.5, 1.6, 0.05], '#c9a677');
    const cards = ['#f6efdc', '#f2c9a4', '#cfe3d8', '#f6efdc', '#f0b48c'];
    for (let i = 0; i < 15; i += 1) {
      f.box('plain', [-2.1 + (i % 5) * 0.5, 2.5 - Math.floor(i / 5) * 0.5, -1.94], [0.38, 0.34, 0.012], cards[(i * 2) % 5], [0, 0, k.r.range(-0.07, 0.07)]);
      f.put('gloss', 'bead', [-2.1 + (i % 5) * 0.5, 2.64 - Math.floor(i / 5) * 0.5, -1.92], 0.024, '#c5402a');
    }
    // bookcase
    k.on('wood', [1.75, 0.3, -1.75], [1.4, 2.5, 0.42], '#7d5a3a');
    const spines = ['#a8472f', '#2f6a63', '#d0a04c', '#3c4d5a', '#c67a52', '#54683c', '#e4d6b8'];
    for (let s = 0; s < 5; s += 1) {
      f.box('wood', [1.75, 0.56 + s * 0.48, -1.52], [1.3, 0.035, 0.1], '#5c4029');
      for (let x = 1.16; x < 2.3; ) {
        const w = k.r.range(0.05, 0.1);
        const h = k.r.range(0.26, 0.4);
        if (k.r.next() > 0.12) f.on('plain', [x + w / 2, 0.58 + s * 0.48, -1.56], [w * 0.9, h, 0.1], k.r.pick(spines));
        x += w;
      }
    }
    // armchair for reading
    k.within(-1.5, 0.3, 0.7, 0.7, () => {
      k.put('plain', 'block', [0, 0.32, 0], [0.95, 0.36, 0.85], '#2f6a63');
      k.put('plain', 'block', [0, 0.72, -0.34], [0.95, 0.75, 0.24], '#2f6a63');
      [-0.45, 0.45].forEach((x) => k.put('plain', 'block', [x, 0.5, 0], [0.2, 0.4, 0.85], '#2a5e58'));
    });
    return k;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(0.12, 0.17, 0.18), []);
  useLife(near, (t) => {
    // the draft types itself, line by line
    const u = (t * 0.75) % 9;
    for (let i = 0; i < 7; i += 1) {
      const w = [0.5, 0.44, 0.52, 0.36, 0.5, 0.47, 0.3][i];
      const k = THREE.MathUtils.clamp(u - i, 0, 1) * (u > 8.4 ? 0 : 1);
      d.position.set(0.75 - 0.27 + (w * k) / 2, 1.53 - i * 0.05, 0.255 + i * 0.0112);
      d.rotation.set(-0.22, 0, 0);
      d.scale.set(Math.max(0.0001, w * k), 0.016, 0.004);
      d.updateMatrix();
      lines.current?.setMatrixAt(i, d.matrix);
      lines.current?.setColorAt(i, c);
    }
    if (lines.current) lines.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <Landmark id="role-content-strategist">
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <mesh position={[0.75, 1.36, 0.288]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[0.63, 0.43]} />
        <meshBasicMaterial color={new THREE.Color(0.95, 0.9, 0.78)} />
      </mesh>
      <instancedMesh ref={lines} args={[shape.box, mat.glow, 7]} frustumCulled={false} />
      <Panel map={articleScreen()} at={[-2.02, 1.25, 2.12]} size={[0.85, 1.06]} glow={0.85} />
      <Panel map={sign('Shriprocraft', 512, 100, '#fdf3dc', '#2f6a63', SERIF, 600)} at={[-1.1, 2.93, -1.94]} size={[1.6, 0.31]} glow={0.9} />
      <RoleSign text="Content Strategist" y={3.36} z={2.88} w={3.4} />
    </Landmark>
  );
}

/** Terrace, stepping stones over the water, planters, benches */
function grounds() {
  const k = new Kit(431);
  const f = k.fine;
  // edge of the pool and three stepping slabs across it
  k.box('concrete', [0, 0.03, 3.95], [8.2, 0.16, 0.35], SLAB);
  k.box('concrete', [0, 0.03, -1.55], [8.2, 0.16, 0.35], SLAB);
  [-4.05, 4.05].forEach((x) => k.box('concrete', [x, 0.03, 1.2], [0.35, 0.16, 5.6], SLAB));
  for (let i = 0; i < 5; i += 1) k.box('concrete', [0, 0.06, 3.3 - i * 1.02], [1.7, 0.14, 0.78], '#f0ede5');
  // links between the rooms
  [-1, 1].forEach((s) => {
    k.on('concrete', [s * 4.35, 0, -3.2], [1.3, 0.2, 4.6], SLAB);
    k.on('concrete', [s * 4.35, 2.75, -3.2], [1.5, 0.16, 4.6], SLAB);
    for (let i = 0; i < 4; i += 1) k.on('metal', [s * 4.95, 0.2, -1.3 - i * 1.25], [0.07, 2.55, 0.07], STEEL);
  });
  // trail as large slabs with a warm line of light beside it
  trail.forEach((p, i) => {
    const n = trail[Math.min(trail.length - 1, i + 1)];
    const q = trail[Math.max(0, i - 1)];
    const yaw = Math.atan2(n.x - q.x, n.z - q.z);
    const y = land.height(p.x, p.z);
    k.box('concrete', [p.x, y + 0.03, p.z], [1.9, 0.12, 0.84], i % 2 ? '#dedad0' : '#ebe7de', [0, yaw, 0]);
    if (i % 2) f.box('glow', [p.x + Math.cos(yaw) * 1.05, y + 0.12, p.z - Math.sin(yaw) * 1.05], [0.07, 0.12, 0.3], new THREE.Color(2.4, 1.5, 0.7), [0, yaw, 0]);
  });
  // planters and benches
  ([[-3.2, 4.75, 0], [3.2, 4.75, 0]] as const).forEach(([x, z]) => {
    k.on('concrete', [x, 0, z], [1.9, 0.5, 0.6], '#cfcac0');
    k.on('soil', [x, 0.46, z], [1.75, 0.08, 0.46]);
  });
  ([[-8.2, 4.2, 0.5], [8.2, 3.9, -0.5]] as const).forEach(([x, z, a]) =>
    k.within(x, land.height(x, z), z, a, () => {
      for (let i = 0; i < 4; i += 1) k.box('wood', [0, 0.46, -0.21 + i * 0.14], [1.7, 0.05, 0.125], '#c39a6b');
      [-0.65, 0.65].forEach((e) => k.on('metal', [e, 0, 0], [0.07, 0.44, 0.5], STEEL));
    })
  );
  // low path lights
  ([[-5.4, 6.6], [5.6, 5.9], [-1.8, 7.4], [2.2, 7.3]] as const).forEach(([x, z]) => {
    k.on('metal', [x, land.height(x, z) - 0.05, z], [0.12, 0.62, 0.12], STEEL);
    f.on('glow', [x, land.height(x, z) + 0.45, z], [0.13, 0.08, 0.13], new THREE.Color(3, 1.9, 0.9));
  });
  return k;
}

const TREES: TreeSpot[] = [
  { x: -11, z: 3.4, s: 0.7, shape: 3, tint: '#8fae5c' },
  { x: 11.3, z: 2.9, s: 0.68, shape: 3, tint: '#86a658' },
  { x: -6.4, z: -5.8, s: 0.98, shape: 3, tint: '#7d9f52' },
  { x: 7, z: -6, s: 0.98, shape: 3, tint: '#86a658' },
  { x: -9.4, z: -5.4, s: 0.85, shape: 3, tint: '#8fae5c' },
  { x: 9.7, z: -4.9, s: 0.82, shape: 3, tint: '#7d9f52' },
  { x: -1.6, z: -10.2, s: 1, shape: 1, tint: '#6f9448' },
];
const BUSHES: [number, number, number][] = [
  [-3.7, 4.72, 0.34], [-2.8, 4.75, 0.36], [3.7, 4.72, 0.36], [2.8, 4.75, 0.34], [-10.9, 1.6, 0.5], [11, 1.2, 0.5], [-6.4, 9.4, 0.5], [7.4, 8.4, 0.46], [-9.4, 6.4, 0.44], [0, 10.4, 0.44],
];

/** 04 Professional Experience: one glass studio, three rooms, three kinds of work. */
export const Experience = memo(function Experience({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root);
  const outside = useMemo(grounds, []);
  const poolSize = useMemo((): [number, number] => [7.9, 5.3], []);
  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[-9.6, 7.4, 0.5], [9.8, 6, 0.55], [3.4, 10.4, 0.45]]} falls={[1.75]} vines={34} roots={12} />
      <Cascade land={land} angle={1.75} width={0.55} near={near} from={1.4} fall={12} />
      {stage > 1 && (
        <>
          <Pool at={[0, 0.02, 1.2]} size={poolSize} />
          <Build kit={outside} />
          <group visible={near}>
            <Build kit={outside.fine} fine />
          </group>
          <AiRoom near={near} />
          <StoreRoom near={near} />
          <WritingRoom near={near} />
          <Lamp island={I} at={[0, 2.6, -3.6]} colour="#ffd2a0" power={13} distance={8} order={0} steady />
          <Lamp island={I} at={[0, 6.1, -3.8]} colour="#ffd2a0" power={9} distance={7} order={1} steady />
          <Lamp island={I} at={[-7.2, 2.6, 0.4]} colour="#ffdcb4" power={10} distance={7} order={2} steady />
          <Lamp island={I} at={[7.2, 2.6, 0.4]} colour="#ffc489" power={10} distance={7} order={3} steady />
          <Lamp island={I} at={[0, 1.4, 4.4]} colour="#ffc489" power={3} distance={6} order={4} steady />
        </>
      )}
      {stage > 2 && (
        <Plants land={land} near={near} trees={TREES} bushes={BUSHES} bushTints={['#7f9a4c', '#96a653', '#6c8c48']} grass={8000} tall={0.55} greens={['#56783a', '#688a40', '#7a9648', '#4c6e34', '#9aa052']}
          flowers={[[-7.2, 6, 1, ['#ffffff', '#fff0d8']], [6.8, 5.8, 0.9, ['#ffffff', '#ffe0bc']], [-2.4, 9.4, 1, ['#ffffff']], [3, 9.2, 0.9, ['#ffe0bc', '#ffffff']]]} />
      )}
    </group>
  );
});
