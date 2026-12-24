import * as THREE from 'three';
import { placeAnchor } from '@/lib/store';
import type { Frame } from './stage';

const a = new THREE.Vector3();
const right = new THREE.Vector3();

/** Pin a DOM element to a world position, passing its on-screen radius as `--size`. */
export function projectAnchor(f: Frame, id: string, world: THREE.Vector3, radius: number, visible: boolean, dy = 0) {
  a.copy(world).project(f.camera);
  const x = (a.x * 0.5 + 0.5) * f.width;
  const y = (-a.y * 0.5 + 0.5) * f.height;
  right.setFromMatrixColumn(f.camera.matrixWorld, 0).multiplyScalar(radius).add(world).project(f.camera);
  const size = Math.abs(right.x - a.x) * 0.5 * f.width;
  placeAnchor(id, x, y + dy * size, size, visible && a.z < 1 && x > -size && x < f.width + size);
}
