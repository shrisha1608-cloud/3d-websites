import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/** Collects placed, tinted copies of one shape. They draw in a single call. */
export class Parts {
  matrices: THREE.Matrix4[] = [];
  colours: THREE.Color[] = [];
  private d = new THREE.Object3D();

  constructor(private origin = new THREE.Matrix4()) {}

  add(
    at: readonly [number, number, number],
    size: number | readonly [number, number, number],
    turn: readonly [number, number, number] = [0, 0, 0],
    colour: THREE.ColorRepresentation = '#ffffff',
    shade = 1
  ) {
    this.d.position.set(...(at as [number, number, number]));
    this.d.rotation.set(...(turn as [number, number, number]));
    if (typeof size === 'number') this.d.scale.setScalar(size);
    else this.d.scale.set(...(size as [number, number, number]));
    this.d.updateMatrix();
    this.matrices.push(this.d.matrix.clone().premultiply(this.origin));
    this.colours.push(new THREE.Color(colour).multiplyScalar(shade));
    return this;
  }
}

interface BatchProps {
  parts: Parts;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  depth?: THREE.Material;
  cast?: boolean;
  receive?: boolean;
  /** Thin out with distance: every copy up to the first value, none past the second */
  thin?: [number, number];
}

const eye = new THREE.Vector3();

export function Batch({ parts, geometry, material, depth, cast = true, receive = true, thin }: BatchProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = parts.matrices.length;
  // A new shape means a new mesh, which needs its copies placed again.
  const key = useMemo(() => `${geometry.uuid}:${count}`, [geometry, count]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    parts.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, parts.colours[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts, key]);
  useFrame(({ camera }) => {
    const mesh = ref.current;
    if (!thin || !mesh) return;
    const d = eye.setFromMatrixPosition(mesh.matrixWorld).distanceTo(camera.position);
    const k = 1 - THREE.MathUtils.smoothstep(d, thin[0], thin[1]);
    // Copies are in random order, so dropping the last ones thins the whole patch evenly.
    mesh.count = Math.max(0, Math.round(count * k));
    mesh.visible = mesh.count > 0;
  });
  if (!count) return null;
  return (
    <instancedMesh
      key={key}
      ref={ref}
      args={[geometry, material, count]}
      castShadow={cast}
      receiveShadow={receive}
      customDepthMaterial={depth}
    />
  );
}
