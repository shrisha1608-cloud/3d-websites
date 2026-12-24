import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { worldTime } from '../clock';
import { Batch, Parts } from '../kit/Batch';
import { Cascade, Panel, useLife, useNear, type IslandProps } from '../kit/bits';
import { Build, Kit } from '../kit/Kit';
import { makeLand, type Zone } from '../kit/land';
import { Land } from '../kit/LandMesh';
import { flicker, Lamp } from '../kit/lights';
import { Plants, type TreeSpot } from '../kit/Plants';
import { seeded } from '../kit/random';
import { codeScreen, networkScreen, sign, SANS } from '../kit/screens';
import { useShared } from '../kit/shared';
import { growTree } from '../kit/tree';
import { Landmark } from '../Landmark';
import { trailOn } from '../layout';
import type { Vec3 } from '../places';

const I = 6;
const trail = trailOn(I);
/** The path does not stop where the island does. */
const ONWARD: [number, number][] = [[0, 8], [-3.4, 9.2], [-7.4, 9.1], [-11, 7.4], [-14.4, 5.6]];
const OBS: [number, number] = [7.4, -4.6];
const TREE: [number, number] = [-2.2, -0.4];
const zones: Zone[] = [
  { x: OBS[0], z: OBS[1], r: 7, shade: true },
  { pts: [[7.4, 1.6], [6, 5]], w: 1.5 },
  { x: TREE[0], z: TREE[1], r: 3.3, shade: true },
  { x: -9.8, z: 0.4, hx: 2.8, hz: 2.4, shade: true },
  { pts: ONWARD, w: 1 },
];
const land = makeLand({ index: I, seed: 7, zones, hills: [[-9, -8.4, 1.2, 2.6], [-2.6, -11.4, 0.9, 2.6], [12.6, 5.4, 0.7, 2.2], [3.6, 12, 0.5, 2.4]], roll: 0.3, lobes: [0.04, 5], depth: 1.55, ledge: 1.4, crag: 1.3, spur: 1.1 });
const TINT = { grassA: '0.044, 0.084, 0.026', grassB: '0.112, 0.156, 0.048', dry: '0.220, 0.170, 0.080', rock: '1.05, 0.98, 0.94' };
const MARBLE = '#efe8d9';
const TRIM = '#dccfb6';

/* ---------- Observatory ---------- */
const DOME = 4.35;
function observatory() {
  const k = new Kit(701);
  const f = k.fine;
  // three broad steps up to a terrace
  [[6.9, 0.32], [6.45, 0.6], [6, 0.88]].forEach(([r, h]) => k.cyl('concrete', [0, -0.15, 0], r, h + 0.15, MARBLE));
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * 6.283;
    f.box('concrete', [Math.sin(a) * 5.2, 0.885, Math.cos(a) * 5.2], [0.78, 0.02, 1.5], i % 2 ? '#d8cdb8' : '#e6dcc9', [0, a, 0]);
  }
  // stair to the front
  for (let s = 0; s < 5; s += 1) k.on('concrete', [0, -0.1, 5.6 + s * 0.42], [3.1, 1.0 - s * 0.19, 0.44], MARBLE);
  [-1.75, 1.75].forEach((x) => {
    k.on('concrete', [x, -0.1, 6.4], [0.4, 0.95, 2.3], TRIM);
    k.on('concrete', [x, 0, 7.4], [0.55, 1.2, 0.55], MARBLE);
    f.put('glow', 'ball', [x, 1.42, 7.4], 0.2, new THREE.Color(2.6, 1.6, 0.75));
  });
  // drum
  k.cyl('plaster', [0, 0.86, 0], 4.2, 4.3, '#eadfca');
  k.cyl('concrete', [0, 0.86, 0], 4.4, 0.42, TRIM);
  const N = 12;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * 6.283 + Math.PI / N;
    k.within(Math.sin(a) * 4.62, 0.86, Math.cos(a) * 4.62, a, () => {
      k.on('concrete', [0, 0, 0], [0.62, 0.34, 0.62], TRIM);
      k.cyl('concrete', [0, 0.34, 0], 0.21, 3.3, MARBLE);
      k.on('concrete', [0, 3.62, 0], [0.58, 0.24, 0.58], TRIM);
    });
    // arched windows between the columns; the front bay is the door
    const b = (i / N) * 6.283;
    k.within(Math.sin(b) * 4.2, 0.86, Math.cos(b) * 4.2, b, () => {
      const door = i === 0;
      const w = door ? 1.35 : 0.86;
      const h = door ? 2.2 : 1.75;
      const y = door ? 0.02 : 0.75;
      const c = new THREE.Color(0.95, 0.42, 0.13);
      f.on('glow', [0, y, 0.04], [w, h, 0.05], c);
      f.put('glow', 'cyl', [0, y + h, 0.04], [w / 2, 0.05, w / 2], c, [Math.PI / 2, 0, 0]);
      for (let j = 0; j <= 8; j += 1) {
        const t = (j / 8) * Math.PI;
        k.box('concrete', [Math.cos(t) * (w / 2 + 0.1), y + h + Math.sin(t) * (w / 2 + 0.1), 0.08], [0.24, 0.17, 0.2], TRIM, [0, 0, t + Math.PI / 2]);
      }
      [-1, 1].forEach((s) => k.on('concrete', [s * (w / 2 + 0.1), y, 0.08], [0.17, h, 0.2], TRIM));
      f.on('metal', [0, y, 0.09], [0.05, h + w / 2 - 0.05, 0.04], '#4a4238');
      f.box('metal', [0, y + h * 0.5, 0.09], [w, 0.045, 0.04], '#4a4238');
      f.box('metal', [0, y + h, 0.09], [w, 0.045, 0.04], '#4a4238');
      if (!door) k.on('concrete', [0, y - 0.12, 0.12], [w + 0.4, 0.13, 0.3], TRIM);
    });
  }
  // entablature, cornice and balustrade
  k.cyl('concrete', [0, 4.72, 0], 5, 0.26, MARBLE);
  k.cyl('concrete', [0, 4.98, 0], 5.2, 0.16, TRIM);
  for (let i = 0; i < 56; i += 1) {
    const a = (i / 56) * 6.283;
    f.box('concrete', [Math.sin(a) * 5.02, 4.66, Math.cos(a) * 5.02], [0.2, 0.13, 0.24], TRIM, [0, a, 0]);
    k.cyl('concrete', [Math.sin(a) * 4.98, 5.14, Math.cos(a) * 4.98], 0.055, 0.52, MARBLE, 'pole');
    k.box('concrete', [Math.sin(a) * 4.98, 5.7, Math.cos(a) * 4.98], [0.6, 0.1, 0.2], MARBLE, [0, a, 0]);
  }
  // ring the dome turns on
  k.cyl('plaster', [0, 5.1, 0], 4.32, 0.55, '#eadfca');
  k.cyl('brass', [0, 5.62, 0], 4.5, 0.2);
  // terrace furniture: a brass sundial and two urns
  k.cyl('concrete', [-4.9, 0.88, 2.6], 0.2, 0.75, TRIM, 'taper');
  k.put('brass', 'cyl', [-4.9, 1.68, 2.6], [0.36, 0.05, 0.36], '#ffffff', [0.2, 0, 0]);
  return k;
}

function Dome({ near }: { near: boolean }) {
  const { mat, shape } = useShared();
  const turn = useRef<THREE.Group>(null);
  const tube = useRef<THREE.Group>(null);
  const SLIT = 0.3;
  const { shell, lining, ribs, scope, mount } = useMemo(() => {
    const s = new THREE.SphereGeometry(DOME, 60, 24, Math.PI / 2 + SLIT, Math.PI * 2 - SLIT * 2, 0, Math.PI / 2);
    const inner = new THREE.SphereGeometry(DOME - 0.14, 40, 16, Math.PI / 2 + SLIT, Math.PI * 2 - SLIT * 2, 0, Math.PI / 2);
    const r = new Kit(711);
    const arcAt = (a: number, mat2: 'brass' | 'metal', w: number, colour: string) => {
      for (let j = 0; j < 12; j += 1) {
        const t = ((j + 0.5) / 12) * (Math.PI / 2);
        const q = Math.cos(t) * (DOME + 0.03);
        r.box(mat2, [Math.sin(a) * q, Math.sin(t) * (DOME + 0.03), Math.cos(a) * q], [w, 0.62, 0.09], colour, [-t, 0, 0]);
        const pile = r.piles.get(`${mat2}/box`)!.parts;
        // turn each segment to face out along its own meridian
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(Math.sin(a) * q, Math.sin(t) * (DOME + 0.03), Math.cos(a) * q),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(-t, a, 0, 'YXZ')),
          new THREE.Vector3(w, 0.62, 0.09)
        );
        pile.matrices[pile.matrices.length - 1] = m;
      }
    };
    for (let i = 1; i < 14; i += 1) arcAt(SLIT + (i / 14) * (Math.PI * 2 - SLIT * 2), 'metal', 0.07, '#86a5a3');
    arcAt(SLIT, 'brass', 0.16, '#ffffff');
    arcAt(-SLIT, 'brass', 0.16, '#ffffff');
    r.put('brass', 'ball', [0, DOME + 0.12, 0], 0.24);
    const t = new Kit(712);
    t.cyl('brass', [0, -1.5, 0], 0.5, 4.2);
    t.cyl('brass', [0, 2.6, 0], 0.62, 1.7);
    [-0.6, 0.5, 1.6, 2.6, 4.2].forEach((y) => t.cyl('metal', [0, y, 0], y > 2.4 ? 0.67 : 0.555, 0.12, '#3c3a35'));
    t.cyl('plain', [0, 4.25, 0], 0.56, 0.08, '#0d1416');
    t.cyl('metal', [0.62, -0.9, 0], 0.09, 2.2, '#3c3a35');
    t.cyl('metal', [0, -1.9, 0], 0.2, 0.42, '#3c3a35');
    const b = new Kit(713);
    b.cyl('metal', [0, 0, 0], 0.8, 0.5, '#4a5558', 'taper');
    [-0.72, 0.72].forEach((x) => b.on('metal', [x, 0.3, 0], [0.2, 1.7, 0.5], '#4a5558'));
    b.put('glow', 'cyl', [0, 0.06, 0], [3.9, 0.02, 3.9], new THREE.Color(0.75, 0.36, 0.13));
    return { shell: s, lining: inner, ribs: r, scope: t, mount: b };
  }, []);
  useEffect(() => () => {
    shell.dispose();
    lining.dispose();
  }, [shell, lining]);
  useLife(near, (t) => {
    // Looks along the path ahead, then back across the way it came.
    if (turn.current) turn.current.rotation.y = -0.42 + Math.sin(t * 0.11) * 0.42;
    if (tube.current) tube.current.rotation.x = 0.72 + Math.sin(t * 0.17) * 0.12;
  });
  return (
    <group ref={turn} position={[0, 5.78, 0]} rotation={[0, -0.42, 0]}>
      <mesh geometry={shell} castShadow receiveShadow>
        <meshStandardMaterial color="#4d8280" roughness={0.42} metalness={0.5} />
      </mesh>
      <mesh geometry={lining}>
        <meshStandardMaterial color="#6d5136" roughness={0.9} side={THREE.BackSide} emissive="#7a3f16" emissiveIntensity={0.5} />
      </mesh>
      <Build kit={ribs} />
      <Build kit={mount} />
      <group ref={tube} position={[0, 1.75, 0]} rotation={[0.72, 0, 0]}>
        <Build kit={scope} />
      </group>
      <mesh geometry={shape.bead} material={mat.glow} visible={false} />
    </group>
  );
}

/** Balcony, stars on the floor: the observatory as a whole */
function Observatory({ near }: { near: boolean }) {
  const kit = useMemo(observatory, []);
  return (
    <Landmark id="present-observatory">
      <group rotation={[0, -0.24, 0]}>
        <Build kit={kit} />
        <Build kit={kit.fine} fine />
        <Dome near={near} />
      </group>
    </Landmark>
  );
}

/* ---------- The tree ---------- */
const LEAVES = ['#f2a27c', '#f0c468', '#dd7058', '#a3c088', '#f5cdb4', '#e9b04e', '#ee9a66', '#f2a27c'];
function ColourTree({ near }: { near: boolean }) {
  const { q, mat, leaf } = useShared();
  const flames = useRef<THREE.InstancedMesh>(null);
  const { shape } = useShared();
  const tree = useMemo(
    () => growTree(19, q.density, { height: 3.5, girth: 0.42, levels: 4, limbs: 6, spread: 0.8, leaf: 0.84, cards: 15, palette: LEAVES.map((c) => new THREE.Color(c).multiplyScalar(0.92)) }),
    [q]
  );
  useEffect(() => () => {
    tree.wood.dispose();
    tree.leaves.dispose();
  }, [tree]);
  const lanterns = useMemo((): Vec3[] => [[-3, 3.9, 1.9], [2.5, 4.2, 2.1], [0.4, 3.7, 3], [-3.7, 4.5, -0.3], [3.6, 3.8, 0.3], [-1.4, 4.4, 2.7]], []);
  const kit = useMemo(() => {
    const k = new Kit(721);
    const f = k.fine;
    // a round bench to sit under it
    k.cyl('concrete', [0, -0.15, 0], 3.2, 0.3, TRIM);
    k.cyl('soil', [0, 0.1, 0], 2.05, 0.12);
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * 6.283;
      k.box('concrete', [Math.sin(a) * 2.12, 0.3, Math.cos(a) * 2.12], [0.54, 0.42, 0.24], MARBLE, [0, a, 0]);
      for (let j = 0; j < 3; j += 1) k.box('wood', [Math.sin(a) * (2.12 + j * 0.17), 0.56, Math.cos(a) * (2.12 + j * 0.17)], [0.53 + j * 0.04, 0.05, 0.155], '#b98e60', [0, a, 0], k.r.range(0.85, 1.1));
    }
    // fallen leaves
    for (let i = 0; i < 150; i += 1) {
      const a = k.r.range(0, 6.283);
      const d = 1 + Math.sqrt(k.r.next()) * 3.6;
      f.box('plain', [Math.sin(a) * d, 0.175 + (d > 3.1 ? -0.1 : 0), Math.cos(a) * d], [0.13, 0.01, 0.08], k.r.pick(LEAVES), [k.r.range(-0.2, 0.2), a * 5, k.r.range(-0.2, 0.2)]);
    }
    lanterns.forEach(([x, y, z]) => {
      f.bar('plain', [x, y + 0.2, z], [x * 0.92, y + 1.5, z * 0.92], 0.014, '#3a2f28', 0.014, 'pole');
      f.put('plain', 'cone', [x, y + 0.2, z], [0.17, 0.13, 0.17], '#26292a');
      f.cyl('plain', [x, y - 0.18, z], 0.13, 0.03, '#26292a');
      [0, 1.57, 3.14, 4.71].forEach((a) => f.on('plain', [x + Math.cos(a) * 0.11, y - 0.16, z + Math.sin(a) * 0.11], [0.018, 0.32, 0.018], '#26292a'));
    });
    return k;
  }, [lanterns]);
  const c = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    const d = new THREE.Object3D();
    lanterns.forEach((p, i) => {
      d.position.set(...p);
      d.scale.setScalar(0.085);
      d.updateMatrix();
      flames.current?.setMatrixAt(i, d.matrix);
      flames.current?.setColorAt(i, c.setRGB(2.6, 0.95, 0.18));
    });
    if (flames.current) flames.current.instanceMatrix.needsUpdate = true;
  }, [lanterns, c]);
  useLife(near, () => {
    lanterns.forEach((_, i) => {
      const k = flicker(i + 40);
      flames.current?.setColorAt(i, c.setRGB(2.6 * k, 0.95 * k, 0.18 * k));
    });
    if (flames.current?.instanceColor) flames.current.instanceColor.needsUpdate = true;
  });
  const one = useMemo(() => new Parts().add([0, 0.1, 0], 1.36), []);
  return (
    <Landmark id="present-tree">
      <Build kit={kit} />
      <group visible={near}>
        <Build kit={kit.fine} fine />
      </group>
      <Batch parts={one} geometry={tree.wood} material={mat.bark} />
      <Batch parts={one} geometry={near ? tree.leaves : tree.sparse} material={leaf.colour} depth={leaf.depth} />
      <instancedMesh ref={flames} args={[shape.bead, mat.glow, lanterns.length]} frustumCulled={false} />
      <FallingLeaves count={Math.round(46 * q.particles)} />
    </Landmark>
  );
}

/** A few leaves always on their way down */
function FallingLeaves({ count }: { count: number }) {
  const [geo, material] = useMemo(() => {
    const r = seeded(33);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.11, 0, 0, 0, 0.055, 0, 0.11, 0, 0, 0, -0.055, 0], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    const seed = new Float32Array(count * 4);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const a = r.range(0, 6.283);
      const d = r.range(0.8, 4.4);
      seed.set([Math.cos(a) * d, r.next(), Math.sin(a) * d, r.range(0, 40)], i * 4);
      c.set(r.pick(LEAVES)).toArray(col, i * 3);
    }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    g.setAttribute('aTone', new THREE.InstancedBufferAttribute(col, 3));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime: worldTime },
      vertexShader: `attribute vec4 aSeed; attribute vec3 aTone; uniform float uTime; varying vec3 vC;
        void main() {
          float t = fract(uTime * 0.062 + aSeed.y);
          float s = uTime * 1.3 + aSeed.w;
          vec3 c = vec3(aSeed.x - t * 3.4 + sin(s) * 0.5, 9.4 - t * 9.3, aSeed.z + t * 1.4 + cos(s * 0.8) * 0.45);
          float a = s * 1.7, b = s * 1.1;
          vec3 p = position * smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.95, t);
          p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
          p.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xz;
          vC = aTone * (0.75 + 0.5 * abs(sin(a)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p, 1.0);
        }`,
      fragmentShader: `varying vec3 vC;
        void main() {
          gl_FragColor = vec4(vC, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [g, m];
  }, [count]);
  useEffect(() => () => {
    geo.dispose();
    material.dispose();
  }, [geo, material]);
  return <mesh geometry={geo} material={material} frustumCulled={false} raycast={() => null} />;
}

/* ---------- The desk ---------- */
function Desk({ near }: { near: boolean }) {
  const code = useMemo(() => {
    const t = codeScreen().clone();
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 0.44);
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => code.dispose(), [code]);
  const kit = useMemo(() => {
    const k = new Kit(741);
    const f = k.fine;
    for (let i = 0; i < 19; i += 1) k.box('wood', [-2.6 + i * 0.29, 0.14, 0], [0.28, 0.08, 4.5], '#a88560', [0, 0, 0], k.r.range(0.82, 1.1));
    k.on('wood', [0, -0.1, 0], [5.4, 0.2, 4.4], '#5c4029');
    k.on('wood', [0.2, -0.05, 2.5], [1.8, 0.16, 0.5], '#8a6440');
    // open pergola with vines and a string of lamps
    [[-2.45, -2], [2.45, -2], [-2.45, 1.8], [2.45, 1.8]].forEach(([x, z]) => {
      k.on('wood', [x, 0.15, z], [0.17, 3.35, 0.17], '#7a5636');
      k.bar('wood', [x, 2.85, z], [x * 0.78, 3.42, z], 0.09, '#7a5636');
    });
    [-2, 1.8].forEach((z) => k.box('wood', [0, 3.56, z], [5.7, 0.18, 0.13], '#7a5636'));
    for (let i = 0; i < 9; i += 1) k.box('wood', [-2.5 + i * 0.625, 3.7, -0.1], [0.09, 0.14, 4.5], '#8f6844');
    for (let i = 0; i < 11; i += 1) f.put('glow', 'bead', [-2.3 + i * 0.46, 3.32 - Math.sin((i / 10) * Math.PI) * 0.16, 1.8], 0.05, new THREE.Color(3, 1.5, 0.5));
    // desk
    k.box('wood', [0, 1.0, -0.6], [3.2, 0.09, 1.1], '#c39a6b');
    [-1.45, 1.45].forEach((x) => k.on('metal', [x, 0.18, -0.6], [0.07, 0.8, 0.95], '#3a4246'));
    k.on('wood', [1.05, 0.18, -0.6], [0.6, 0.76, 0.9], '#8a6440');
    [0.32, 0.58, 0.82].forEach((y) => f.box('brass', [1.05, y, -0.13], [0.2, 0.025, 0.02]));
    // three screens
    [[-0.98, 0.32], [0, 0], [0.98, -0.32]].forEach(([x, a], i) => {
      k.within(x, 1.05, -0.86 + Math.abs(x) * 0.17, a, () => {
        const w = i === 1 ? 1.02 : 0.88;
        k.box('plain', [0, 0.52, -0.02], [w, 0.64, 0.05], '#14191b');
        f.on('metal', [0, 0, -0.04], [0.07, 0.26, 0.05], '#3a4246');
        f.on('metal', [0, 0, 0], [0.34, 0.02, 0.22], '#3a4246');
      });
    });
    f.box('plain', [0, 1.065, -0.3], [0.8, 0.03, 0.26], '#2a3032');
    for (let i = 0; i < 27; i += 1) f.box('plain', [-0.34 + (i % 9) * 0.085, 1.09, -0.38 + Math.floor(i / 9) * 0.08], [0.065, 0.02, 0.06], i === 12 ? '#cf6e47' : '#d8dcd6');
    f.put('plain', 'block', [0.58, 1.075, -0.3], [0.12, 0.05, 0.18], '#d8dcd6');
    f.cyl('plain', [-0.72, 1.05, -0.28], 0.07, 0.15, '#cf6e47');
    // lamp and books in reach
    f.cyl('metal', [-1.4, 1.05, -0.7], 0.13, 0.03, '#2f7a72');
    f.bar('metal', [-1.4, 1.05, -0.7], [-1.5, 1.6, -0.75], 0.026, '#2f7a72', 0.026, 'pole');
    f.bar('metal', [-1.5, 1.6, -0.75], [-1.2, 1.86, -0.6], 0.026, '#2f7a72', 0.026, 'pole');
    f.put('metal', 'cone', [-1.14, 1.83, -0.56], [0.15, 0.17, 0.15], '#2f7a72', [0.35, 0, 0.5]);
    f.put('glow', 'bead', [-1.12, 1.76, -0.54], 0.055, new THREE.Color(3.6, 2.2, 1));
    ['#a8472f', '#2f6a63', '#d0a04c', '#3c4d5a'].forEach((c, i) => f.box('paint', [1.35, 1.1 + i * 0.08, -0.55], [0.36 - i * 0.02, 0.07, 0.27], c, [0, i * 0.35, 0]));
    // chair pushed back, as if someone just got up
    k.within(0.35, 0.18, 0.72, 0.5, () => {
      k.put('plain', 'block', [0, 0.5, 0], [0.6, 0.13, 0.58], '#33464a');
      k.put('plain', 'block', [0, 0.95, 0.28], [0.56, 0.72, 0.1], '#33464a', [0.12, 0, 0]);
      k.cyl('metal', [0, 0.08, 0], 0.045, 0.38, '#3a4246', 'pole');
      [0, 1.257, 2.513, 3.77, 5.027].forEach((a) => f.bar('metal', [0, 0.1, 0], [Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32], 0.045, '#3a4246'));
    });
    // the plan, pinned up behind
    k.box('wood', [-0.02, 2.35, -1.96], [3.6, 1.15, 0.07], '#c9a677');
    [-1.15, 0, 1.15].forEach((x) => f.put('gloss', 'bead', [x, 2.76, -1.88], 0.035, '#c5402a'));
    // rug, plant, lantern on the floor
    f.box('plain', [0.1, 0.19, 0.55], [2.5, 0.015, 1.5], '#a8533a');
    f.box('plain', [0.1, 0.196, 0.55], [2.2, 0.015, 1.2], '#e0c79c');
    f.box('plain', [0.1, 0.202, 0.55], [1.9, 0.015, 0.9], '#3f7a74');
    k.cyl('plain', [-2, 0.18, -1.3], 0.27, 0.46, '#d8d2c4', 'taper');
    return k;
  }, []);
  const { bush, shrub } = useShared();
  const green = useMemo(() => {
    const p = new Parts();
    p.add([-2, 0.6, -1.3], [0.42, 0.55, 0.42], [0, 0, 0], '#6d9a4c');
    for (let i = 0; i < 9; i += 1) p.add([-2.4 + i * 0.6, 3.72, -1.2 + Math.sin(i * 2.4) * 0.9], [0.46, 0.22, 0.46], [0, i, 0], i % 3 ? '#6d9a4c' : '#8fae58');
    [[-2.45, 1.8], [2.45, -2]].forEach(([x, z]) => [0.8, 1.6, 2.5].forEach((y, i) => p.add([x, y, z], [0.24, 0.42, 0.24], [0, i, 0], '#7aa250')));
    return p;
  }, []);
  useLife(near, (t) => {
    code.offset.y = (-t * 0.025) % 1;
  });
  const next = ['Technical\nBlogging', 'Research\nPapers', 'Building\nAI Agents'];
  return (
    <Landmark id="present-workspace">
      <group rotation={[0, 0.36, 0]}>
        <Build kit={kit} />
        <Build kit={kit.fine} fine />
        <Batch parts={green} geometry={bush} material={shrub.colour} depth={shrub.depth} />
        <group position={[0, 1.57, -0.85]}>
          <Panel map={code} at={[0, 0, 0.02]} size={[0.96, 0.58]} glow={1.4} />
        </group>
        <Panel map={networkScreen()} at={[-0.97, 1.57, -0.665]} size={[0.82, 0.57]} turn={[0, 0.32, 0]} glow={1.35} />
        <Panel map={code} at={[0.97, 1.57, -0.665]} size={[0.82, 0.57]} turn={[0, -0.32, 0]} glow={1.2} />
        {next.map((t, i) => (
          <Panel key={t} map={sign(t, 256, 200, '#2d3f42', ['#fbf0d6', '#f6cfa9', '#d3e6da'][i], SANS, 600)} at={[-1.15 + i * 1.15, 2.35, -1.915]} size={[0.98, 0.77]} turn={[0, 0, [-0.03, 0.02, -0.02][i]]} />
        ))}
      </group>
    </Landmark>
  );
}

/* ---------- The unfinished path ---------- */
const NEXT = 13;
function Onward({ near }: { near: boolean }) {
  const { shape, mat } = useShared();
  const stones = useRef<THREE.InstancedMesh>(null);
  const edge = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    const k = new Kit(761);
    const f = k.fine;
    const lay = (x: number, z: number, big: boolean) => f.put('flag', 'slab', [x, land.height(x, z) + 0.02, z], [big ? 0.56 : 0.4, 0.09, big ? 0.46 : 0.34], '#f1e7d5', [0, k.r.range(0, 6), 0]);
    trail.forEach((p) => [-0.45, 0.45].forEach((o) => lay(p.x + k.r.range(-0.1, 0.1), p.z + o, true)));
    const line = new THREE.CatmullRomCurve3(ONWARD.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = 24;
    for (let i = 0; i <= n; i += 1) {
      const p = line.getPoint(i / n);
      const t = line.getTangent(i / n);
      [-0.42, 0.42].forEach((o) => {
        // the paving thins out before the edge
        if (i > 14 && k.r.next() < (i - 14) / 22) return;
        lay(p.x - t.z * o + k.r.range(-0.08, 0.08), p.z + t.x * o + k.r.range(-0.08, 0.08), true);
      });
    }
    // walk up to the observatory
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      [-0.5, 0.5].forEach((o) => lay(2.6 + (6.4 - 2.6) * t + o * 0.6, 7.9 + (3.6 - 7.9) * t + o * 0.5, true));
    }
    // where the building stops: a stack of stones, a trowel, a lantern on a post
    k.within(-13.1, land.height(-13.1, 7.6), 7.6, 0.4, () => {
      [[0, 0, 0], [0.5, 0, 0.1], [0.22, 0.17, 0.05], [0.1, 0, 0.42], [0.3, 0.34, 0.1]].forEach(([x, y, z], i) => k.put('flag', 'slab', [x, y + 0.07, z], [0.34, 0.11, 0.27], '#f1e7d5', [0, i * 1.3, 0]));
      f.box('metal', [-0.45, 0.05, 0.4], [0.16, 0.015, 0.26], '#aeb6b5', [0, 0.6, 0]);
      f.bar('wood', [-0.4, 0.06, 0.5], [-0.28, 0.1, 0.72], 0.04, '#8a6440', 0.04, 'pole');
    });
    k.within(-14.3, land.height(-14.3, 4.2) - 0.1, 4.2, 0, () => {
      k.cyl('wood', [0, 0, 0], 0.08, 2.5, '#6b4a30', 'pole');
      k.bar('wood', [0, 2.35, 0], [-0.6, 2.5, 0], 0.06, '#6b4a30');
      f.put('plain', 'cone', [-0.55, 2.3, 0], [0.2, 0.15, 0.2], '#26292a');
      f.put('glow', 'bead', [-0.55, 2.1, 0], 0.1, new THREE.Color(2.6, 1, 0.2));
    });
    return k;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const spots = useMemo(() => {
    const line = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15.6, 0.15, 5.2), new THREE.Vector3(-19, 1.4, 4.4), new THREE.Vector3(-22.4, 3.6, 2.4), new THREE.Vector3(-24.6, 6.4, -1.4), new THREE.Vector3(-24.6, 9.6, -6),
    ]);
    return Array.from({ length: NEXT }, (_, i) => ({ p: line.getPoint(i / (NEXT - 1)), s: 1 - (i / NEXT) * 0.45, yaw: i * 0.7 }));
  }, []);
  useLife(near, (t) => {
    // each new stone rises into place, holds, and the next one follows
    const front = ((t * 0.55) % (NEXT + 5)) - 1;
    spots.forEach(({ p, s, yaw }, i) => {
      const set = THREE.MathUtils.smoothstep(front - i, 0, 1.2);
      const k = i < 4 ? 1 : 0.42 + set * 0.58;
      d.position.set(p.x, p.y + Math.sin(t * 0.9 + i * 0.8) * 0.07 - (1 - k) * 1.1, p.z);
      d.rotation.set(Math.sin(t * 0.5 + i) * 0.05 * (i / 4), yaw * 0.25 + (1 - k) * 0.7, Math.cos(t * 0.6 + i) * 0.05 * (i / 4));
      d.scale.set(1.15 * s, 0.2 * s, 0.85 * s);
      d.updateMatrix();
      stones.current?.setMatrixAt(i, d.matrix);
      d.position.y -= 0.02;
      d.scale.set(1.22 * s, 0.07 * s, 0.92 * s);
      d.updateMatrix();
      edge.current?.setMatrixAt(i, d.matrix);
      const g = (i < 4 ? 0.3 : 0.12 + set * 0.9) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      edge.current?.setColorAt(i, c.setRGB(3 * g, 1.55 * g, 0.6 * g));
    });
    [stones.current, edge.current].forEach((m) => {
      if (!m) return;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  });
  return (
    <>
      <Build kit={kit} />
      <Build kit={kit.fine} fine />
      <instancedMesh ref={stones} args={[shape.block, mat.flag, NEXT]} castShadow frustumCulled={false} />
      <instancedMesh ref={edge} args={[shape.block, mat.glow, NEXT]} frustumCulled={false} />
    </>
  );
}

const TREES: TreeSpot[] = [
  { x: -8.6, z: -8.8, s: 1.3, shape: 0, tint: '#7d9a48' },
  { x: -3.6, z: -12.2, s: 1.2, shape: 2, tint: '#8c9f4c' },
  { x: -13.4, z: -4.4, s: 0.95, shape: 1, tint: '#86a04c' },
  { x: 14, z: 2.4, s: 0.85, shape: 1, tint: '#93a34e' },
  { x: 1.4, z: -13.4, s: 0.95, shape: 1, tint: '#789646' },
  { x: 12.2, z: 7.4, s: 0.72, shape: 3, tint: '#8c9f4c' },
];
const BUSHES: [number, number, number][] = [
  [-6.4, 4.6, 0.5], [-13.2, 2.6, 0.55], [1.4, 4.4, 0.42], [3.2, 5.6, 0.5], [9.2, 5, 0.55], [11.6, 5.2, 0.62], [5.8, 11.6, 0.6], [-4.6, 12.6, 0.55], [0.4, 13.6, 0.5], [-9.6, 11, 0.55], [9.6, 10.4, 0.5], [-6.8, -4.6, 0.6], [14.6, -1, 0.5], [2.4, -7.4, 0.5],
];

/** 07 Present and Beyond: the high point, and a path that is still being laid. */
export const Present = memo(function Present({ stage }: IslandProps) {
  const root = useRef<THREE.Group>(null);
  const near = useNear(root, 64, 72);
  return (
    <group ref={root}>
      <Land land={land} near={near} tint={TINT} rocks={[[-7.4, 12, 0.6], [7.4, 12.6, 0.7], [13.4, 6.2, 0.6], [-14.6, -1.6, 0.6], [-12, 10, 0.5], [2.4, 14.4, 0.5], [-11.2, -7.6, 0.8]]} falls={[1.15, 2.1]} vines={64} roots={26} />
      <Cascade land={land} angle={1.15} width={0.5} near={near} from={1.7} fall={15} />
      <Cascade land={land} angle={2.1} width={0.62} near={near} from={1.7} fall={17} />
      {stage > 1 && (
        <>
          <Observatory near={near} />
          <ColourTree near={near} />
          <Desk near={near} />
          <Onward near={near} />
          <Lamp island={I} at={[-1.6, 3, 2.2]} colour="#ffb05c" power={13} distance={9} order={0} seed={40} />
          <Lamp island={I} at={[-9.6, 2.7, 1.2]} colour="#ffc88c" power={9} distance={7} order={1} steady />
          <Lamp island={I} at={[6.2, 2.4, 2]} colour="#ffc07a" power={12} distance={9} order={2} steady />
          <Lamp island={I} at={[7.4, 7.6, -3]} colour="#ffb765" power={8} distance={7} order={3} steady />
          <Lamp island={I} at={[-14, 2, 5]} colour="#ffb05c" power={6} distance={7} order={4} seed={44} />
        </>
      )}
      {stage > 2 && (
        <Plants land={land} near={near} trees={TREES} bushes={BUSHES} grass={12500} tall={0.95}
          flowers={[[-5.4, 5.4, 1.3, ['#ffd98a', '#fff3dc', '#f2a37e']], [2.6, 10.6, 1.7, ['#e8876a', '#ffd2a8']], [-2, 12, 1.5, ['#fff3dc', '#ffd98a']], [9.8, 7.4, 1.2, ['#f5c0a0', '#fff3dc']], [-8.6, 11.4, 1, ['#ffd98a']], [6, 9, 1.1, ['#fff3dc', '#f2a37e']], [-12.6, 4, 0.8, ['#f5c0a0']]]} />
      )}
    </group>
  );
});
