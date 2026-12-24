import * as THREE from 'three';
import { phase } from '@/lib/scrollState';
import { mulberry32 } from '@/lib/random';
import { fireLevel } from './Oven';
import { CUES, OVEN_FLOOR_Z } from './AssemblyPizza';
import { STATION, type Actor, type Frame, type Kit } from './stage';

/**
 * Flour, embers and steam. Every system is one instanced draw call and all the
 * motion happens on the GPU: the CPU only writes a handful of uniforms.
 */
function particles(count: number, seed: number, vertexMotion: string, fragment: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending) {
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  g.setAttribute('uv', quad.getAttribute('uv'));
  const r = mulberry32(seed);
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => r()), 4));
  g.instanceCount = count;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uCenter: { value: new THREE.Vector3() }, ...uniforms },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime; uniform vec3 uCenter; varying vec2 vUv; varying float vLife; varying vec4 vSeed;
      void main() {
        vUv = uv; vSeed = aSeed;
        vec3 p; float size;
        ${vertexMotion}
        vec4 mv = viewMatrix * vec4(p + uCenter, 1.0);
        mv.xy += position.xy * size;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying float vLife; varying vec4 vSeed;
      ${fragment}`,
    transparent: true, depthWrite: false, blending,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, u: mat.uniforms };
}

const tail = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

export function createAtmosphere(kit: Kit): Actor {
  const group = new THREE.Group();
  const { q, tex } = kit;

  const flour = particles(
    q.flour, 1,
    `float t = uTime * (0.02 + aSeed.w * 0.03) + aSeed.x * 7.0;
     p = vec3((aSeed.x - 0.5) * 20.0 + sin(t * 3.0 + aSeed.y * 6.0) * 0.8, fract(aSeed.y - t * 0.35) * 9.0, (aSeed.z - 0.5) * 13.0 + cos(t * 2.3) * 0.6);
     vLife = sin(fract(aSeed.y - t * 0.35) * 3.14159);
     size = 0.025 + pow(aSeed.w, 3.0) * 0.07;`,
    `uniform vec3 uColor;
     void main() { float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); a *= a * vLife * uOpacity;
       if (a < 0.003) discard; gl_FragColor = vec4(uColor, a); ${tail} }`,
    { uColor: { value: new THREE.Color('#fff3da') } }, THREE.NormalBlending,
  );

  const embers = particles(
    q.embers, 2,
    `float life = fract(aSeed.x + uTime * (0.05 + aSeed.y * 0.09));
     vLife = life;
     float sway = sin(uTime * (0.8 + aSeed.z) + aSeed.w * 20.0);
     p = vec3((aSeed.z - 0.5) * 5.0 + sway * 0.5 * life - 1.0 * (1.0 - life), 0.6 + life * (3.0 + aSeed.w * 4.0), -5.5 + life * 9.0 * (0.4 + aSeed.y));
     size = (0.035 + aSeed.w * aSeed.w * 0.06) * (1.0 - life * 0.6);`,
    `void main() { float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, d);
       float f = 0.6 + 0.4 * sin(uTime * 11.0 * (0.5 + vSeed.y) + vSeed.x * 40.0);
       a *= smoothstep(0.0, 0.08, vLife) * smoothstep(1.0, 0.55, vLife) * uOpacity * f;
       if (a < 0.003) discard;
       gl_FragColor = vec4(mix(vec3(4.5, 1.7, 0.35), vec3(2.4, 0.35, 0.05), vLife) * a, a);
       #ifdef TONE_MAPPING
         gl_FragColor.rgb = min(gl_FragColor.rgb * 0.4, 1.0);
       #endif
       #include <colorspace_fragment> }`,
    {}, THREE.AdditiveBlending,
  );
  embers.u.uCenter.value.set(STATION.oven, 0, -2);

  const steam = particles(
    q.steam, 3,
    `float life = fract(aSeed.x + uTime * (0.075 + aSeed.y * 0.05));
     vLife = life;
     float a = aSeed.z * 6.283; float r = sqrt(aSeed.w) * 1.7;
     p = vec3(cos(a) * r + sin(uTime * 0.5 + aSeed.x * 9.0) * 0.35 * life, 0.35 + life * 4.6, sin(a) * r * 0.8);
     size = 1.3 + life * 2.8;`,
    `uniform sampler2D uNoise; uniform vec3 uColor;
     void main() { float d = length(vUv - 0.5) * 2.0;
       float n = texture2D(uNoise, vUv * 0.34 + vSeed.xy + vec2(0.0, -uTime * 0.05)).r;
       float a = smoothstep(1.0, 0.1, d) * smoothstep(0.38, 0.85, n) * smoothstep(0.0, 0.25, vLife) * smoothstep(1.0, 0.4, vLife) * uOpacity;
       if (a < 0.003) discard; gl_FragColor = vec4(uColor, a); ${tail} }`,
    { uNoise: { value: tex.smoke }, uColor: { value: new THREE.Color('#ffe9cf') } }, THREE.NormalBlending,
  );

  group.add(flour.mesh, embers.mesh, steam.mesh);
  const at = new THREE.Vector3();

  return {
    group,
    update(f: Frame) {
      const p = f.beat;
      // reduced motion: the air is still, the light and objects remain
      const t = f.reduced ? 40 : f.t;
      flour.u.uTime.value = embers.u.uTime.value = steam.u.uTime.value = t;

      f.camera.getWorldDirection(at).multiplyScalar(9).add(f.camera.position);
      flour.u.uCenter.value.set(at.x, 0, 1);
      const day = 1 - phase(p, 6.5, 7) * (1 - phase(p, 9.4, 10));
      flour.u.uOpacity.value = 0.25 + 0.5 * day + 0.25 * phase(p, 1.8, 2.2) * (1 - phase(p, 2.6, 3));

      const hot = phase(p, 6.75, 7.1) * (1 - phase(p, 8.2, 8.7));
      embers.mesh.visible = hot > 0.01;
      embers.u.uOpacity.value = hot * fireLevel(p);

      const fresh = phase(p, CUES.bake[0] + 0.05, CUES.bake[1]) * (1 - phase(p, 8.55, 8.9));
      const served = phase(p, 9.6, 10) * 0.5;
      const amount = Math.max(fresh, served);
      steam.mesh.visible = amount > 0.01;
      steam.u.uOpacity.value = amount * (q.effects ? 0.2 : 0.11);
      if (p > 9.2) steam.u.uCenter.value.set(STATION.table, 0, 0);
      else steam.u.uCenter.value.set(STATION.oven, 0, OVEN_FLOOR_Z + (0.6 - OVEN_FLOOR_Z) * phase(p, ...CUES.exit));
    },
  };
}
