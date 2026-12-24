import type * as THREE from 'three';
import type { Quality } from '@/lib/quality';
import type { Textures } from './textures';

/** Stations along one long kitchen counter. The camera travels, the world stays put. */
export const STATION = { lab: -20, prep: 0, oven: 22, menu: 50, table: 84 } as const;

export interface Frame {
  t: number;
  dt: number;
  beat: number;
  /** Damped pointer, -1..1 */
  mx: number;
  my: number;
  compact: boolean;
  reduced: boolean;
  /** 0 → 1 opening move */
  intro: number;
  camera: THREE.PerspectiveCamera;
  width: number;
  height: number;
}

/** A self-contained piece of the world. React mounts it, the loop drives it. */
export interface Actor {
  group: THREE.Object3D;
  update: (f: Frame) => void;
}

export interface Kit {
  q: Quality;
  tex: Textures;
  /**
   * The only two point lights in the world, borrowed by whichever station is on camera.
   * Adding, removing or hiding a light makes three.js rebuild every shader, which freezes
   * the page mid-scroll, so stations must never create their own.
   */
  lamps: [THREE.PointLight, THREE.PointLight];
}

export function lightLamp(l: THREE.PointLight, color: string, power: number, reach: number, decay: number, x: number, y: number, z: number) {
  l.color.set(color);
  l.intensity = power;
  l.distance = reach;
  l.decay = decay;
  l.position.set(x, y, z);
}
