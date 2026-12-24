import * as THREE from 'three';
import { leafGeometry, sliceGeometry } from './pizzaGeometry';
import type { ToppingKind } from './layout';
import type { Textures } from './textures';

/** Geometry and materials are built once and shared by every pizza in the kitchen. */
export function toppingLibrary(tex: Textures) {
  const pepperoni = new THREE.MeshStandardMaterial({ map: tex.pepperoni, normalMap: tex.pepperoni_n, roughnessMap: tex.pepperoni_d, roughness: 1 });
  const basil = new THREE.MeshStandardMaterial({
    map: tex.basil, normalMap: tex.basil_n, roughness: 0.46, side: THREE.DoubleSide,
    // light coming through the leaf
    emissive: '#5f8a1e', emissiveMap: tex.basil, emissiveIntensity: 0.22,
  });
  const chili = new THREE.MeshStandardMaterial({ color: '#a11c0b', roughness: 0.24 });
  const zucchini = new THREE.MeshStandardMaterial({ map: tex.zucchini, roughness: 0.5 });
  const olive = new THREE.MeshStandardMaterial({ color: '#2a1d1c', roughness: 0.26 });
  /** Rendered fat that collects in the cups. */
  const pool = new THREE.MeshStandardMaterial({ color: '#b5420c', roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false });

  /** Several shapes per topping: repetition is what gives CG food away. */
  const geo: Record<ToppingKind, THREE.BufferGeometry[]> = {
    pepperoni: [0, 1, 2].map((c) => sliceGeometry(0.43, 0.07, [0.34, 0.5, 0.2][c], c)),
    basil: [leafGeometry(0.98, 0.66, 0.5, 0.46, 10, 16, 1), leafGeometry(0.8, 0.6, 0.9, 0.6, 10, 16, 5), leafGeometry(0.62, 0.48, 0.3, 0.5, 8, 12, 8)],
    chili: [new THREE.TorusGeometry(0.085, 0.024, 7, 18).rotateX(Math.PI / 2).scale(1, 0.8, 1.2)],
    zucchini: [sliceGeometry(0.34, 0.05, 0.14, -1, 30), sliceGeometry(0.31, 0.05, 0.3, -1, 30)],
    olive: [new THREE.TorusGeometry(0.105, 0.05, 9, 20).rotateX(Math.PI / 2)],
  };
  /** The same pepperoni with its flat, raw shape attached as a morph target. */
  const curling = [0, 1, 2].map((c) => sliceGeometry(0.43, 0.07, [0.34, 0.5, 0.2][c], c, 40, true));
  const puddle = new THREE.CircleGeometry(0.25, 22).rotateX(-Math.PI / 2);
  const mat: Record<ToppingKind, THREE.Material> = { pepperoni, basil, chili, zucchini, olive };
  return { geo, mat, curling, puddle, pool };
}
export type ToppingLibrary = ReturnType<typeof toppingLibrary>;

/** Which shape a given spot uses. Stable, so scene and textures always agree. */
export const shapeOf = (i: number, n: number) => (i * 7 + ((i / 3) | 0)) % n;
