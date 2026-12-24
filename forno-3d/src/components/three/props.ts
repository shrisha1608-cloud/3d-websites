import * as THREE from 'three';
import { mulberry32 } from '@/lib/random';
import { tiled, type Textures } from './textures';

const V = (x: number, y: number) => new THREE.Vector2(x, y);

export function lathe(points: Array<[number, number]>, seg = 32) {
  return new THREE.LatheGeometry(points.map(([x, y]) => V(x, y)), seg);
}

/** Shared materials for the set. One of each, reused everywhere. */
export function setMaterials(tex: Textures) {
  return {
    ceramic: new THREE.MeshStandardMaterial({ color: '#efe3cd', roughness: 0.42 }),
    terracotta: new THREE.MeshStandardMaterial({ color: '#b05a36', roughness: 0.82, normalMap: tiled(tex.dough_n, 2, 2) }),
    olive: new THREE.MeshStandardMaterial({ color: '#5f7247', roughness: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: '#c97a4a', roughness: 0.28, metalness: 0.95 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2a2320', roughness: 0.55, metalness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 0.3, metalness: 0.95 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#a9ba8e', roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, envMapIntensity: 1.6,
    }),
    oil: new THREE.MeshPhysicalMaterial({ color: '#b87a08', roughness: 0.12, emissive: '#8a5200', emissiveIntensity: 0.35, envMapIntensity: 0.7 }),
    cork: new THREE.MeshStandardMaterial({ color: '#b98a5c', roughness: 0.95 }),
    board: new THREE.MeshStandardMaterial({ map: tiled(tex.wood, 0.4, 0.2), normalMap: tiled(tex.wood_n, 0.4, 0.2), roughness: 0.6, color: '#e2c3a0' }),
    darkBoard: new THREE.MeshStandardMaterial({ map: tiled(tex.wood, 0.4, 0.2), normalMap: tiled(tex.wood_n, 0.4, 0.2), roughness: 0.55, color: '#8a6a55' }),
    linen: new THREE.MeshStandardMaterial({ color: '#e6d6ba', roughness: 0.95, normalMap: tiled(tex.dough_n, 4, 4) }),
    leaf: new THREE.MeshStandardMaterial({ map: tex.basil, roughness: 0.55, side: THREE.DoubleSide }),
    tomato: new THREE.MeshPhysicalMaterial({ color: '#c22a14', roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
  };
}
export type SetMaterials = ReturnType<typeof setMaterials>;

export function setGeometry() {
  return {
    bottle: lathe([[0, 0], [0.42, 0], [0.46, 0.06], [0.46, 1.5], [0.4, 1.78], [0.17, 2.1], [0.15, 2.7], [0.19, 2.74], [0.19, 2.84], [0.13, 2.86]]),
    liquid: lathe([[0, 0.05], [0.4, 0.05], [0.42, 0.12], [0.42, 1.44], [0.36, 1.5], [0, 1.5]]),
    cork: lathe([[0, 2.72], [0.12, 2.72], [0.13, 3.0], [0, 3.02]], 16),
    jar: lathe([[0, 0], [0.62, 0], [0.7, 0.1], [0.7, 1.15], [0.56, 1.3], [0.56, 1.42], [0.62, 1.45], [0.62, 1.62], [0, 1.66]]),
    bowl: lathe([[0, 0], [0.45, 0], [0.5, 0.08], [0.95, 0.5], [1.12, 0.86], [1.06, 0.88], [0.88, 0.54], [0.42, 0.16], [0, 0.13]], 40),
    plate: lathe([[0, 0], [0.9, 0], [1.6, 0.16], [1.62, 0.2], [0.95, 0.08], [0, 0.06]], 48),
    pot: lathe([[0, 0], [0.55, 0], [0.75, 1.0], [0.86, 1.0], [0.88, 1.22], [0.76, 1.24], [0.7, 1.05], [0, 1.02]], 32),
    pan: lathe([[0, 0], [0.95, 0], [1.1, 0.34], [1.14, 0.35], [1.0, 0.04], [0, 0.05]], 40),
    glass: lathe([[0, 0], [0.42, 0], [0.5, 1.15], [0.46, 1.15], [0.39, 0.1], [0, 0.08]], 32),
    tomato: tomatoGeometry(28, 20),
  };
}
export type SetGeometry = ReturnType<typeof setGeometry>;

/** Lobed tomato body, unit radius. */
export function tomatoGeometry(w = 48, h = 32, phiStart = 0, phiLength = Math.PI) {
  const g = new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, phiStart, phiLength);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const ring = Math.hypot(x, z);
    const lobe = 1 + 0.045 * Math.cos(a * 5 + 0.6) * ring * Math.abs(y + 0.25);
    const dent = 0.24 * Math.exp(-((ring / 0.34) ** 2)) * (y > 0 ? 1 : 0.35);
    p.setXYZ(i, x * lobe * 1.06, y * 0.86 - Math.sign(y) * dent, z * lobe * 1.06);
  }
  g.computeVertexNormals();
  return g;
}

export interface Put {
  x: number;
  y: number;
  z: number;
  s?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

/** Drop many copies of one object into the scene as a single draw call. */
export function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, list: Put[], cast = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const o = new THREE.Object3D();
  list.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    o.scale.setScalar(p.s ?? 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Leaves of a small potted plant. */
export function bush(x: number, y: number, z: number, n: number, seed: number, s = 1): Put[] {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const h = r();
    const d = (0.25 + r() * 0.75) * s;
    return { x: x + Math.cos(a) * d * 0.8, y: y + h * 1.1 * s, z: z + Math.sin(a) * d * 0.8, ry: -a + Math.PI / 2, rx: -0.5 + r() * 0.9, rz: (r() - 0.5) * 0.6, s: (0.6 + r() * 0.5) * s };
  });
}

/** Round serving board with a softened edge. */
export function roundBoard(r: number, h = 0.22) {
  const g = lathe([[0, 0], [r - 0.06, 0], [r, 0.06], [r, h - 0.05], [r - 0.05, h], [0, h]], 64);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6 + p.getY(i) * 0.1, p.getZ(i) / 6 + p.getY(i) * 0.1);
  return g;
}
