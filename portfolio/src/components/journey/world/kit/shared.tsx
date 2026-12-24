import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rockGeometry } from '../origin/Ground';
import { flowerGeometry, tuftGeometry } from '../origin/Planting';
import type { QualitySettings } from '../quality';
import { bladeMaterial, leafMaterials, surfaceMaterial, woodMaterial } from './materials';
import { seeded } from './random';
import { growTree, leafCards } from './tree';

/** Everything the finished islands have in common. Made once, used everywhere. */
function create(q: QualitySettings) {
  const r = seeded(8);
  const bushPts = Array.from({ length: 16 }, () => {
    const a = r.range(0, 6.283);
    const y = r.range(0.05, 0.95);
    const d = Math.sqrt(1 - (y - 0.15) ** 2) * r.range(0.45, 0.95);
    return { at: new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d), size: r.range(0.6, 0.85) };
  });
  const lit = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  return {
    q,
    shape: {
      box: new THREE.BoxGeometry(),
      block: new RoundedBoxGeometry(1, 1, 1, 1, 0.1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
      pole: new THREE.CylinderGeometry(1, 1, 1, 7),
      taper: new THREE.CylinderGeometry(0.72, 1, 1, 20),
      cone: new THREE.ConeGeometry(1, 1, 20),
      ball: new THREE.SphereGeometry(1, 20, 14),
      bead: new THREE.SphereGeometry(1, 10, 7),
      rock: rockGeometry(1, q.detail > 0.6 ? 3 : 2),
      slab: rockGeometry(4, 1),
      ring: new THREE.TorusGeometry(1, 0.06, 8, 44),
      half: new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    },
    trees: [
      growTree(3, q.density),
      growTree(12, q.density),
      growTree(29, q.density),
      // slim and upright, for avenues and courtyards
      growTree(41, q.density, { height: 3, girth: 0.12, limbs: 6, spread: 0.12, leaf: 0.8, cards: 9 }),
    ],
    bush: leafCards(bushPts, Math.max(3, Math.round(6 * (0.4 + q.density * 0.6))), new THREE.Vector3(0, 0.1, 0), r),
    tufts: [tuftGeometry(1), tuftGeometry(2)],
    flower: flowerGeometry(),
    mat: {
      wood: woodMaterial(0.35),
      paint: woodMaterial(0.04),
      tile: surfaceMaterial({ dark: '#8f8f8f', base: '#d6d6d6', light: '#ffffff', scale: [1.1, 0.7, 1.1], bump: 0.55, roughness: 0.78 }),
      masonry: surfaceMaterial({ dark: '#8a7e6e', base: '#a89a86', light: '#bfb097', scale: [0.8, 0.8, 0.8], moss: 0.05, bump: 0.9 }),
      concrete: surfaceMaterial({ dark: '#cbcac5', base: '#dbd9d2', light: '#e4e2da', scale: [0.3, 0.3, 0.3], bump: 0.1, roughness: 0.88 }),
      plaster: surfaceMaterial({ dark: '#d6d1c5', base: '#e6e0d2', light: '#efe9dc', scale: [0.35, 0.35, 0.35], bump: 0.16, roughness: 0.92 }),
      asphalt: surfaceMaterial({ dark: '#6f7070', base: '#a3a39f', light: '#bdbbb4', scale: [1.7, 1.7, 1.7], bump: 0.55, roughness: 0.96 }),
      soil: surfaceMaterial({ dark: '#241911', base: '#4a3423', light: '#66492f', scale: [1.6, 1.6, 1.6], bump: 1.1 }),
      stone: surfaceMaterial({ dark: '#4b4a45', base: '#83796a', light: '#a89a82', scale: [0.55, 0.8, 0.55], moss: 0.85, bump: 1 }),
      flag: surfaceMaterial({ dark: '#57534b', base: '#8f8574', light: '#b3a58c', scale: [0.7, 0.7, 0.7], moss: 0.12, bump: 0.7 }),
      bark: surfaceMaterial({ dark: '#33261d', base: '#6b533f', light: '#927a60', scale: [1.5, 0.42, 1.5], moss: 0.25, bump: 1.1 }),
      plain: lit({ roughness: 0.68 }),
      gloss: lit({ roughness: 0.28, metalness: 0.1 }),
      metal: lit({ roughness: 0.42, metalness: 0.75 }),
      brass: lit({ color: '#d9a55a', roughness: 0.3, metalness: 0.88 }),
      glass: lit({ color: '#9fc4c6', roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.09, depthWrite: false, envMapIntensity: 1.2 }),
      /** Brighter than white: lit windows, flames, screens. Colour comes from each copy. */
      glow: new THREE.MeshBasicMaterial(),
    },
    leaf: leafMaterials('mvPosition.y * 0.022 + position.y * 0.012 + sin(uTime * 4.2 + position.x * 9.0 + position.z * 7.0) * 0.014'),
    shrub: leafMaterials('position.y * 0.05 + sin(uTime * 3.8 + position.x * 11.0) * 0.012'),
    vine: leafMaterials('clamp(-mvPosition.y * 0.05, 0.0, 0.16)'),
    grass: bladeMaterial('grass'),
    petal: bladeMaterial('flower'),
  };
}
export type Shared = ReturnType<typeof create>;
export type MatName = keyof Shared['mat'];
export type ShapeName = keyof Shared['shape'];

const Ctx = createContext<Shared | null>(null);
export const useShared = () => useContext(Ctx)!;

export function SharedKit({ q, children }: { q: QualitySettings; children: ReactNode }) {
  const kit = useMemo(() => create(q), [q]);
  useEffect(
    () => () => {
      Object.values(kit.shape).forEach((g) => g.dispose());
      Object.values(kit.mat).forEach((m) => m.dispose());
      kit.trees.forEach((t) => {
        t.wood.dispose();
        t.leaves.dispose();
      });
      [kit.bush, kit.flower, ...kit.tufts].forEach((g) => g.dispose());
      [kit.leaf, kit.shrub, kit.vine].forEach((m) => {
        m.colour.dispose();
        m.depth.dispose();
      });
      kit.grass.dispose();
      kit.petal.dispose();
    },
    [kit]
  );
  return <Ctx.Provider value={kit}>{children}</Ctx.Provider>;
}
