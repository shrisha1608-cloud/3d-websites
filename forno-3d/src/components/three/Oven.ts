import * as THREE from 'three';
import { phase } from '@/lib/scrollState';
import { mulberry32 } from '@/lib/random';
import { tiled } from './textures';
import { CUES } from './AssemblyPizza';
import { put, type Put, type SetMaterials } from './props';
import { lightLamp, STATION, type Actor, type Frame, type Kit } from './stage';

const FRONT = -4.6;
const MOUTH = 3.5;
const SPRING = 1.15; // height where the arch starts

/** How alive the fire is at a given beat. Shared with lighting, embers and heat haze. */
export const fireLevel = (p: number) => 0.22 + 0.78 * phase(p, 6.55, 7.05) * (1 - 0.55 * phase(p, 7.9, 8.6));

const flameVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // cylindrical billboard: always faces the camera, always stands upright
    vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 toCam = normalize(vec3(cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z));
    vec3 right = vec3(toCam.z, 0.0, -toCam.x);
    float sx = length(modelMatrix[0].xyz);
    float sy = length(modelMatrix[1].xyz);
    vec3 w = c.xyz + right * position.x * sx + vec3(0.0, position.y * sy, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`;

const flameFragment = /* glsl */ `
  uniform sampler2D uNoise; uniform float uTime; uniform float uSeed; uniform float uPower;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    float n1 = texture2D(uNoise, vec2(uv.x * 0.55 + uSeed, uv.y * 0.42 - uTime * 0.34)).r;
    float n2 = texture2D(uNoise, vec2(uv.x * 1.1 - uSeed, uv.y * 0.8 - uTime * 0.62)).b;
    float n = n1 * 0.65 + n2 * 0.35;
    float x = abs(uv.x - 0.5 + (n - 0.5) * 0.5 * uv.y) * 2.0;
    float body = 1.0 - smoothstep(0.0, mix(0.92, 0.12, pow(uv.y, 0.8)), x);
    float a = smoothstep(0.12, 0.72, body * (1.15 - uv.y) + (n - 0.55) * 0.9 * (0.3 + uv.y));
    a *= smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.7, uv.y);
    vec3 col = mix(vec3(0.85, 0.12, 0.01), vec3(1.0, 0.45, 0.06), smoothstep(0.1, 0.55, a));
    col = mix(col, vec3(1.0, 0.86, 0.45), smoothstep(0.55, 1.0, a));
    #ifdef TONE_MAPPING
      // drawn straight to screen: stay in range so the flame keeps its colour
      gl_FragColor = vec4(col * vec3(1.0, 0.62, 0.3) * a * min(uPower, 1.1), a);
    #else
      gl_FragColor = vec4(col * a * uPower * 2.6, a);
    #endif
    #include <colorspace_fragment>
  }`;

/** A brick oven you can actually look into: arch, vault, coals, logs and moving flame. */
export function createOven(kit: Kit, set: SetMaterials): Actor {
  const { tex } = kit;
  const group = new THREE.Group();
  group.position.x = STATION.oven;
  const rnd = mulberry32(17);

  const brick = (sx: number, sy: number, color = '#ffffff') =>
    new THREE.MeshStandardMaterial({ map: tiled(tex.brick, sx, sy), normalMap: tiled(tex.brick_n, sx, sy), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.9, color });

  /* facade with an arched mouth */
  const shape = new THREE.Shape();
  shape.moveTo(-6.4, 0).lineTo(-6.4, 7.6).quadraticCurveTo(-6.2, 9.4, -4.4, 9.5).lineTo(4.4, 9.5).quadraticCurveTo(6.2, 9.4, 6.4, 7.6).lineTo(6.4, 0).lineTo(-6.4, 0);
  const hole = new THREE.Path();
  hole.moveTo(-MOUTH, 0).lineTo(-MOUTH, SPRING).absarc(0, SPRING, MOUTH, Math.PI, 0, true).lineTo(MOUTH, 0).lineTo(-MOUTH, 0);
  shape.holes.push(hole);
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false, curveSegments: 40 }), brick(0.21, 0.21, '#f3e2d2'));
  face.position.z = FRONT - 1.1;
  face.castShadow = face.receiveShadow = true;
  group.add(face);
  [-6.4, 6.4].forEach((x) => {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(4, 9.5), brick(0.8, 1.9, '#d9c4b2'));
    side.position.set(x, 4.7, FRONT - 3);
    side.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(side);
  });

  /* voussoirs around the mouth */
  const wedge = new THREE.BoxGeometry(0.62, 0.98, 0.7);
  const arch: Put[] = [];
  const N = 17;
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * (i + 0.5)) / N;
    arch.push({ x: Math.cos(a) * (MOUTH + 0.46), y: SPRING + Math.sin(a) * (MOUTH + 0.46), z: FRONT + 0.06 + rnd() * 0.05, rz: a - Math.PI / 2, s: 0.97 + rnd() * 0.05 });
  }
  for (const side of [-1, 1]) for (const y of [0.32]) arch.push({ x: side * (MOUTH + 0.46), y, z: FRONT + 0.08, rz: Math.PI / 2, s: 0.98 });
  put(group, wedge, new THREE.MeshStandardMaterial({ map: tiled(tex.brick, 0.2, 0.09), normalMap: tiled(tex.dough_n, 1, 1), roughness: 0.88, color: '#f0c3a0' }), arch);

  /* soot licking up from the mouth */
  const soot = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 7),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uNoise: { value: tex.smoke } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; varying vec2 vUv;
        void main(){ vec2 p = vUv - vec2(0.5, 0.22); float n = texture2D(uNoise, vUv * 0.8).r;
        float d = length(p * vec2(1.25, 0.95)); float a = smoothstep(0.62, 0.2, d + (n - 0.5) * 0.35) * 0.62;
        // brick only: the opening itself stays clear
        vec2 w = vec2((vUv.x - 0.5) * 9.0, 1.6 + vUv.y * 7.0 - ${SPRING.toFixed(2)});
        a *= smoothstep(${MOUTH.toFixed(2)}, ${(MOUTH + 0.12).toFixed(2)}, length(w)) * step(0.0, w.y);
        gl_FragColor = vec4(0.035, 0.02, 0.012, a); }`,
    }),
  );
  soot.position.set(0, 5.1, FRONT + 0.02);
  group.add(soot);

  /* mantel */
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 1.5), set.darkBoard);
  mantel.position.set(0, 7.2, FRONT + 0.3);
  mantel.castShadow = mantel.receiveShadow = true;
  group.add(mantel);

  /* vault, back wall, hearth */
  const vaultMat = brick(5, 3, '#c9a58c');
  vaultMat.side = THREE.BackSide;
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 10, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), vaultMat);
  vault.scale.y = 1.06;
  vault.position.set(0, 0, FRONT - 6);
  const back = new THREE.Mesh(new THREE.CircleGeometry(5, 40, 0, Math.PI), brick(2.2, 2.2, '#a98a76'));
  back.position.set(0, 0, FRONT - 10.4);
  const hearth = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 11.4).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: tiled(tex.brick, 1.4, 1.7), normalMap: tiled(tex.brick_n, 1.4, 1.7), roughness: 0.78, color: '#c8b09c' }),
  );
  hearth.position.set(0, 0.02, FRONT - 5.7);
  hearth.receiveShadow = true;
  group.add(vault, back, hearth);

  /* logs and coals */
  const time = { value: 0 };
  const power = { value: 1 };
  const coal = new THREE.MeshStandardMaterial({ color: '#1a100b', roughness: 0.95 });
  coal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNoise: { value: tex.smoke }, uTime: time, uPower: power });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uTime; uniform float uPower; varying vec3 vP;')
      .replace(
        '#include <emissivemap_fragment>',
        `float cn = texture2D(uNoise, vP.xz * 0.35 + vP.y * 0.2).r;
         float cg = texture2D(uNoise, vP.xz * 0.16 + vec2(uTime * 0.05, -uTime * 0.03)).g;
         totalEmissiveRadiance += vec3(${kit.q.effects ? '3.2, 0.62, 0.06' : '1.0, 0.27, 0.03'}) * smoothstep(0.42, 0.75, cn) * (0.35 + cg) * uPower;`,
      );
  };
  const bed = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), coal);
  bed.scale.set(2.1, 0.42, 1.8);
  bed.position.set(-2.6, 0, FRONT - 7.6);
  group.add(bed);
  const log = new THREE.CylinderGeometry(0.3, 0.34, 3.2, 14, 4).rotateZ(Math.PI / 2);
  put(group, log, coal, [
    { x: -2.7, y: 0.6, z: FRONT - 7.1, ry: 0.35 },
    { x: -2.5, y: 0.62, z: FRONT - 8.1, ry: -0.3 },
    { x: -2.6, y: 1.08, z: FRONT - 7.6, ry: 1.2, rz: 0.12 },
  ], false);

  /* flame */
  const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const flames = [
    [-2.6, 0.35, FRONT - 7.6, 3.6, 3.6, 0.1],
    [-3.3, 0.3, FRONT - 7.2, 2.2, 2.6, 0.43],
    [-1.9, 0.3, FRONT - 7.9, 2.2, 2.8, 0.71],
  ].map(([x, y, z, w, h, seed]) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uNoise: { value: tex.smoke }, uTime: time, uSeed: { value: seed }, uPower: power },
      vertexShader: flameVertex, fragmentShader: flameFragment,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(flameGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, 1);
    m.frustumCulled = false;
    group.add(m);
    return { m, h, seed };
  });

  /* light: one inside, one spilling across the counter */
  const [inner, spill] = kit.lamps;

  return {
    group,
    update(f: Frame) {
      // far away it is off-camera entirely
      group.visible = f.beat > 5.95 && f.beat < 8.85;
      if (!group.visible) return;
      time.value = f.t;
      const live = fireLevel(f.beat);
      const flick = f.reduced ? 1 : 0.88 + 0.12 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1) + 0.05 * Math.sin(f.t * 23);
      power.value = 0.45 + live * 0.85;
      lightLamp(inner, '#ffbe86', live * flick * (62 + 26 * phase(f.beat, ...CUES.enter)), 26, 1.7, STATION.oven - 1.5, 2.9, FRONT - 5.6);
      lightLamp(spill, '#ffc08a', live * flick * 34, 24, 1.6, STATION.oven - 2.6, 4.4, FRONT + 4.2);
      flames.forEach(({ m, h, seed }) => (m.scale.y = h * (0.7 + live * 0.45) * (f.reduced ? 1 : 1 + 0.06 * Math.sin(f.t * 4 + seed * 20))));
    },
  };
}
