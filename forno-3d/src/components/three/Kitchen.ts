import * as THREE from 'three';
import { phase } from '@/lib/scrollState';
import { tiled } from './textures';
import { leafGeometry, tornGeometry } from './pizzaGeometry';
import { bush, put, type Put, type SetGeometry, type SetMaterials } from './props';
import { STATION, type Actor, type Kit } from './stage';

export const WALL_Z = -7.5;

/** Counter, plaster wall, shelves and everything a working kitchen leaves lying around. */
export function createKitchen(kit: Kit, geo: SetGeometry, set: SetMaterials): Actor {
  const { tex } = kit;
  const group = new THREE.Group();

  /* counter */
  const W = 170;
  const D = 22;
  const wood = new THREE.MeshStandardMaterial({
    map: tiled(tex.wood, W / 18, D / 9),
    normalMap: tiled(tex.wood_n, W / 18, D / 9),
    roughnessMap: tiled(tex.wood_r, W / 18, D / 9),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 1,
    color: '#f4ead8',
  });
  const counter = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), wood);
  counter.position.set(32, 0, WALL_Z + D / 2);
  counter.receiveShadow = true;
  group.add(counter);

  /* wall, with a gap where the oven is built in */
  const walls: THREE.MeshStandardMaterial[] = [];
  const plaster = (w: number, h: number) =>
    new THREE.MeshStandardMaterial({
      emissive: '#f4e6cc', emissiveIntensity: 0,
      color: '#f7f1e6', roughness: 0.95,
      map: tiled(tex.plaster, w / 14, h / 14),
      normalMap: tiled(tex.plaster_n, w / 7, h / 7),
      normalScale: new THREE.Vector2(0.16, 0.16),
    });
  const wall = (x0: number, x1: number, y0: number, y1: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), plaster(x1 - x0, y1 - y0));
    walls.push(m.material);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, WALL_Z);
    m.receiveShadow = true;
    group.add(m);
  };
  wall(-55, STATION.oven - 6, 0, 26);
  wall(STATION.oven + 6, 120, 0, 26);
  wall(STATION.oven - 6, STATION.oven + 6, 9, 26);

  /* skirting board where wall meets counter */
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.22), set.board);
  [[-55, STATION.oven - 6.2], [STATION.oven + 6.2, 120]].forEach(([a, b]) => {
    const r = rail.clone();
    r.scale.x = b - a;
    r.position.set((a + b) / 2, 0.25, WALL_Z + 0.1);
    group.add(r);
  });

  /* morning light through a window we never see */
  const sun = new THREE.MeshBasicMaterial({ map: tex.window_light, color: '#ffd9a0', transparent: true, opacity: kit.q.effects ? 0.3 : 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true });
  [[-3.5, 7.2], [STATION.lab - 5, 7.4], [STATION.table - 5, 7.2]].forEach(([x, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), sun);
    m.position.set(x, y, WALL_Z + 0.03);
    group.add(m);
  });

  /* flour on the wood */
  const flourMat = new THREE.MeshStandardMaterial({ color: '#fff8ea', alphaMap: tex.flour, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const flour = (x: number, z: number, s: number, r: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), flourMat);
    m.position.set(x, 0.006, z);
    m.rotation.y = r;
    m.receiveShadow = true;
    group.add(m);
  };
  flour(0, 0, 12, 0);
  flour(12.4, -1.4, 5, 1.2);
  flour(STATION.lab + 2, 0.4, 13, 2.2);
  flour(STATION.table - 1, 1, 11, 0.4);

  /* shelves */
  const plank = new THREE.BoxGeometry(1, 0.26, 1.7);
  const bracket = new THREE.BoxGeometry(0.14, 0.9, 1.1);
  const shelves: Array<[number, number, number]> = [
    [2.5, 13.5, 6.4],
    [STATION.lab - 13, STATION.lab + 5, 8.3],
    [STATION.table - 3, STATION.table + 14, 7.0],
  ];
  shelves.forEach(([a, b, y]) => {
    const m = new THREE.Mesh(plank, set.board);
    m.scale.x = b - a;
    m.position.set((a + b) / 2, y, WALL_Z + 0.9);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    [a + 1, b - 1].forEach((x) => {
      const k = new THREE.Mesh(bracket, set.iron);
      k.position.set(x, y - 0.55, WALL_Z + 0.6);
      group.add(k);
    });
  });

  const sz = WALL_Z + 0.95;
  const bottles: Put[] = [];
  const jars: Put[] = [];
  const bowls: Put[] = [];
  const bowlsOlive: Put[] = [];
  const plates: Put[] = [];
  const pots: Put[] = [];
  const leaves: Put[] = [];
  const tomatoes: Put[] = [];
  const garlic: Put[] = [];
  shelves.forEach(([a, b, y], i) => {
    const top = y + 0.13;
    let x = a + 1.1;
    let k = i;
    while (x < b - 0.9) {
      const kind = k % 5;
      if (kind === 0) {
        bottles.push({ x, y: top, z: sz, s: 0.8 }, { x: x + 0.95, y: top, z: sz - 0.15, s: 0.68 });
        x += 2.3;
      } else if (kind === 1) {
        for (let n = 0; n < 3; n++) bowls.push({ x: x + 0.4, y: top + n * 0.24, z: sz, s: 0.8 });
        x += 2.5;
      } else if (kind === 2) {
        jars.push({ x, y: top, z: sz, s: 0.8 }, { x: x + 1.35, y: top, z: sz, s: 0.62 });
        x += 2.7;
      } else if (kind === 3) {
        pots.push({ x: x + 0.3, y: top, z: sz, s: 0.85 });
        leaves.push(...bush(x + 0.3, top + 1.0, sz, 16, k + 3, 1.05));
        x += 2.4;
      } else {
        bowlsOlive.push({ x: x + 0.4, y: top, z: sz, s: 0.85 }, { x: x + 0.4, y: top + 0.24, z: sz, s: 0.85 });
        x += 2.6;
      }
      k++;
    }
  });

  /* on the counter, against the wall */
  const pile = (x: number, z: number, n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + seed;
      const r = i === 0 ? 0 : 0.55 + (i % 2) * 0.35;
      tomatoes.push({ x: x + Math.cos(a) * r * 1.25, y: 0.42, z: z + Math.sin(a) * r, s: 0.46 + ((i * 7) % 5) * 0.03, ry: a, rx: 0.25 * Math.sin(i) });
    }
  };
  pile(13.6, -5.7, 5, 0.3);
  pile(STATION.table + 17.5, -3.6, 5, 2);
  bottles.push({ x: 17, y: 0, z: -5.6, s: 1.1 }, { x: STATION.table + 20, y: 0, z: -4.6, s: 1.05 }, { x: STATION.menu - 14, y: 0, z: -5, s: 1.1 }, { x: STATION.menu + 14.6, y: 0, z: -4.8, s: 1.15 });
  plates.push(...[0, 1, 2, 3, 4].map((n) => ({ x: 13.4, y: n * 0.13, z: -5.1, s: 0.95 })));
  plates.push(...[0, 1, 2].map((n) => ({ x: STATION.table + 15, y: n * 0.13, z: -4.2, s: 1.05 })));
  pots.push({ x: STATION.table - 13.5, y: 0, z: -4.6, s: 1.15 }, { x: STATION.oven - 9, y: 0, z: -4.6, s: 1.2 });
  leaves.push(...bush(STATION.table - 13.5, 1.35, -4.6, 22, 41, 1.35), ...bush(STATION.oven - 9, 1.4, -4.6, 22, 43, 1.35));
  bowls.push({ x: STATION.oven + 9.4, y: 0, z: -4, s: 1.4 });
  [0, 1, 2, 3].forEach((i) => garlic.push({ x: STATION.oven + 9.4 + Math.cos(i * 1.7) * 0.5, y: 1.0 + (i % 2) * 0.2, z: -4 + Math.sin(i * 1.7) * 0.5, s: 0.42, ry: i }));

  put(group, geo.liquid, set.oil, bottles);
  put(group, geo.bottle, set.glass, bottles, false).renderOrder = 2;
  put(group, geo.cork, set.cork, bottles);
  put(group, geo.jar, set.terracotta, jars);
  put(group, geo.bowl, set.ceramic, bowls);
  put(group, geo.bowl, set.olive, bowlsOlive);
  put(group, geo.plate, set.ceramic, plates);
  put(group, geo.pot, set.terracotta, pots);
  put(group, leafGeometry(0.9, 0.55, 0.4, 0.4, 4, 6), set.leaf, leaves);
  put(group, geo.tomato, set.tomato, tomatoes);
  put(group, tornGeometry(2), set.ceramic, garlic);

  /* copper pans on a rail beneath the hero shelf */
  const pans: Put[] = [4.2, 6.6, 8.7].map((x, i) => ({ x, y: 4.0 - i * 0.12, z: WALL_Z + 0.2, rx: Math.PI / 2, s: 0.95 - i * 0.14 }));
  put(group, geo.pan, set.copper, pans);
  put(group, new THREE.BoxGeometry(0.12, 1.6, 0.06).translate(0, 0, 0), set.iron, pans.map((p) => ({ x: p.x, y: 5.6, z: WALL_Z + 0.35 })));

  /* rolling pin */
  const pin = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3.6, 28).rotateZ(Math.PI / 2), set.board);
  const grips = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 5.2, 16).rotateZ(Math.PI / 2), set.darkBoard);
  pin.add(roll, grips);
  pin.position.set(12.6, 0.34, -1.6);
  pin.rotation.y = 0.35;
  pin.traverse((m) => (m.castShadow = m.receiveShadow = true));
  group.add(pin);

  /* a folded linen by the guests' plate */
  const napkin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 2.4), set.linen);
  napkin.position.set(STATION.table + 5.6, 0.05, 5.2);
  napkin.rotation.y = -0.18;
  napkin.castShadow = napkin.receiveShadow = true;
  group.add(napkin);

  return {
    group,
    update(f) {
      // bounced daylight: the key light rakes from the side to flatter the food, the room still has to feel bright
      const day = 1 - phase(f.beat, 6.4, 7) * (1 - phase(f.beat, 9.4, 10));
      walls.forEach((m) => (m.emissiveIntensity = 0.07 + 0.26 * day));
    },
  };
}
