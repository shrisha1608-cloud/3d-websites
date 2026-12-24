import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise } from '../layout';
import { Batch, Parts } from './Batch';
import { landGeometry, type LandShape } from './land';
import { terrainMaterial, type LandTint } from './materials';
import { seeded } from './random';
import { useShared } from './shared';
import { leafCards, tube } from './tree';

const TINT = ['#ffffff', '#e8dccb', '#d5d9d6', '#f3e6d2'];

interface LandProps {
  land: LandShape;
  /** Close enough for full terrain, vines and pebbles */
  near: boolean;
  tint?: Partial<LandTint>;
  vines?: number;
  roots?: number;
  /** Boulders: x, z, size */
  rocks?: [number, number, number][];
  falls?: number[];
}

/** Ground, cliff, roots, vines and stones for one island. */
export const Land = memo(function Land({ land, near, tint, vines = 40, roots = 18, rocks = [], falls }: LandProps) {
  const { q, shape, mat, vine } = useShared();
  const built = useMemo(() => {
    const r = seeded(land.plan.seed * 101 + 4);
    const stones = new Parts();
    const pebbles = new Parts();
    const drop = (to: Parts, x: number, z: number, s: number) =>
      to.add([x, land.height(x, z) + s * 0.12, z], [s * r.range(0.8, 1.3), s * r.range(0.7, 1.1), s * r.range(0.8, 1.3)], [r.range(-0.3, 0.3), r.range(0, 6.3), r.range(-0.3, 0.3)], r.pick(TINT));
    rocks.forEach(([x, z, s]) => drop(stones, x, z, s));
    for (let i = 0; i < 60 * q.density + 14; i += 1) {
      const a = r.range(0, 6.283);
      const d = Math.sqrt(r.next()) * land.R * 0.95;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (land.toBare(x, z) > 0.12) drop(pebbles, x, z, r.range(0.04, 0.13));
    }

    const rootGeo: THREE.BufferGeometry[] = [];
    for (let i = 0; i < roots; i += 1) {
      let a = r.range(0, 6.283);
      const pts: THREE.Vector3[] = [];
      const rad: number[] = [];
      const reach = r.range(0.1, 0.28);
      const thick = r.range(0.05, 0.14);
      for (let k = 0; k <= 8; k += 1) {
        const c = land.cliff(a, 0.004 + (k / 8) * reach);
        const out = new THREE.Vector3(c.x, 0, c.z).normalize();
        pts.push(c.addScaledVector(out, thick * 0.5 + (k === 8 ? 0.25 : r.range(0, 0.08))));
        rad.push(k === 0 ? thick * 0.25 : thick * (1 - k / 9.5));
        a += r.range(-0.03, 0.03);
      }
      rootGeo.push(tube(pts, rad, 5));
    }

    const stemGeo: THREE.BufferGeometry[] = [];
    const leafGeo: THREE.BufferGeometry[] = [];
    const count = Math.round(vines * (0.45 + q.density * 0.55));
    for (let i = 0; i < count; i += 1) {
      const a = r.range(0, 6.283);
      if (noise(Math.cos(a) * 2 + land.plan.seed, 3, Math.sin(a) * 2) < -0.35) continue;
      const start = land.cliff(a, 0.002);
      const out = new THREE.Vector3(start.x, 0, start.z).normalize();
      const len = r.range(0.7, 3.8) * r.range(0.6, 1.2);
      const pts = Array.from({ length: 7 }, (_, k) => {
        const t = k / 6;
        return start.clone().addScaledVector(out, 0.1 + 0.16 * Math.sin(t * 2) - t * t * 0.25).add(new THREE.Vector3(Math.sin(i + t * 4) * 0.07, 0.14 - t * len, Math.cos(i * 2 + t * 3) * 0.07));
      });
      stemGeo.push(tube(pts, pts.map((_, k) => 0.022 * (1 - k / 8)), 3));
      leafGeo.push(leafCards(pts.flatMap((at, k) => (k ? [{ at, size: r.range(0.26, 0.46) * (1.15 - k / 10) }] : [])), q.density > 0.5 ? 3 : 2, start.clone().addScaledVector(out, -3), r, [new THREE.Color('#7d8a3c'), new THREE.Color('#6b8240')]));
    }
    const merge = (g: THREE.BufferGeometry[]) => {
      const m = g.length ? mergeGeometries(g) : null;
      g.forEach((x) => x.dispose());
      return m;
    };
    return {
      full: landGeometry(land, q.detail, falls),
      // Seen from afar the cliff needs a fraction of the triangles.
      far: landGeometry(land, Math.min(0.42, q.detail * 0.8), falls),
      stones, pebbles,
      roots: merge(rootGeo),
      stems: merge(stemGeo),
      vines: merge(leafGeo),
    };
    // Plans are constants; only the quality mode rebuilds an island.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land, q]);
  const ground = useMemo(() => terrainMaterial(tint), [tint]);

  useEffect(
    () => () => {
      [built.full, built.far, built.roots, built.stems, built.vines].forEach((g) => g?.dispose());
    },
    [built]
  );
  useEffect(() => () => ground.dispose(), [ground]);

  return (
    <>
      <mesh geometry={near ? built.full : built.far} material={ground} castShadow receiveShadow raycast={() => null} />
      <Batch parts={built.stones} geometry={shape.rock} material={mat.stone} />
      {built.roots && <mesh geometry={built.roots} material={mat.bark} castShadow receiveShadow visible={near} />}
      {built.stems && <mesh geometry={built.stems} material={mat.bark} visible={near} />}
      {built.vines && <mesh geometry={built.vines} material={vine.colour} customDepthMaterial={vine.depth} castShadow receiveShadow />}
      <group visible={near}>
        <Batch parts={built.pebbles} geometry={shape.slab} material={mat.stone} cast={false} />
      </group>
    </>
  );
});
