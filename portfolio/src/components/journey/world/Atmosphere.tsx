import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from './bridge';
import { worldTime } from './clock';
import { seeded } from './kit/random';
import { puffTexture } from './kit/textures';
import { centre } from './layout';
import { LAST_STOP, places, progressToStop } from './places';
import type { QualitySettings } from './quality';
import { SKY_FN, SUN, skyMaterial } from './Sky';

/* ------------------------------------------------------------------ */
/* Height fog: thick over the clouds, thin above, warm towards the sun  */
/* ------------------------------------------------------------------ */
const sun = `vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})`;

/** Replaces three.js's flat fog for every material. Has to run before any of them compile. */
export function installHeightFog() {
  const c = THREE.ShaderChunk as unknown as Record<string, string>;
  if (c.fog_vertex.includes('vFogWorld')) return;
  c.fog_pars_vertex = `
    #ifdef USE_FOG
      varying vec3 vFogWorld;
    #endif`;
  c.fog_vertex = `
    #ifdef USE_FOG
      vFogWorld = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
    #endif`;
  c.fog_pars_fragment = `
    #ifdef USE_FOG
      uniform vec3 fogColor;
      uniform float fogDensity;
      varying vec3 vFogWorld;
      vec3 applyHeightFog(vec3 col, vec3 world, vec3 cool, float density) {
        vec3 ray = world - cameraPosition;
        float dist = length(ray);
        vec3 dir = ray / max(dist, 0.001);
        float fall = 0.034;
        float start = exp(-(cameraPosition.y + 20.0) * fall);
        float slope = dir.y * fall;
        float path = abs(slope) < 0.0004 ? dist : (1.0 - exp(-dist * slope)) / slope;
        float amount = 1.0 - exp(-density * start * path * smoothstep(6.0, 60.0, dist));
        float warm = pow(max(dot(normalize(vec3(dir.x, dir.y * 0.5, dir.z)), ${sun}), 0.0), 3.0);
        vec3 haze = mix(cool, vec3(0.62, 0.31, 0.16), warm * 0.8);
        return mix(col, haze, clamp(amount, 0.0, 0.94));
      }
    #endif`;
  c.fog_fragment = `
    #ifdef USE_FOG
      gl_FragColor.rgb = applyHeightFog(gl_FragColor.rgb, vFogWorld, fogColor, fogDensity);
    #endif`;
}

/* ------------------------------------------------------------------ */
/* Image-based light from the sky itself                                */
/* ------------------------------------------------------------------ */
export function SkyLight() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const room = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMaterial(true));
    room.add(dome);
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0.02);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.95;
    dome.geometry.dispose();
    dome.material.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Sun: the shadow area follows the camera's stop                       */
/* ------------------------------------------------------------------ */
export function Sun({ bridge, q, still }: { bridge: MutableRefObject<JourneyBridge>; q: QualitySettings; still: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const target = useMemo(() => new THREE.Object3D(), []);
  const s = useRef({ at: new THREE.Vector3(1e6, 0, 0), half: 0, frame: 0, warm: 0 }).current;
  const [goal, right, up, a] = useMemo(() => {
    const r = new THREE.Vector3(0, 1, 0).cross(SUN).normalize();
    return [new THREE.Vector3(), r, SUN.clone().cross(r).normalize(), new THREE.Vector3()];
  }, []);

  useEffect(() => {
    scene.add(target);
    return () => {
      scene.remove(target);
    };
  }, [scene, target]);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    s.half = 0;
    s.warm = 0;
  }, [gl, q, s]);

  useFrame(() => {
    const l = light.current;
    if (!l) return;
    const stop = progressToStop(bridge.current.progress);
    const i = THREE.MathUtils.clamp(stop - 1, 0, places.length - 1);
    const n = Math.floor(i);
    goal.copy(centre(places[n])).lerp(a.copy(centre(places[Math.min(places.length - 1, n + 1)])), i - n);
    const wide = THREE.MathUtils.clamp(Math.max(1 - stop, stop - (LAST_STOP - 1)), 0, 1);
    goal.lerp(a.set(0, 14, 0), wide);
    const half = Math.round(THREE.MathUtils.lerp(30, 84, THREE.MathUtils.smoothstep(wide, 0, 1)));

    // Whole-texel steps keep shadow edges from crawling while the camera travels.
    const texel = (half * 2) / q.shadowMap;
    const x = Math.round(goal.dot(right) / texel) * texel;
    const y = Math.round(goal.dot(up) / texel) * texel;
    const z = goal.dot(SUN);
    goal.copy(right).multiplyScalar(x).addScaledVector(up, y).addScaledVector(SUN, z);

    s.frame += 1;
    s.warm += 1;
    // Only re-rasterize shadows when the sun frustum moves meaningfully (prevents per-frame scroll stalls).
    const moved = s.warm <= 2 || goal.distanceToSquared(s.at) > 4 || Math.abs(half - s.half) >= 2;
    if (moved) {
      s.at.copy(goal);
      if (half !== s.half) {
        s.half = half;
        const c = l.shadow.camera;
        c.left = c.bottom = -half;
        c.right = c.top = half;
        c.updateProjectionMatrix();
      }
      target.position.copy(goal);
      target.updateMatrixWorld();
      l.position.copy(goal).addScaledVector(SUN, 130);
    }
    const swaying = q.liveShadows && !still && stop > 0.5 && stop < 7.6 && s.frame % 2 === 0;
    if (moved || swaying) gl.shadowMap.needsUpdate = true;
  });

  return (
    <directionalLight
      key={q.shadowMap}
      ref={light}
      target={target}
      color="#ffb069"
      intensity={5.4}
      castShadow
      shadow-mapSize={[q.shadowMap, q.shadowMap]}
      shadow-bias={-0.0004}
      shadow-normalBias={q.shadowMap > 2048 ? 0.035 : q.shadowMap > 1024 ? 0.06 : 0.1}
      shadow-radius={q.softShadows ? 1 : 3}
    >
      <orthographicCamera attach="shadow-camera" args={[-30, 30, 30, -30, 10, 270]} />
    </directionalLight>
  );
}

/* ------------------------------------------------------------------ */
/* Cloud banks at several depths                                        */
/* ------------------------------------------------------------------ */
export function Clouds({ count }: { count: number }) {
  const [geo, mat] = useMemo(() => {
    const r = seeded(63);
    const g = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    g.setAttribute('uv', plane.attributes.uv);
    const at = new Float32Array(count * 4);
    const look = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      const layer = i % 3;
      if (layer < 2) {
        // low banks around and under the islands
        const p = places[i % places.length].position;
        const a = r.range(0, 6.283);
        const d = r.range(16, 44);
        at.set([p[0] + Math.cos(a) * d, r.range(-22, -9) + p[1] * 0.35, p[2] + Math.sin(a) * d, r.range(22, 46)], i * 4);
        look.set([r.next(), r.range(0.34, 0.5), r.range(0.3, 0.6), r.range(0.25, 0.55)], i * 4);
      } else {
        // tall, far banks on the horizon
        const a = (i / count) * 6.283 * 3 + r.range(-0.3, 0.3);
        const d = r.range(170, 290);
        at.set([Math.cos(a) * d, r.range(-14, 34), Math.sin(a) * d, r.range(80, 160)], i * 4);
        look.set([r.next(), r.range(0.28, 0.42), r.range(0.5, 0.9), r.range(0.05, 0.2)], i * 4);
      }
    }
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
    g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: worldTime, uMap: { value: puffTexture() }, uSun: { value: SUN } },
      vertexShader: `
        attribute vec4 aAt;
        attribute vec4 aLook;
        uniform float uTime;
        uniform vec3 uSun;
        varying vec2 vUv;
        varying vec2 vSunUv;
        varying vec3 vWorld;
        varying float vA;
        void main() {
          vec3 c = aAt.xyz;
          c.x += sin(uTime * 0.02 * aLook.w * 4.0 + aLook.x * 6.28) * 9.0 * aLook.w;
          c.z += cos(uTime * 0.017 + aLook.x * 6.28) * 5.0 * aLook.w;
          vec4 mv = viewMatrix * vec4(c, 1.0);
          float dist = -mv.z;
          mv.xy += position.xy * aAt.w * vec2(1.0, aLook.z);
          vUv = aLook.x > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv;
          vec2 sv = (viewMatrix * vec4(uSun, 0.0)).xy;
          vSunUv = normalize(sv + 1e-4) * 0.09 * vec2(aLook.x > 0.5 ? -1.0 : 1.0, 1.0);
          vWorld = c;
          vA = aLook.y * smoothstep(aAt.w * 0.35, aAt.w * 1.1, dist);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        ${SKY_FN}
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying vec2 vSunUv;
        varying vec3 vWorld;
        varying float vA;
        void main() {
          float a = texture2D(uMap, vUv).a;
          float towards = texture2D(uMap, vUv + vSunUv).a;
          float lit = clamp(0.42 + (a - towards) * 1.6, 0.0, 1.0);
          vec3 dir = normalize(vWorld - cameraPosition);
          float toSun = pow(max(dot(dir, uSun), 0.0), 2.0);
          vec3 c = mix(vec3(0.060, 0.120, 0.145), mix(vec3(0.34, 0.30, 0.27), vec3(1.05, 0.55, 0.28), toSun), lit);
          float far = 1.0 - exp(-length(vWorld - cameraPosition) * 0.0045);
          c = mix(c, skyColour(normalize(vec3(dir.x, max(dir.y, 0.015), dir.z))), far * 0.62);
          gl_FragColor = vec4(c, smoothstep(0.0, 0.85, a) * vA);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [g, m];
  }, [count]);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={3} raycast={() => null} />;
}
