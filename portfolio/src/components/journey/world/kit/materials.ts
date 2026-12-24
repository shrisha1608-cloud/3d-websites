import * as THREE from 'three';
import { worldTime } from '../clock';
import { SUN } from '../Sky';
import { detailTexture, leafTexture } from './textures';

type Shader = THREE.WebGLProgramParametersWithUniforms;

function extend<T extends THREE.Material>(mat: T, key: string, edit: (s: Shader) => void): T {
  mat.onBeforeCompile = (s) => edit(s);
  mat.customProgramCacheKey = () => key;
  return mat;
}
const swap = (s: string, chunk: string, code: string) => s.replace(`#include <${chunk}>`, code);
const glColour = (c: string) => {
  const k = new THREE.Color(c);
  return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`;
};

/* ------------------------------------------------------------------ */
/* Wind: one field, shared by grass, leaves, flowers, vines and shadows */
/* ------------------------------------------------------------------ */
export const WIND = /* glsl */ `
  uniform float uTime;
  vec2 windAt(vec2 p) {
    float gust = sin(p.x * 0.34 + p.y * 0.21 - uTime * 1.15) * 0.5 + sin(p.x * 0.12 - p.y * 0.27 - uTime * 0.62) * 0.5;
    float flutter = sin(p.x * 2.1 + p.y * 1.4 - uTime * 3.4) * 0.16;
    return vec2(-0.86, 0.32) * (0.34 + gust * 0.5 + flutter);
  }
`;
/** Moves a vertex after its instance transform. `weight` is a GLSL expression. */
const windProject = (weight: string) => /* glsl */ `
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  {
    float w = ${weight};
    vec2 blow = windAt(mvPosition.xz) * w;
    mvPosition.xz += blow;
    mvPosition.y -= dot(blow, blow) * 0.35;
  }
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
`;

/* ------------------------------------------------------------------ */
/* Surface: triplanar detail for rock, stone, bark and plaster          */
/* ------------------------------------------------------------------ */
const TRIPLANAR = /* glsl */ `
  uniform sampler2D uDetail;
  uniform mat3 normalMatrix;
  varying vec3 vSurfP;
  varying vec3 vSurfN;
  vec4 triDetail(vec3 p, vec3 n, out vec3 bump) {
    vec3 w = pow(abs(n), vec3(4.0));
    w /= dot(w, vec3(1.0));
    vec4 x = texture2D(uDetail, p.zy);
    vec4 y = texture2D(uDetail, p.xz);
    vec4 z = texture2D(uDetail, p.xy);
    vec2 a = x.rg * 2.0 - 1.0, b = y.rg * 2.0 - 1.0, c = z.rg * 2.0 - 1.0;
    bump = vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z;
    return x * w.x + y * w.y + z * w.z;
  }
`;
const SURF_VERT = /* glsl */ `
  #include <begin_vertex>
  vSurfP = position;
  vSurfN = normal;
  #ifdef USE_INSTANCING
    vSurfP = (instanceMatrix * vec4(position, 1.0)).xyz;
    vSurfN = normalize(mat3(instanceMatrix) * normal);
  #endif
`;

interface SurfaceOptions {
  dark: string;
  base: string;
  light: string;
  /** Texture repeats per world unit along x, y, z */
  scale?: [number, number, number];
  bump?: number;
  /** Moss on upward faces, 0 to 1 */
  moss?: number;
  roughness?: number;
}
export function surfaceMaterial(o: SurfaceOptions) {
  const s = o.scale ?? [0.5, 0.5, 0.5];
  const mat = new THREE.MeshStandardMaterial({ roughness: o.roughness ?? 0.95 });
  return extend(mat, `surface:${JSON.stringify(o)}`, (sh) => {
    sh.uniforms.uDetail = { value: detailTexture() };
    sh.vertexShader = swap(sh.vertexShader, 'common', '#include <common>\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;');
    sh.vertexShader = swap(sh.vertexShader, 'begin_vertex', SURF_VERT);
    sh.fragmentShader = swap(sh.fragmentShader, 'common', `#include <common>\n${TRIPLANAR}`);
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'map_fragment',
      `vec3 surfBump;
       vec4 sd = triDetail(vSurfP * vec3(${s.join(',')}), normalize(vSurfN), surfBump);
       vec3 surf = mix(${glColour(o.dark)}, ${glColour(o.base)}, smoothstep(0.18, 0.62, sd.b));
       surf = mix(surf, ${glColour(o.light)}, smoothstep(0.45, 0.8, sd.a) * 0.6);
       float mossy = smoothstep(0.35, 0.85, normalize(vSurfN).y + (sd.a - 0.5) * 0.9) * ${(o.moss ?? 0).toFixed(2)};
       surf = mix(surf, vec3(0.085, 0.125, 0.035), mossy);
       diffuseColor.rgb *= surf;`
    );
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'normal_fragment_maps',
      `normal = normalize(normalMatrix * normalize(vSurfN + surfBump * ${(o.bump ?? 0.8).toFixed(2)}));`
    );
  });
}

/* ------------------------------------------------------------------ */
/* Terrain: grass, dirt paths and layered cliff in one material         */
/* ------------------------------------------------------------------ */
/** Needs an `aGround` attribute: x = turf, y = dirt, z = occlusion, w = wetness */
export interface LandTint {
  /** Linear colours: shaded and sunlit grass, dry patches, damp and dry earth, warm and cool rock */
  grassA: string;
  grassB: string;
  dry: string;
  earthA: string;
  earthB: string;
  rock: string;
}
const ORIGIN_TINT: LandTint = {
  grassA: '0.046, 0.082, 0.022',
  grassB: '0.112, 0.150, 0.042',
  dry: '0.190, 0.172, 0.070',
  earthA: '0.150, 0.098, 0.058',
  earthB: '0.262, 0.182, 0.112',
  rock: '1.0, 1.0, 1.0',
};
export function terrainMaterial(change: Partial<LandTint> = {}) {
  const c = { ...ORIGIN_TINT, ...change };
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  return extend(mat, `terrain:${Object.values(c).join('|')}`, (sh) => {
    sh.uniforms.uDetail = { value: detailTexture() };
    sh.vertexShader = swap(
      sh.vertexShader,
      'common',
      '#include <common>\nattribute vec4 aGround;\nvarying vec4 vGround;\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;'
    );
    sh.vertexShader = swap(sh.vertexShader, 'begin_vertex', `${SURF_VERT}\nvGround = aGround;`);
    sh.fragmentShader = swap(sh.fragmentShader, 'common', `#include <common>\nvarying vec4 vGround;\n${TRIPLANAR}`);
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'map_fragment',
      `vec3 n0 = normalize(vSurfN);
       vec3 bumpA, bumpB, bumpC;
       // cliff: stretched sideways, so it reads as layers
       vec4 big = triDetail(vSurfP * vec3(0.085, 0.23, 0.085), n0, bumpA);
       vec4 fine = triDetail(vSurfP * vec3(0.34, 0.62, 0.34), n0, bumpB);
       vec4 soil = triDetail(vSurfP * 0.55, n0, bumpC);
       float mottle = texture2D(uDetail, vSurfP.xz * 0.045).a;

       float layer = vSurfP.y * 0.62 + (big.a - 0.5) * 2.2;
       float band = fract(layer);
       float pick = fract(sin(floor(layer) * 12.9898) * 43758.5453);
       vec3 rockA = mix(vec3(0.205, 0.180, 0.150), vec3(0.300, 0.240, 0.175), pick);
       vec3 rockB = mix(vec3(0.110, 0.118, 0.118), vec3(0.160, 0.142, 0.122), pick);
       vec3 rock = mix(rockB, rockA, smoothstep(0.2, 0.75, big.b * 0.6 + fine.b * 0.5));
       rock *= 0.72 + 0.4 * smoothstep(0.0, 0.16, band) * smoothstep(1.0, 0.8, band);
       rock *= 0.62 + fine.b * 0.62;
       rock = mix(rock, vec3(0.30, 0.27, 0.21), smoothstep(0.62, 0.86, fine.a) * 0.3);
       rock *= vec3(${c.rock});
       float ledge = smoothstep(0.25, 0.75, n0.y + (fine.a - 0.5) * 0.8) * smoothstep(-9.0, -1.0, vSurfP.y);
       rock = mix(rock, vec3(0.070, 0.098, 0.030), ledge * 0.8);

       vec3 grass = mix(vec3(${c.grassA}), vec3(${c.grassB}), smoothstep(0.3, 0.7, mottle));
       grass = mix(grass, vec3(${c.dry}), smoothstep(0.52, 0.78, soil.a) * 0.42);
       grass *= 0.72 + soil.b * 0.5;

       vec3 dirt = mix(vec3(${c.earthA}), vec3(${c.earthB}), smoothstep(0.25, 0.75, soil.a));
       dirt *= 0.66 + fine.b * 0.6;
       dirt = mix(dirt, vec3(0.30, 0.27, 0.22), smoothstep(0.80, 0.92, fine.b) * 0.55);

       float dirtMix = smoothstep(0.36, 0.62, vGround.y + (soil.a - 0.5) * 0.55);
       float turf = smoothstep(0.35, 0.62, vGround.x + (fine.a - 0.5) * 0.7);
       vec3 ground = mix(grass, dirt, dirtMix);
       vec3 land = mix(rock, ground, turf);
       land *= mix(1.0, 0.48, vGround.w);
       diffuseColor.rgb *= land * vGround.z;`
    );
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'roughnessmap_fragment',
      'float roughnessFactor = mix(0.96, 0.42, vGround.w);'
    );
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'normal_fragment_maps',
      `vec3 rockN = bumpA * 1.15 + bumpB * 0.95;
       normal = normalize(normalMatrix * normalize(n0 + mix(rockN, bumpC * 0.45, turf)));`
    );
  });
}

/* ------------------------------------------------------------------ */
/* Wood: grain follows the longest side of each instanced plank         */
/* ------------------------------------------------------------------ */
export function woodMaterial(worn = 0.5) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  return extend(mat, `wood:${worn}`, (sh) => {
    sh.uniforms.uDetail = { value: detailTexture() };
    sh.vertexShader = swap(sh.vertexShader, 'common', '#include <common>\nvarying vec3 vWood;\nvarying float vSeed;');
    sh.vertexShader = swap(
      sh.vertexShader,
      'begin_vertex',
      `#include <begin_vertex>
       vec3 ws = vec3(1.0);
       vSeed = 0.37;
       #ifdef USE_INSTANCING
         ws = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
         vSeed = fract(dot(instanceMatrix[3].xyz, vec3(3.17, 7.31, 5.73)));
       #endif
       vWood = position * ws;
       if (ws.y > ws.x && ws.y > ws.z) vWood = vWood.yxz;
       else if (ws.z > ws.x) vWood = vWood.zyx;`
    );
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'common',
      `#include <common>
       uniform sampler2D uDetail;
       varying vec3 vWood;
       varying float vSeed;
       vec3 heightBump(vec3 n, float h, float k) {
         vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
         vec3 r1 = cross(dy, n), r2 = cross(n, dx);
         float det = dot(dx, r1);
         vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
         return normalize(abs(det) * n - k * g);
       }`
    );
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'map_fragment',
      `float across = vWood.y + vWood.z * 0.8;
       vec4 g1 = texture2D(uDetail, vec2(vWood.x * 0.11 + vSeed * 7.0, across * 1.25 + vSeed * 3.0));
       vec4 g2 = texture2D(uDetail, vec2(vWood.x * 0.35 + vSeed * 5.0, across * 4.5));
       float grain = g1.b * 0.6 + g2.b * 0.4;
       float woodH = grain;
       vec3 wood = diffuseColor.rgb * (0.56 + grain * 0.70);
       wood = mix(wood, vec3(dot(wood, vec3(0.34))) * vec3(1.12, 1.04, 0.92), smoothstep(0.45, 0.8, g1.a) * ${worn.toFixed(2)});
       wood *= 0.86 + vSeed * 0.28;
       diffuseColor.rgb = wood;`
    );
    sh.fragmentShader = swap(sh.fragmentShader, 'normal_fragment_maps', 'normal = heightBump(normal, woodH, 0.035);');
  });
}

/* ------------------------------------------------------------------ */
/* Leaves: alpha-cut clusters with soft normals and light through them   */
/* ------------------------------------------------------------------ */
export function leafMaterials(sway: string) {
  const map = leafTexture();
  const uniforms = { uTime: worldTime, uSunDir: { value: SUN } };
  const colour = extend(
    new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.78, vertexColors: true }),
    `leaf:${sway}`,
    (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = swap(sh.vertexShader, 'common', `#include <common>\n${WIND}`);
      sh.vertexShader = swap(sh.vertexShader, 'project_vertex', windProject(sway));
      sh.fragmentShader = swap(sh.fragmentShader, 'common', '#include <common>\nuniform vec3 uSunDir;');
      // Normals point out from the crown, so both sides of a leaf card shade alike.
      sh.fragmentShader = swap(
        sh.fragmentShader,
        'normal_fragment_begin',
        'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;'
      );
      sh.fragmentShader = swap(
        sh.fragmentShader,
        'emissivemap_fragment',
        `vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
         float through = pow(max(dot(-normalize(vViewPosition), sunV), 0.0), 2.0) * 0.9 + max(dot(-normal, sunV), 0.0) * 0.22;
         totalEmissiveRadiance += diffuseColor.rgb * vec3(1.5, 1.05, 0.42) * through;`
      );
    }
  );
  const depth = extend(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide }),
    `leaf-depth:${sway}`,
    (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = swap(sh.vertexShader, 'common', `#include <common>\n${WIND}`);
      sh.vertexShader = swap(sh.vertexShader, 'project_vertex', windProject(sway));
    }
  );
  return { colour, depth };
}

/** Grass and flowers. The blade's own height drives both colour and sway. */
export function bladeMaterial(kind: 'grass' | 'flower') {
  const mat = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: 0.85,
    vertexColors: true,
  });
  return extend(mat, `blade:${kind}`, (sh) => {
    sh.uniforms.uTime = worldTime;
    sh.uniforms.uSunDir = { value: SUN };
    sh.vertexShader = swap(sh.vertexShader, 'common', `#include <common>\n${WIND}\nvarying float vTip;`);
    sh.vertexShader = swap(sh.vertexShader, 'begin_vertex', '#include <begin_vertex>\nvTip = position.y;');
    sh.vertexShader = swap(
      sh.vertexShader,
      'project_vertex',
      windProject(kind === 'grass' ? 'position.y * position.y * 0.42 * length(instanceMatrix[1].xyz)' : 'position.y * 0.11')
    );
    sh.fragmentShader = swap(sh.fragmentShader, 'common', '#include <common>\nvarying float vTip;\nuniform vec3 uSunDir;');
    // Blades are lit like the ground they stand on, which hides the individual cards.
    sh.fragmentShader = swap(
      sh.fragmentShader,
      'normal_fragment_begin',
      'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;'
    );
    if (kind === 'grass') {
      sh.fragmentShader = swap(
        sh.fragmentShader,
        'emissivemap_fragment',
        `diffuseColor.rgb *= mix(0.42, 1.18, smoothstep(0.0, 0.9, vTip));
         vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
         float through = pow(max(dot(-normalize(vViewPosition), sunV), 0.0), 2.0);
         totalEmissiveRadiance += diffuseColor.rgb * vec3(1.4, 1.0, 0.35) * through * vTip;`
      );
    }
  });
}
