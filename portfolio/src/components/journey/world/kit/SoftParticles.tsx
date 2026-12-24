import { useMemo } from 'react';
import * as THREE from 'three';
import { worldTime } from '../clock';
import { seeded } from './random';
import { puffTexture } from './textures';

interface SoftParticlesProps {
  count: number;
  /** Where particles start, and how far from it they scatter */
  origin: [number, number, number];
  scatter: [number, number, number];
  /** Distance travelled over one life */
  drift: [number, number, number];
  life: number;
  size: [number, number];
  colour: string;
  opacity: number;
  seed?: number;
}

/** Soft, camera-facing puffs for smoke and mist. All motion happens on the GPU. */
export function SoftParticles({ count, origin, scatter, drift, life, size, colour, opacity, seed = 1 }: SoftParticlesProps) {
  const [geo, mat] = useMemo(() => {
    const r = seeded(seed);
    const g = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    g.setAttribute('uv', plane.attributes.uv);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) a.set([r.range(-1, 1), r.range(-1, 1), r.range(-1, 1), i / count + r.next() / count], i * 4);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: worldTime,
        uMap: { value: puffTexture() },
        uOrigin: { value: new THREE.Vector3(...origin) },
        uScatter: { value: new THREE.Vector3(...scatter) },
        uDrift: { value: new THREE.Vector3(...drift) },
        uLife: { value: life },
        uSize: { value: new THREE.Vector2(...size) },
        uColour: { value: new THREE.Color(colour) },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        attribute vec4 aSeed;
        uniform float uTime, uLife;
        uniform vec3 uOrigin, uScatter, uDrift;
        uniform vec2 uSize;
        varying vec2 vUv;
        varying float vA;
        void main() {
          float t = fract(uTime / uLife + aSeed.w);
          vec3 p = uOrigin + aSeed.xyz * uScatter * (0.5 + t * 0.9) + uDrift * t * (0.8 + aSeed.y * 0.25);
          p.x += sin(uTime * 0.6 + aSeed.w * 20.0) * 0.16 * t;
          float s = mix(uSize.x, uSize.y, t) * (0.8 + aSeed.x * 0.22);
          float a = aSeed.w * 6.28 + uTime * 0.12 * aSeed.z;
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          mv.xy += q;
          vUv = uv;
          vA = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.45, 1.0, t));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uColour;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vA;
        void main() {
          gl_FragColor = vec4(uColour, texture2D(uMap, vUv).a * vA * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [g, m];
    // Particle systems are fixed once placed; only the count follows the quality mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={5} raycast={() => null} />;
}
