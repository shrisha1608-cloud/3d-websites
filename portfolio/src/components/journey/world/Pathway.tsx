import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { JourneyBridge } from './bridge';
import { flicker } from './kit/lights';
import { Build, Kit } from './kit/Kit';
import { useShared } from './kit/shared';
import { tube } from './kit/tree';
import { buildTrail, type TrailPiece } from './layout';
import { progressToStop } from './places';

/** Rope bridges between the islands. Each island lays its own path. */
export function Pathway({ bridge }: { bridge: MutableRefObject<JourneyBridge> }) {
  const { shape, mat } = useShared();
  const flames = useRef<THREE.InstancedMesh>(null);
  const colour = useMemo(() => new THREE.Color(), []);

  const { kit, ropes, lamps } = useMemo(() => {
    const k = new Kit(500);
    const lit: { at: THREE.Vector3; stop: number }[] = [];
    const lines: THREE.BufferGeometry[] = [];
    const spans = new Map<number, TrailPiece[]>();
    buildTrail().forEach((p) => {
      if (!p.bridge) return;
      const key = Math.floor(p.stop);
      spans.set(key, [...(spans.get(key) ?? []), p]);
    });
    spans.forEach((span) => {
      const side = (p: TrailPiece, s: number, up: number) =>
        new THREE.Vector3(Math.cos(p.yaw) * s, up, -Math.sin(p.yaw) * s).add(p.pos);
      span.forEach((p, i) => {
        k.put('wood', 'box', [p.pos.x, p.pos.y, p.pos.z], [1.9, 0.09, 0.74], '#a9825c', [p.pitch + k.r.range(-0.03, 0.03), p.yaw + k.r.range(-0.03, 0.03), k.r.range(-0.03, 0.03)], k.r.range(0.75, 1.1));
        if (i % 4 !== 0 && i !== span.length - 1) return;
        [-1, 1].forEach((s) => {
          const foot = side(p, s * 0.98, -0.25);
          k.put('wood', 'pole', [foot.x, foot.y + 0.7, foot.z], [0.055, 1.5, 0.055], '#6b4a30');
        });
        if (i % 8 === 4) {
          const s = i % 16 === 4 ? 1 : -1;
          const at = side(p, s * 0.98, 1.36);
          [-0.09, 0.09].forEach((x) => [-0.09, 0.09].forEach((z) => k.put('plain', 'box', [at.x + x, at.y, at.z + z], [0.02, 0.28, 0.02], '#26292a')));
          k.put('plain', 'cone', [at.x, at.y + 0.2, at.z], [0.19, 0.14, 0.19], '#26292a');
          k.put('plain', 'box', [at.x, at.y - 0.15, at.z], [0.24, 0.03, 0.24], '#26292a');
          lit.push({ at, stop: p.stop });
        }
      });
      // hand ropes sag between posts, foot ropes run straight
      [-1, 1].forEach((s) => {
        const pts: THREE.Vector3[] = [];
        span.forEach((p, i) => pts.push(side(p, s * 0.98, 1.12 - Math.sin(((i % 4) / 4) * Math.PI) * 0.16)));
        lines.push(tube(pts, pts.map(() => 0.028), 5));
        lines.push(tube(span.map((p) => side(p, s * 0.9, -0.07)), span.map(() => 0.035), 5));
      });
    });
    const merged = mergeGeometries(lines)!;
    lines.forEach((g) => g.dispose());
    return { kit: k, ropes: merged, lamps: lit };
  }, []);

  useEffect(() => () => ropes.dispose(), [ropes]);
  useEffect(() => {
    const d = new THREE.Object3D();
    lamps.forEach((l, i) => {
      d.position.copy(l.at);
      d.scale.setScalar(0.075);
      d.updateMatrix();
      flames.current?.setMatrixAt(i, d.matrix);
    });
    if (flames.current) {
      flames.current.instanceMatrix.needsUpdate = true;
      flames.current.computeBoundingSphere();
    }
  }, [lamps]);

  // Lanterns light up as the visitor passes them.
  useFrame(() => {
    const mesh = flames.current;
    if (!mesh) return;
    const stop = progressToStop(bridge.current.progress);
    lamps.forEach((l, i) => {
      const f = flicker(i) * (0.1 + 0.9 * THREE.MathUtils.smoothstep(stop, l.stop - 0.16, l.stop));
      mesh.setColorAt(i, colour.setRGB(2.6 * f, 0.95 * f, 0.18 * f));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <>
      <Build kit={kit} />
      <mesh geometry={ropes} castShadow>
        <meshStandardMaterial color="#a48a63" roughness={1} />
      </mesh>
      <instancedMesh ref={flames} args={[shape.bead, mat.glow, lamps.length]} />
    </>
  );
}
