import { memo, useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../places';
import { Batch, Parts } from './Batch';
import { seeded, type Random } from './random';
import { useShared, type MatName, type ShapeName } from './shared';

type Turn = readonly [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);

/**
 * A pile of building parts. Anything with the same material and shape is drawn
 * in one call, however many copies there are.
 */
export class Kit {
  readonly piles = new Map<string, { mat: MatName; shape: ShapeName; parts: Parts }>();
  readonly r: Random;
  frame = new THREE.Matrix4();
  private d = new THREE.Object3D();

  constructor(private seed = 1) {
    this.r = seeded(seed);
  }

  private push(mat: MatName, shape: ShapeName, colour: THREE.ColorRepresentation, shade: number) {
    const key = `${mat}/${shape}`;
    let pile = this.piles.get(key);
    if (!pile) {
      pile = { mat, shape, parts: new Parts() };
      this.piles.set(key, pile);
    }
    this.d.updateMatrix();
    pile.parts.matrices.push(this.d.matrix.clone().premultiply(this.frame));
    pile.parts.colours.push(new THREE.Color(colour).multiplyScalar(shade));
    return this;
  }

  /** Any shape, placed by its centre */
  put(mat: MatName, shape: ShapeName, at: Vec3, size: Vec3 | number, colour: THREE.ColorRepresentation = '#ffffff', turn: Turn = [0, 0, 0], shade = 1) {
    this.d.position.set(...at);
    this.d.rotation.set(turn[0], turn[1], turn[2]);
    if (typeof size === 'number') this.d.scale.setScalar(size);
    else this.d.scale.set(...size);
    return this.push(mat, shape, colour, shade);
  }
  box(mat: MatName, at: Vec3, size: Vec3, colour?: THREE.ColorRepresentation, turn?: Turn, shade?: number) {
    return this.put(mat, 'box', at, size, colour, turn, shade);
  }
  /** A box that stands on `at` */
  on(mat: MatName, at: Vec3, size: Vec3, colour?: THREE.ColorRepresentation, turn: Turn = [0, 0, 0], shade?: number) {
    return this.put(mat, 'box', [at[0], at[1] + size[1] / 2, at[2]], size, colour, turn, shade);
  }
  /** A cylinder that stands on `at` */
  cyl(mat: MatName, at: Vec3, radius: number, height: number, colour?: THREE.ColorRepresentation, shape: ShapeName = 'cyl') {
    return this.put(mat, shape, [at[0], at[1] + height / 2, at[2]], [radius, height, radius], colour);
  }
  /** A bar from a to b */
  bar(mat: MatName, a: Vec3, b: Vec3, thick: number, colour: THREE.ColorRepresentation = '#ffffff', depth = thick, shape: ShapeName = 'box') {
    const p = new THREE.Vector3(...a);
    const n = new THREE.Vector3(...b).sub(p);
    const len = n.length();
    this.d.position.copy(p).addScaledVector(n, 0.5);
    this.d.quaternion.setFromUnitVectors(UP, n.divideScalar(len));
    this.d.scale.set(thick, len, depth);
    return this.push(mat, shape, colour, 1);
  }
  /** A thin line of light set into the ground */
  halo(x: number, y: number, z: number, radius: number, colour: THREE.Color, n = 72) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      this.put('glow', 'box', [x + Math.sin(a) * radius, y, z + Math.cos(a) * radius], [(radius * 6.283) / n + 0.01, 0.03, 0.05], colour, [0, a, 0]);
    }
    return this;
  }
  /** A second kit for small detail. It always shares this kit's current origin. */
  get fine(): Kit {
    if (!this.small) {
      this.small = new Kit(this.seed + 1);
      this.small.frame = this.frame;
    }
    return this.small;
  }
  private small: Kit | null = null;

  /** Runs `make` with its own origin and heading */
  within(x: number, y: number, z: number, turn: number, make: () => void) {
    const before = this.frame.clone();
    this.frame.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    make();
    this.frame.copy(before);
    return this;
  }
}

const NO_SHADOW = new Set<MatName>(['glow', 'glass']);

/** Draws a kit. `fine` marks detail too small to throw a useful shadow. */
export const Build = memo(function Build({ kit, fine = false }: { kit: Kit; fine?: boolean }) {
  const shared = useShared();
  const piles = useMemo(() => [...kit.piles.entries()], [kit]);
  return (
    <>
      {piles.map(([key, p]) => (
        <Batch
          key={key}
          parts={p.parts}
          geometry={shared.shape[p.shape]}
          material={shared.mat[p.mat]}
          cast={!fine && !NO_SHADOW.has(p.mat)}
          receive={!NO_SHADOW.has(p.mat)}
          thin={fine && p.mat !== 'glow' ? [60, 61] : fine ? [96, 97] : undefined}
        />
      ))}
    </>
  );
});
