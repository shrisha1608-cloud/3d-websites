import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from '../bridge';
import { worldTime } from '../clock';
import { Lamp } from '../kit/lights';
import { seeded } from '../kit/random';
import { SoftParticles } from '../kit/SoftParticles';
import { groundHeight } from '../layout';
import { progressToStop } from '../places';
import type { QualitySettings } from '../quality';
import { CHIMNEY } from './Cabin';
import { CABIN, height } from './field';

/* ---------- Lanterns ---------- */
const POSTS: { x: number; z: number; turn: number; stop: number }[] = [
  { x: -1.15, z: 4.35, turn: 0.4, stop: 0.86 },
  { x: 3.35, z: 4.05, turn: -0.5, stop: 1.02 },
  { x: 6.9, z: 1.75, turn: -1.1, stop: 1.12 },
];
const flicker = (i: number) => {
  const t = worldTime.value;
  return 1 + Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 3.1 + i * 4.7) * 0.16 + Math.sin(t * 13.7 + i) * 0.05;
};

function LanternBody({ mat }: { mat: THREE.Material }) {
  return (
    <>
      <mesh material={mat} castShadow>
        <sphereGeometry args={[0.07, 12, 10]} />
      </mesh>
      {[-0.1, 0.1].flatMap((x) =>
        [-0.1, 0.1].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0, z]}>
            <boxGeometry args={[0.022, 0.32, 0.022]} />
            <meshStandardMaterial color="#26292a" roughness={0.6} metalness={0.5} />
          </mesh>
        ))
      )}
      <mesh position={[0, -0.17, 0]}>
        <boxGeometry args={[0.27, 0.035, 0.27]} />
        <meshStandardMaterial color="#26292a" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.23, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.23, 0.16, 4]} />
        <meshStandardMaterial color="#26292a" roughness={0.6} metalness={0.5} />
      </mesh>
    </>
  );
}

function Lanterns({ bridge }: { bridge: MutableRefObject<JourneyBridge> }) {
  const flames = useMemo(() => [...POSTS, 0].map(() => new THREE.MeshBasicMaterial()), []);
  const swing = useRef<THREE.Group[]>([]);
  useEffect(() => () => flames.forEach((f) => f.dispose()), [flames]);

  useFrame(() => {
    const stop = progressToStop(bridge.current.progress);
    flames.forEach((m, i) => {
      const on = i < POSTS.length ? THREE.MathUtils.smoothstep(stop, POSTS[i].stop - 0.18, POSTS[i].stop) : 1;
      const f = flicker(i) * (0.12 + on * 0.88);
      m.color.setRGB(2.3 * f, 0.72 * f, 0.1 * f);
      const s = swing.current[i];
      if (s) s.rotation.z = Math.sin(worldTime.value * 1.5 + i * 1.8) * 0.06;
    });
  });

  return (
    <>
      {POSTS.map((p, i) => (
        <group key={i} position={[p.x, height(p.x, p.z), p.z]} rotation={[0, p.turn, 0]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.065, 1.9, 8]} />
            <meshStandardMaterial color="#5a422d" roughness={0.9} />
          </mesh>
          <mesh position={[0.2, 1.72, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow>
            <cylinderGeometry args={[0.025, 0.035, 0.5, 6]} />
            <meshStandardMaterial color="#5a422d" roughness={0.9} />
          </mesh>
          <group position={[0.4, 1.74, 0]} ref={(g) => g && (swing.current[i] = g)}>
            <group position={[0, -0.36, 0]}>
              <LanternBody mat={flames[i]} />
              <Lamp island={0} at={[p.x + Math.cos(p.turn) * 0.4, height(p.x, p.z) + 1.33, p.z - Math.sin(p.turn) * 0.4 + 0.2]} colour="#ffab58" power={5.5} distance={5} seed={i + 2} order={2} from={p.stop - 0.18} />
            </group>
          </group>
        </group>
      ))}
      {/* porch lantern: someone is always in */}
      <group position={[CABIN.x - 1.95, groundHeight(0, CABIN.x, CABIN.z) + 2.4, CABIN.z + 2.95]} ref={(g) => g && (swing.current[3] = g)}>
        <group position={[0, -0.25, 0]}>
          <LanternBody mat={flames[3]} />
          <Lamp island={0} at={[CABIN.x - 1.85, groundHeight(0, CABIN.x, CABIN.z) + 2.05, CABIN.z + 3.1]} colour="#ffab58" power={5.5} distance={4.5} seed={5} order={1} />
        </group>
      </group>
    </>
  );
}

/* ---------- Fireflies ---------- */
function Fireflies({ count }: { count: number }) {
  const [geo, mat] = useMemo(() => {
    const r = seeded(90);
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const a = r.range(0, 6.283);
      const d = r.range(3, 8.6);
      p.set([Math.cos(a) * d, height(Math.cos(a) * d, Math.sin(a) * d) + r.range(0.4, 1.7), Math.sin(a) * d], i * 3);
      s[i] = r.next() * 50;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: worldTime },
      vertexShader: `attribute float aSeed; uniform float uTime; varying float vA;
        void main() {
          vec3 p = position + vec3(sin(uTime * 0.41 + aSeed), sin(uTime * 0.73 + aSeed * 1.7) * 0.5, cos(uTime * 0.37 + aSeed * 2.3)) * 0.7;
          vA = pow(max(0.0, sin(uTime * 1.1 + aSeed * 3.0)), 3.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(150.0 / -mv.z, 2.0, 16.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 5.0) * vA;
          gl_FragColor = vec4(vec3(2.6, 1.9, 0.7), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [g, m];
  }, [count]);
  return <points geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />;
}

/* ---------- Birds ---------- */
function Birds({ count }: { count: number }) {
  const [geo, mat] = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    // body, then two jointed wings; x is the wing span
    const pos = [
      0, 0, 0.42, 0.07, 0, 0, -0.07, 0, 0, 0.07, 0, 0, 0, 0, -0.45, -0.07, 0, 0,
      0.05, 0, 0.12, 0.55, 0, 0.02, 0.05, 0, -0.14, 0.55, 0, 0.02, 0.5, 0, -0.16, 0.05, 0, -0.14, 0.55, 0, 0.02, 1.05, 0, -0.2, 0.5, 0, -0.16,
      -0.05, 0, 0.12, -0.05, 0, -0.14, -0.55, 0, 0.02, -0.55, 0, 0.02, -0.05, 0, -0.14, -0.5, 0, -0.16, -0.55, 0, 0.02, -0.5, 0, -0.16, -1.05, 0, -0.2,
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const r = seeded(14);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) a.set([r.range(-0.5, 0.5), r.range(-1.6, 1.6), r.range(-2.4, 2.4), r.next() * 6.28], i * 4);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime: worldTime },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; varying float vL;
        void main() {
          float a = uTime * 0.16 + aSeed.x;
          float rad = 13.0 + aSeed.z + sin(uTime * 0.11) * 3.0;
          vec3 c = vec3(cos(a) * rad, 9.5 + aSeed.y + sin(uTime * 0.3 + aSeed.w) * 0.8, sin(a) * rad - 4.0);
          float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.55 + aSeed.w));
          float flap = sin(uTime * 8.5 + aSeed.w * 3.0) * mix(0.12, 0.62, glide) + 0.12;
          vec3 p = position;
          float x = abs(p.x);
          p.y += flap * x * (0.6 + x * 0.5);
          p.x *= cos(flap * 0.6);
          p *= 0.42;
          vec3 f = normalize(vec3(-sin(a), 0.0, cos(a)));
          vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), f));
          vec3 w = c + s * p.x + vec3(0.0, 1.0, 0.0) * (p.y + p.x * 0.28) + f * p.z;
          vL = 0.5 + flap * 0.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying float vL;
        void main() {
          gl_FragColor = vec4(mix(vec3(0.030, 0.034, 0.036), vec3(0.22, 0.15, 0.10), vL), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [g, m];
  }, [count]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />;
}

export function Life({ q, bridge, near }: { q: QualitySettings; bridge: MutableRefObject<JourneyBridge>; near: boolean }) {
  const base = groundHeight(0, CABIN.x, CABIN.z);
  return (
    <>
      <Lanterns bridge={bridge} />
      <group visible={near}>
      <SoftParticles seed={2} count={Math.round(22 * q.particles)} origin={[CHIMNEY[0], base + CHIMNEY[1] + 0.15, CHIMNEY[2]]} scatter={[0.12, 0.05, 0.12]} drift={[-2.1, 3.6, 0.6]} life={7} size={[0.35, 2.3]} colour="#b9b0a6" opacity={0.34} />
      <Fireflies count={Math.round(30 * q.particles)} />
      <Birds count={q.particles > 0.5 ? 9 : 5} />
      </group>
    </>
  );
}
