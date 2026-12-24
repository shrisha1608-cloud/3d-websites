import { memo, useMemo } from 'react';
import * as THREE from 'three';
import { noise } from '../layout';
import { Batch, Parts } from './Batch';
import type { LandShape } from './land';
import { seeded } from './random';
import { useShared } from './shared';

export interface TreeSpot {
  x: number;
  z: number;
  s: number;
  /** 0 to 2 spreading, 3 slim and upright */
  shape: number;
  tint: string;
}
interface PlantsProps {
  land: LandShape;
  trees?: TreeSpot[];
  bushes?: [number, number, number][];
  bushTints?: string[];
  /** Tufts in High mode */
  grass?: number;
  greens?: string[];
  /** Grass height multiplier; below 0.6 reads as a mown lawn */
  tall?: number;
  /** Flower drifts: x, z, radius, colours */
  flowers?: [number, number, number, string[]][];
  /** Extra places where nothing may grow */
  keepOff?: (x: number, z: number) => boolean;
  near: boolean;
}

/** Trees, bushes, grass and flowers for one island. */
export const Plants = memo(function Plants({
  land, trees = [], bushes = [], bushTints = ['#7f9a48', '#96a24c', '#6d8c46'], grass = 9000,
  greens = ['#52722c', '#64802f', '#7b8a35', '#466429', '#a0954a'], tall = 1, flowers = [], keepOff, near,
}: PlantsProps) {
  const kit = useShared();
  const { q } = kit;
  const p = useMemo(() => {
    const r = seeded(land.plan.seed * 7 + 77);
    const crowns = kit.trees.map(() => new Parts());
    const trunks = kit.trees.map(() => new Parts());
    trees.forEach((t, i) => {
      const at: [number, number, number] = [t.x, land.height(t.x, t.z), t.z];
      const size: [number, number, number] = [t.s, t.s * r.range(0.94, 1.12), t.s];
      crowns[t.shape].add(at, size, [0, i * 2.1, 0], t.tint);
      trunks[t.shape].add(at, size, [0, i * 2.1, 0]);
    });
    const shrubs = new Parts();
    bushes.forEach(([x, z, s], i) =>
      shrubs.add([x, land.height(x, z) - 0.05, z], [s * r.range(0.9, 1.2), s * r.range(0.8, 1.1), s], [0, i * 1.7, 0], r.pick(bushTints))
    );

    const tufts = [new Parts(), new Parts()];
    const want = Math.round(grass * q.density);
    const wide = q.density > 0.8 ? 1.12 : q.density > 0.4 ? 1.45 : 2;
    const tones = greens.map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    for (let tries = 0, n = 0; n < want && tries < want * 5; tries += 1) {
      const a = r.range(0, 6.283);
      const k = Math.sqrt(r.next()) * 0.985;
      const e = land.outline(a) * k;
      const x = Math.cos(a) * e;
      const z = Math.sin(a) * e;
      if (land.toBare(x, z) < 0.12 + r.next() * 0.3 || keepOff?.(x, z)) continue;
      const patch = noise(x * 0.55 + 20 + land.plan.seed, 6, z * 0.55) * 0.5 + 0.5;
      if (r.next() > 0.5 + patch * 0.7) continue;
      const edge = THREE.MathUtils.smoothstep(k, 0.82, 0.97);
      const h = ((0.2 + patch * 0.26) * tall + edge * 0.24) * r.range(0.7, 1.3);
      c.copy(tones[Math.min(tones.length - 1, Math.floor(patch * (tones.length - 1)))]).lerp(tones[tones.length - 1], r.next() * 0.35);
      tufts[n % 2].add([x, land.height(x, z) - 0.02, z], [wide * r.range(0.85, 1.25), h, wide * r.range(0.85, 1.25)], [0, r.range(0, 6.283), 0], c, r.range(0.8, 1.15));
      n += 1;
    }

    const blooms = new Parts();
    const each = Math.round(24 * (0.35 + q.density * 0.65));
    flowers.forEach(([cx, cz, rad, colours]) => {
      for (let i = 0; i < each * Math.max(1, rad); i += 1) {
        const a = r.range(0, 6.283);
        const d = Math.sqrt(r.next()) * rad;
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        if (land.toBare(x, z) < 0.15 || keepOff?.(x, z)) continue;
        const s = r.range(0.26, 0.5);
        blooms.add([x, land.height(x, z) - 0.02, z], [s * 1.15, s, s * 1.15], [r.range(-0.2, 0.2), r.range(0, 6.283), r.range(-0.2, 0.2)], r.pick(colours), r.range(0.85, 1.05));
      }
    });
    return { crowns, trunks, shrubs, tufts, blooms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land, kit]);

  return (
    <>
      {kit.trees.map((t, i) => (
        <group key={i}>
          <Batch parts={p.trunks[i]} geometry={t.wood} material={kit.mat.bark} />
          <Batch parts={p.crowns[i]} geometry={near ? t.leaves : t.sparse} material={kit.leaf.colour} depth={kit.leaf.depth} />
        </group>
      ))}
      <Batch parts={p.shrubs} geometry={kit.bush} material={kit.shrub.colour} depth={kit.shrub.depth} />
      {p.tufts.map((t, i) => (
        <Batch key={i} parts={t} geometry={kit.tufts[i]} material={kit.grass} cast={false} thin={[35, 70]} />
      ))}
      <group visible={near}>
        <Batch parts={p.blooms} geometry={kit.flower} material={kit.petal} cast={false} />
      </group>
    </>
  );
});
