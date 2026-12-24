import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { worldTime } from '../clock';
import { SoftParticles } from '../kit/SoftParticles';
import { detailTexture } from '../kit/textures';
import type { QualitySettings } from '../quality';
import { SUN } from '../Sky';
import { cliff, POOL, RIM, rimAngle, STREAM, waterLevel } from './field';

const FALL = 11;

/**
 * One ribbon from the pool to the end of the fall. `aFlow` holds the distance
 * the water has travelled and how fast it moves there, so the surface stretches
 * and speeds up as it drops.
 */
function ribbon() {
  const line = new THREE.CatmullRomCurve3(STREAM.map(([x, z], i) => new THREE.Vector3(x, waterLevel(i / 3), z)));
  const out = new THREE.Vector3(Math.cos(rimAngle), 0, Math.sin(rimAngle));
  const pts: { p: THREE.Vector3; w: number; v: number; foam: number; fade: number }[] = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    pts.push({ p: line.getPoint(t), w: 0.62 - 0.26 * t, v: 0.6 + t * 0.6, foam: t > 0.75 ? (t - 0.75) * 2.4 : 0, fade: THREE.MathUtils.smoothstep(t, 0.2, 0.5) });
  }
  const lip = pts[pts.length - 1].p.clone();
  const wall = cliff(rimAngle, 0.02);
  const clear = Math.max(0.35, Math.hypot(wall.x, wall.z) - Math.hypot(RIM[0], RIM[1]) + 0.5);
  for (let i = 1; i <= 30; i += 1) {
    const t = i / 30;
    const drop = t * t * 0.55 + t * 0.45;
    pts.push({
      p: lip.clone().addScaledVector(out, clear * Math.sqrt(t) + t * 0.6).add(new THREE.Vector3(0, -drop * FALL, 0)),
      w: 0.36 + t * 0.5, v: 1.4 + t * 2.4, foam: 0.62, fade: 1 - THREE.MathUtils.smoothstep(t, 0.3, 0.86),
    });
  }
  const side = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const pos: number[] = [];
  const nor: number[] = [];
  const flow: number[] = [];
  const idx: number[] = [];
  const COLS = 8;
  let dist = 0;
  const n = new THREE.Vector3();
  pts.forEach((q, i) => {
    tan.copy(pts[Math.min(pts.length - 1, i + 1)].p).sub(pts[Math.max(0, i - 1)].p).normalize();
    side.set(-out.z, 0, out.x);
    if (i < 12) side.crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize().negate();
    n.crossVectors(tan, side).normalize();
    if (n.dot(out) < 0 && i > 14) n.negate();
    if (n.y < 0 && i <= 14) n.negate();
    if (i) dist += q.p.distanceTo(pts[i - 1].p) / q.v;
    for (let c = 0; c <= COLS; c += 1) {
      const k = c / COLS - 0.5;
      const bulge = (0.25 - k * k) * 0.35 * (i > 14 ? 1 : 0.1);
      pos.push(q.p.x + side.x * k * q.w * 2 + n.x * bulge, q.p.y + side.y * k * q.w * 2 + n.y * bulge, q.p.z + side.z * k * q.w * 2 + n.z * bulge);
      nor.push(n.x, n.y, n.z);
      flow.push(k + 0.5, dist, q.foam, q.fade);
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
  return g;
}

export function waterMaterial(kind: 'pool' | 'flow', shore = POOL.r + 0.1) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#1d4a4c', roughness: 0.07, metalness: 0.0, transparent: true, depthWrite: kind === 'pool', side: THREE.DoubleSide, envMapIntensity: 1.5,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = worldTime;
    s.uniforms.uDetail = { value: detailTexture() };
    s.uniforms.uSunDir = { value: SUN };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${kind === 'flow' ? 'attribute vec4 aFlow;' : ''}\nvarying vec4 vFlow;\nvarying vec2 vAt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFlow = ${kind === 'flow' ? 'aFlow' : 'vec4(0.5, 0.0, 0.0, 1.0)'};\nvAt = position.${kind === 'flow' ? 'xz' : 'xy'};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform sampler2D uDetail;\nuniform vec3 uSunDir;\nvarying vec4 vFlow;\nvarying vec2 vAt;')
      .replace(
        '#include <map_fragment>',
        kind === 'flow'
          ? `float run = vFlow.y - uTime * 0.55;
             vec4 w1 = texture2D(uDetail, vec2(vFlow.x * 0.62, run * mix(0.34, 0.13, step(0.5, vFlow.z))));
             vec4 w2 = texture2D(uDetail, vec2(vFlow.x * 1.7 + 0.37, run * mix(0.62, 0.21, step(0.5, vFlow.z))));
             float streak = w1.b * 0.55 + w2.b * 0.55;
             float edge = smoothstep(0.0, 0.2, vFlow.x) * smoothstep(1.0, 0.8, vFlow.x);
             float foam = smoothstep(0.62 - vFlow.z * 0.42, 0.95 - vFlow.z * 0.25, streak);
             foam = max(foam, (1.0 - edge) * 0.45 * step(0.02, vFlow.z));
             float falling = smoothstep(0.35, 0.6, vFlow.z);
             diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.16, 0.27, 0.28), falling), vec3(0.88, 0.90, 0.86), foam);
             float torn = smoothstep(0.55, 0.95, edge * 0.75 + streak * 0.62);
             diffuseColor.a = mix(mix(0.72, 0.34, falling), 0.94, foam) * vFlow.w * mix(1.0, torn, falling);`
          : `vec4 w1 = texture2D(uDetail, vAt * 0.2 + vec2(uTime * 0.021, uTime * 0.013));
             vec4 w2 = texture2D(uDetail, vAt * 0.31 - vec2(uTime * 0.017, -uTime * 0.02));
             float foam = 0.0;
             float shore = smoothstep(1.0, 0.72, length(vAt) / ${shore.toFixed(2)});
             diffuseColor.a = mix(0.55, 0.9, shore);`
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.06, 0.7, foam);')
      .replace(
        '#include <normal_fragment_maps>',
        'normal = normalize(normal + vec3((w1.rg + w2.rg - 1.0) * 0.16, 0.0));'
      );
  };
  mat.customProgramCacheKey = () => `water:${kind}:${shore}`;
  return mat;
}

export function Water({ q }: { q: QualitySettings }) {
  const built = useMemo(() => ({ ribbon: ribbon(), flow: waterMaterial('flow'), pool: waterMaterial('pool') }), []);
  useEffect(() => () => Object.values(built).forEach((x) => x.dispose()), [built]);
  const rimX = RIM[0] + Math.cos(rimAngle) * 0.8;
  const rimZ = RIM[1] + Math.sin(rimAngle) * 0.8;
  return (
    <>
      <mesh material={built.pool} position={[POOL.x, waterLevel(0) - 0.005, POOL.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[POOL.r + 0.1, 40]} />
      </mesh>
      <mesh geometry={built.ribbon} material={built.flow} renderOrder={2} raycast={() => null} />
      <SoftParticles seed={3} count={Math.round(34 * q.particles)} origin={[rimX, -6.5, rimZ]} scatter={[1.5, 2.6, 1.5]} drift={[-1.6, -1.8, 0.6]} life={5.5} size={[1.0, 4.2]} colour="#b4c4c0" opacity={0.15} />
      <SoftParticles seed={4} count={Math.round(12 * q.particles)} origin={[RIM[0], waterLevel(1) - 0.3, RIM[1]]} scatter={[0.4, 0.2, 0.4]} drift={[-0.4, 0.5, 0.3]} life={3} size={[0.4, 1.3]} colour="#dfe2d6" opacity={0.2} />
    </>
  );
}
