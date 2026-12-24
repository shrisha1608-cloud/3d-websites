import * as THREE from 'three';
import type { PizzaId } from './layout';
import { tiled, type Textures } from './textures';

/** Relief stored in the maps, in world units. Mirrors HEIGHT_RANGE and the rim scale in bake_textures.py */
const FLOOR_RELIEF = 26 / 186;
const RIM_RELIEF = 40 / 190;
const RIM_ZERO = 0.4;

/**
 * A finished pizza needs exactly two plain materials. Melt, browning, oil and contact
 * shading are already in the maps, which looks better and costs less than layering shaders.
 */
export function bakedMaterials(tex: Textures, id: PizzaId, charred: boolean, turn: number): [THREE.Material, THREE.Material] {
  const floor = new THREE.MeshStandardMaterial({
    map: tex[id], normalMap: tex[`${id}_n`], roughnessMap: tex[`${id}_d`], roughness: 1,
    normalScale: new THREE.Vector2(1.3, 1.3), displacementMap: tex[`${id}_d`], displacementScale: FLOOR_RELIEF * 1.2,
  });
  // the same crust, turned, so no two pizzas show the same blisters
  const crust = new THREE.MeshStandardMaterial({
    map: tiled(charred ? tex.rim_hot : tex.rim, 1, 1, turn), normalMap: tiled(tex.rim_n, 1, 1, turn),
    roughnessMap: tiled(tex.rim_d, 1, 1, turn), roughness: 1,
    displacementMap: tiled(tex.rim_d, 1, 1, turn), displacementScale: RIM_RELIEF, displacementBias: -RIM_ZERO * RIM_RELIEF,
  });
  return [floor, crust];
}

export interface BakeUniforms {
  /** Crust colour and lift, 0..1 */
  uBake: { value: number };
  /** Ladle progress, 0..1 */
  uSauce: { value: number };
  /** Mozzarella melt, 0..1 */
  uMelt: { value: number };
  uOil: { value: number };
  /** 0 while the dough is a ball, 1 once it is stretched */
  uFlat: { value: number };
}

type Shader = THREE.WebGLProgramParametersWithUniforms;
const NORMAL_LOOKUP = 'texture2D( normalMap, vNormalMapUv ).xyz';

/**
 * The pizza being made. Same maps, same geometry as the finished one: heat moves each
 * point from raw to baked in its own time, so it is always the same pizza changing.
 */
export function livingMaterials(tex: Textures): { u: BakeUniforms; list: [THREE.Material, THREE.Material] } {
  const u: BakeUniforms = { uBake: { value: 0 }, uSauce: { value: 0 }, uMelt: { value: 0 }, uOil: { value: 0 }, uFlat: { value: 1 } };
  const shared = { ...u, uArrive: { value: tex.arrive }, uData: { value: tex.house_d }, uSauceMap: { value: tex.sauce }, uSauceN: { value: tex.sauce_n }, uDoughN: { value: tex.dough_n }, uDust: { value: tex.flour } };
  const decl = `
    uniform float uBake, uSauce, uMelt, uOil, uFlat;
    uniform sampler2D uArrive, uData, uSauceMap, uSauceN, uDoughN, uDust;
    float wet(float order) { return smoothstep(order - 0.015, order + 0.035, uSauce * 1.06); }
    float cooked(float order) { return smoothstep(order - 0.2, order + 0.2, uMelt * 1.45 - 0.2); }
    // fresh dough: warm ivory with flour lying unevenly on it
    vec3 rawDough(vec2 p) {
      float d = texture2D(uDust, p).g * 0.7 + texture2D(uDust, p * 1.7 + 0.31).g * 0.5;
      return mix(vec3(0.80, 0.655, 0.445), vec3(0.93, 0.87, 0.755), clamp(0.18 + d, 0.0, 1.0));
    }`;

  const floor = new THREE.MeshStandardMaterial({ map: tex.house, normalMap: tex.house_n, normalScale: new THREE.Vector2(1.3, 1.3), roughness: 1 });
  floor.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${decl}`).replace(
      '#include <displacementmap_vertex>',
      `vec3 ar = texture2D(uArrive, uv).rgb;
       vec3 dt = texture2D(uData, uv).rgb;
       float laid = wet(ar.r);
       // the wet front rides a little proud of what is already spread
       float front = laid * (1.0 - smoothstep(ar.r + 0.04, ar.r + 0.26, uSauce * 1.06)) * step(uSauce, 0.995);
       float rise = mix(laid * (0.12 + ar.g * 0.75) + front * 0.35, dt.r, cooked(dt.b));
       transformed += normalize(objectNormal) * rise * ${(FLOOR_RELIEF * 1.2).toFixed(4)} * uFlat;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${decl}`)
      .replace(
        '#include <map_fragment>',
        `vec3 ar = texture2D(uArrive, vMapUv).rgb;
         vec3 dt = texture2D(uData, vMapUv).rgb;
         float laid = wet(ar.r);
         float done = cooked(dt.b);
         vec3 fresh = mix(rawDough(vMapUv), texture2D(uSauceMap, vMapUv).rgb, laid);
         diffuseColor.rgb *= mix(fresh, texture2D(map, vMapUv).rgb, done);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = mix(mix(0.9, ar.b * (1.0 - 0.35 * uOil), laid), dt.g, done);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        THREE.ShaderChunk.normal_fragment_maps.replaceAll(
          NORMAL_LOOKUP,
          `mix(mix(mix(vec3(0.5, 0.5, 1.0), texture2D(uDoughN, vNormalMapUv * 4.0).xyz, 0.7), texture2D(uSauceN, vNormalMapUv).xyz, laid), texture2D(normalMap, vNormalMapUv).xyz, done)`,
        ),
      );
  };
  floor.customProgramCacheKey = () => 'forno-living-floor';

  const crust = new THREE.MeshStandardMaterial({ map: tex.rim, normalMap: tex.rim_n, roughnessMap: tex.rim_d, roughness: 1 });
  crust.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, shared, { uRim: { value: tex.rim_d } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${decl}\nuniform sampler2D uRim;`).replace(
      '#include <displacementmap_vertex>',
      `transformed += normalize(objectNormal) * (texture2D(uRim, uv).r - ${RIM_ZERO}) * ${RIM_RELIEF.toFixed(4)} * mix(0.3, 1.0, uBake) * uFlat;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${decl}`)
      .replace(
        '#include <map_fragment>',
        `vec3 bk = texture2D(map, vMapUv).rgb;
         float tone = dot(bk, vec3(0.4, 0.45, 0.15));
         // pale areas turn first, char arrives last
         float done = smoothstep(0.0, 1.0, uBake * 1.95 - (1.0 - tone) * 0.95);
         vec3 fresh = rawDough(vMapUv * vec2(9.0, 0.8));
         vec3 half_ = mix(fresh, vec3(0.80, 0.53, 0.25), 0.75);
         diffuseColor.rgb *= mix(mix(fresh, half_, smoothstep(0.0, 0.55, uBake)), bk, done);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        THREE.ShaderChunk.normal_fragment_maps.replaceAll(NORMAL_LOOKUP, `mix(vec3(0.5, 0.5, 1.0), ${NORMAL_LOOKUP}, mix(0.28, 1.0, uBake) * mix(0.35, 1.0, uFlat))`),
      );
  };
  crust.customProgramCacheKey = () => 'forno-living-crust';
  return { u, list: [floor, crust] };
}
