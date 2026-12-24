import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from '../bridge';
import { worldTime } from '../clock';
import { waterMaterial } from '../origin/Water';
import type { Vec3 } from '../places';
import type { LandShape } from './land';
import { SoftParticles } from './SoftParticles';
import { useShared } from './shared';

export interface IslandProps {
  bridge: MutableRefObject<JourneyBridge>;
  /** How much of the island may be built so far: 1 land, 2 buildings, 3 plants and life */
  stage: number;
}

const at = new THREE.Vector3();
/** True while the camera is close enough for small detail. */
export function useNear(root: RefObject<THREE.Object3D>, enter = 50, leave = 57) {
  const [near, setNear] = useState(true);
  useFrame(({ camera }) => {
    if (!root.current) return;
    const d = root.current.getWorldPosition(at).distanceTo(camera.position);
    const next = near ? d < leave : d < enter;
    if (next !== near) setNear(next);
  });
  return near;
}

const eye = new THREE.Vector3();
/** A flat picture: screen, sign or page. `glow` above 0 makes it give light. */
export function Panel({ map, at: p, size, turn = [0, 0, 0], glow = 0, clear = false }: {
  map: THREE.Texture;
  at: Vec3;
  size: [number, number];
  turn?: Vec3;
  glow?: number;
  clear?: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.visible = eye.setFromMatrixPosition(ref.current.matrixWorld).distanceToSquared(camera.position) < 72 * 72;
  });
  return (
    <mesh ref={ref} position={p} rotation={turn}>
      <planeGeometry args={size} />
      {glow ? (
        <meshBasicMaterial map={map} color={new THREE.Color(glow, glow, glow)} transparent={clear} />
      ) : (
        <meshStandardMaterial map={map} roughness={0.85} transparent={clear} alphaTest={clear ? 0.3 : 0} />
      )}
    </mesh>
  );
}

/** Runs only while its island is near, so distant islands cost no script time. */
export function useLife(near: boolean, step: (t: number, dt: number) => void) {
  const last = useRef(worldTime.value);
  useFrame(() => {
    const t = worldTime.value;
    const dt = Math.min(0.05, t - last.current);
    last.current = t;
    if (near) step(t, dt);
  });
}

/** Water that leaves the rim at `angle` and falls away into mist. */
export function Cascade({ land, angle, width = 0.7, fall = 11, from = 1.6, near }: {
  land: LandShape;
  angle: number;
  width?: number;
  fall?: number;
  /** How far back from the rim the stream starts */
  from?: number;
  near: boolean;
}) {
  const { q } = useShared();
  const built = useMemo(() => {
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new THREE.Vector3(-out.z, 0, out.x);
    const edge = land.outline(angle);
    const y = land.height(out.x * (edge - from), out.z * (edge - from)) + 0.05;
    const pts: { p: THREE.Vector3; w: number; v: number; foam: number; fade: number }[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      const d = edge - from + from * t;
      const w = width * (1.15 - 0.3 * t);
      pts.push({ p: out.clone().multiplyScalar(d).setY(Math.max(y - 0.03 * t, land.height(out.x * d, out.z * d) + 0.04)), w, v: 0.7 + t * 0.6, foam: t > 0.7 ? (t - 0.7) * 2 : 0, fade: THREE.MathUtils.smoothstep(t, 0, 0.3) });
    }
    const lip = pts[8].p.clone();
    for (let i = 1; i <= 24; i += 1) {
      const t = i / 24;
      pts.push({
        p: lip.clone().addScaledVector(out, 0.75 * Math.sqrt(t) + t * 0.7).add(new THREE.Vector3(0, -(t * t * 0.55 + t * 0.45) * fall, 0)),
        w: width * (0.72 + t), v: 1.4 + t * 2.4, foam: 0.62, fade: 1 - THREE.MathUtils.smoothstep(t, 0.3, 0.86),
      });
    }
    const pos: number[] = [];
    const nor: number[] = [];
    const flow: number[] = [];
    const idx: number[] = [];
    const COLS = 6;
    let dist = 0;
    pts.forEach((s, i) => {
      if (i) dist += s.p.distanceTo(pts[i - 1].p) / s.v;
      for (let c = 0; c <= COLS; c += 1) {
        const k = c / COLS - 0.5;
        const bulge = i > 8 ? (0.25 - k * k) * 0.35 : 0;
        pos.push(s.p.x + side.x * k * s.w * 2 + out.x * bulge, s.p.y, s.p.z + side.z * k * s.w * 2 + out.z * bulge);
        nor.push(...(i > 8 ? [out.x, 0.1, out.z] : [0, 1, 0]));
        flow.push(k + 0.5, dist, s.foam, s.fade);
        if (i < pts.length - 1 && c < COLS) {
          const a = i * (COLS + 1) + c;
          idx.push(a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 4));
    g.setIndex(idx);
    return { g, m: waterMaterial('flow'), mist: lip.clone().addScaledVector(out, 1).setY(lip.y - fall * 0.6).toArray() as Vec3 };
  }, [land, angle, width, fall, from]);
  useEffect(() => () => {
    built.g.dispose();
    built.m.dispose();
  }, [built]);
  return (
    <>
      <mesh geometry={built.g} material={built.m} renderOrder={2} raycast={() => null} />
      <group visible={near}>
        <SoftParticles seed={angle * 10} count={Math.round(20 * q.particles)} origin={built.mist} scatter={[1.4, 2.4, 1.4]} drift={[-1.4, -1.6, 0.5]} life={5.5} size={[1, 4]} colour="#b4c4c0" opacity={0.15} />
      </group>
    </>
  );
}

/** Still water with a moving surface */
export function Pool({ at: p, size, round = false }: { at: Vec3; size: [number, number]; round?: boolean }) {
  const mat = useMemo(() => waterMaterial('pool', round ? size[0] : 40), [round, size]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} position={p} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      {round ? <circleGeometry args={[size[0], 44]} /> : <planeGeometry args={size} />}
    </mesh>
  );
}

/** A strip that follows points on the ground: roads, paths, stripes. */
export function stripGeometry(pts: [number, number][], width: number, y: number, thick = 0.12) {
  const line = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(8, Math.round(line.getLength() * 2));
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const p = line.getPointAt(i / n);
    const t = line.getTangentAt(i / n);
    const nx = -t.z * width * 0.5;
    const nz = t.x * width * 0.5;
    pos.push(p.x - nx, y - thick, p.z - nz, p.x - nx, y, p.z - nz, p.x + nx, y, p.z + nz, p.x + nx, y - thick, p.z + nz);
    if (i < n) {
      const a = i * 4;
      for (let k = 0; k < 3; k += 1) idx.push(a + k, a + k + 1, a + k + 4, a + k + 1, a + k + 5, a + k + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return { geometry: flat, line };
}
