import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Batch, Parts } from '../kit/Batch';
import { leafMaterials, surfaceMaterial, woodMaterial } from '../kit/materials';
import { seeded } from '../kit/random';
import { leafCards } from '../kit/tree';
import { GARDEN, height } from './field';

/** A kitchen garden: raised beds, seedlings in rows, beans on canes, a low fence. */
export function Garden() {
  const built = useMemo(() => {
    const r = seeded(55);
    const y = height(GARDEN.x, GARDEN.z);
    const wood = new Parts();
    const soil = new Parts();
    const plants = new Parts();
    const tall = new Parts();
    const fruit = new Parts();
    [-0.78, 0.78].forEach((dx, b) => {
      const x = GARDEN.x + dx;
      const z = GARDEN.z;
      soil.add([x, y + 0.16, z], [1.02, 0.26, 2.3], [0, 0, 0], '#ffffff');
      [-1, 1].forEach((s) => {
        for (let k = 0; k < 2; k += 1) {
          wood.add([x + s * 0.55, y + 0.09 + k * 0.17, z], [0.07, 0.16, 2.46], [0, 0, 0], '#94704b', r.range(0.85, 1.1));
          wood.add([x, y + 0.09 + k * 0.17, z + s * 1.2], [1.12, 0.16, 0.07], [0, 0, 0], '#94704b', r.range(0.85, 1.1));
        }
      });
      for (let i = 0; i < 6; i += 1) {
        for (let j = 0; j < 3; j += 1) {
          if (b === 1 && j === 0) continue;
          const s = r.range(0.17, 0.27) * (b ? 1.25 : 1);
          plants.add([x - 0.3 + j * 0.3 + r.range(-0.03, 0.03), y + 0.3, z - 0.95 + i * 0.38 + r.range(-0.04, 0.04)], [s, s * r.range(0.8, 1.2), s], [0, r.range(0, 6), 0], r.pick(b ? ['#5f8a3a', '#779a3f'] : ['#8fae4c', '#a4b656', '#7da046']));
        }
      }
      if (b === 1) {
        for (let i = 0; i < 4; i += 1) {
          const zz = z - 0.85 + i * 0.56;
          [-0.13, 0.13].forEach((o) => wood.add([x - 0.3, y + 0.95, zz + o], [0.035, 1.55, 0.035], [o * -1.3, 0, 0], '#b3966a'));
          tall.add([x - 0.3, y + 0.35, zz], [0.24, 0.98, 0.24], [0, i, 0], '#6d8c38');
          for (let k = 0; k < 3; k += 1) fruit.add([x - 0.3 + r.range(-0.2, 0.2), y + r.range(0.55, 1.2), zz + r.range(0, 0.24)], 0.05, [0, 0, 0], r.pick(['#d9572f', '#e58a35']));
        }
        wood.add([x - 0.3, y + 1.66, z], [0.035, 0.035, 2.1], [0, 0, 0], '#b3966a');
      }
    });
    // fence along the back and the outer side
    const post = (x: number, z: number) => wood.add([x, height(x, z) + 0.36, z], [0.1, 0.86, 0.1], [r.range(-0.05, 0.05), r.range(-0.3, 0.3), r.range(-0.05, 0.05)], '#8a6a4a', r.range(0.85, 1.1));
    const back: [number, number][] = [[3.5, -5.2], [4.6, -5.3], [5.7, -5.3], [6.75, -5.1], [6.95, -4], [7, -2.9], [6.9, -1.9]];
    back.forEach(([x, z], i) => {
      post(x, z);
      const n = back[i + 1];
      if (!n) return;
      const a = Math.atan2(n[0] - x, n[1] - z);
      const len = Math.hypot(n[0] - x, n[1] - z);
      const mx = (x + n[0]) / 2;
      const mz = (z + n[1]) / 2;
      [0.3, 0.58].forEach((h) => wood.add([mx, height(mx, mz) + h, mz], [0.05, 0.09, len + 0.1], [r.range(-0.03, 0.03), a, 0], '#94704b', r.range(0.85, 1.1)));
    });

    const pts = Array.from({ length: 9 }, () => ({ at: new THREE.Vector3(r.range(-0.5, 0.5), r.range(0.05, 0.75), r.range(-0.5, 0.5)), size: r.range(0.75, 1.05) }));
    return {
      wood, soil, plants, tall, fruit,
      box: new THREE.BoxGeometry(),
      ball: new THREE.SphereGeometry(1, 10, 8),
      plant: leafCards(pts, 3, new THREE.Vector3(0, -0.2, 0), r),
      timber: woodMaterial(0.55),
      earth: surfaceMaterial({ dark: '#241911', base: '#4a3423', light: '#66492f', scale: [1.6, 1.6, 1.6], bump: 1.1 }),
      leaf: leafMaterials('position.y * 0.03 + sin(uTime * 3.6 + mvPosition.x * 6.0) * 0.01'),
      skin: new THREE.MeshStandardMaterial({ roughness: 0.45 }),
    };
  }, []);
  useEffect(
    () => () => {
      [built.box, built.ball, built.plant].forEach((g) => g.dispose());
      [built.timber, built.earth, built.leaf.colour, built.leaf.depth, built.skin].forEach((m) => m.dispose());
    },
    [built]
  );
  return (
    <>
      <Batch parts={built.wood} geometry={built.box} material={built.timber} />
      <Batch parts={built.soil} geometry={built.box} material={built.earth} />
      <Batch parts={built.plants} geometry={built.plant} material={built.leaf.colour} depth={built.leaf.depth} />
      <Batch parts={built.tall} geometry={built.plant} material={built.leaf.colour} depth={built.leaf.depth} />
      <Batch parts={built.fruit} geometry={built.ball} material={built.skin} cast={false} />
    </>
  );
}
