import { useMemo } from 'react';
import * as THREE from 'three';
import { worldTime } from './clock';

/** Direction towards the low sun. Sky, light and clouds all read this. */
export const SUN = new THREE.Vector3(0.74, 0.34, 0.5).normalize();
export const HAZE = '#34606A';

export const SKY_FN = /* glsl */ `
  uniform vec3 uSun;
  vec3 skyColour(vec3 d) {
    float h = d.y;
    float toSun = clamp(dot(normalize(d.xz + 1e-4), normalize(uSun.xz)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 zenith = vec3(0.007, 0.026, 0.046);
    vec3 mid = vec3(0.018, 0.070, 0.098);
    vec3 low = mix(vec3(0.050, 0.130, 0.158), vec3(0.50, 0.225, 0.115), pow(toSun, 5.0));
    vec3 c = mix(low, mid, smoothstep(0.0, 0.24, h));
    c = mix(c, zenith, smoothstep(0.22, 0.85, h));
    // the only lavender in the world: a thin band of far haze away from the sun
    float b = (h - 0.10) * 11.0;
    float band = exp(-b * b) * (1.0 - toSun);
    c = mix(c, vec3(0.110, 0.125, 0.185), band * 0.45);
    c += vec3(1.0, 0.62, 0.36) * pow(max(dot(d, uSun), 0.0), 24.0) * 0.35;
    return c;
  }
`;

const NOISE_FN = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; }
    return s;
  }
`;

/**
 * The sky dome. The copy used for image-based light adds the glow of the clouds
 * below, so undersides pick up some warm bounce instead of going black.
 */
export function skyMaterial(forLight: boolean) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSun: { value: SUN } },
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
    fragmentShader: `${SKY_FN}
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        ${forLight ? '' : '// Below the horizon the dome matches the far sea, so no seam shows where the sea ends.\n        d = normalize(vec3(d.x, max(d.y, 0.0), d.z));'}
        vec3 c = skyColour(d);
        ${
          forLight
            ? `c *= 2.1;
               c = mix(c, vec3(0.270, 0.275, 0.255), smoothstep(0.02, -0.5, d.y));`
            : ''
        }
        gl_FragColor = vec4(c, 1.0);
        ${forLight ? '' : '#include <tonemapping_fragment>\n#include <colorspace_fragment>'}
      }`,
  });
}

export function Sky() {
  const [dome, sea] = useMemo(() => {
    const uniforms = { uSun: { value: SUN }, uTime: worldTime };
    const domeMat = skyMaterial(false);
    const seaMat = new THREE.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      fog: false,
      uniforms,
      vertexShader: `varying vec3 vWorld;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${SKY_FN}${NOISE_FN}
        uniform float uTime;
        varying vec3 vWorld;
        void main() {
          vec2 p = vWorld.xz * 0.011 + vec2(uTime * 0.0035, uTime * 0.0012);
          float warp = fbm(p * 1.7 + 3.0);
          float n = fbm(p + warp * 0.9);
          float lit = fbm(p + warp * 0.9 + uSun.xz * 0.16);
          float relief = clamp((n - lit) * 3.6 + 0.5, 0.0, 1.0);
          vec3 shade = vec3(0.012, 0.050, 0.070);
          vec3 light = vec3(0.150, 0.215, 0.225);
          vec3 c = mix(shade, light, smoothstep(0.25, 0.75, n) * 0.55 + relief * 0.3);
          c += vec3(0.55, 0.26, 0.13) * relief * relief * 0.40;
          vec3 toCam = vWorld - cameraPosition;
          float far = 1.0 - exp(-length(toCam) * 0.0042);
          vec3 horizon = skyColour(normalize(vec3(toCam.x, 0.0, toCam.z)));
          c = mix(c, horizon, clamp(far * far * far * 1.3, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return [domeMat, seaMat];
  }, []);

  return (
    <>
      <mesh material={dome} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[400, 32, 20]} />
      </mesh>
      <mesh material={sea} renderOrder={-9} position={[0, -34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1400, 48]} />
      </mesh>
    </>
  );
}
