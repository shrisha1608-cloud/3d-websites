import * as THREE from 'three';
import type { Kit } from './stage';
import { cutFaceGeometry, pizzaGeometry, type Arc } from './pizzaGeometry';
import { bakedMaterials } from './pizzaMaterials';
import { shapeOf, type ToppingLibrary } from './toppings';
import { toppingSpots, type PizzaId } from './layout';

/** How far each crust is turned, and whether it caught more fire. */
const CRUST: Record<PizzaId, { turn: number; charred: boolean }> = {
  house: { turn: 0, charred: false },
  rosso: { turn: 0.31, charred: false },
  picante: { turn: 0.62, charred: true },
  verde: { turn: 0.83, charred: false },
};

const SLICES = 8;
/** The slice that gets pulled points towards the guest. */
export const PULL: Arc = { start: (Math.PI * 2 * 2) / SLICES - 0.0001, length: (Math.PI * 2) / SLICES };

function dress(parent: THREE.Object3D, lib: ToppingLibrary, id: PizzaId, keep: (x: number, z: number) => boolean) {
  const o = new THREE.Object3D();
  const place = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Array<{ x: number; y: number; z: number; tiltX: number; yaw: number; tiltZ: number; s: number }>, solid = true) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(s.tiltX, s.yaw, s.tiltZ);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.castShadow = solid;
    mesh.receiveShadow = true;
    if (!solid) mesh.renderOrder = 1;
    parent.add(mesh);
  };
  for (const [kind, spots] of toppingSpots(id)) {
    const shapes = lib.geo[kind];
    const mine = spots.map((s, i) => ({ s, shape: shapeOf(i, shapes.length), i })).filter(({ s }) => keep(s.x, s.z));
    shapes.forEach((g, n) => place(g, lib.mat[kind], mine.filter((m) => m.shape === n).map((m) => m.s)));
    // the deeper cups hold a little oil
    if (kind === 'pepperoni') place(lib.puddle, lib.pool, mine.filter((m) => m.shape === 1).map(({ s }) => ({ ...s, y: s.y + 0.035, tiltX: 0, tiltZ: 0 })), false);
  }
}

/** A finished pizza. With `sliced` the wedge comes back separately so it can be lifted out. */
export function bakedPizza(kit: Kit, lib: ToppingLibrary, id: PizzaId, sliced = false) {
  const { q, tex } = kit;
  const mats = bakedMaterials(tex, id, CRUST[id].charred, CRUST[id].turn);
  const group = new THREE.Group();

  const build = (arc?: Arc) => {
    const g = new THREE.Group();
    const ring = arc ? Math.max(16, Math.round((q.ring * arc.length) / (Math.PI * 2))) : q.ring;
    const body = new THREE.Mesh(pizzaGeometry(ring, q.rows, arc), mats);
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    if (arc) {
      const crumb = new THREE.MeshStandardMaterial({ color: '#ecd2a0', roughness: 0.92, normalMap: tex.dough_n, normalScale: new THREE.Vector2(2, 2), side: THREE.DoubleSide });
      g.add(new THREE.Mesh(cutFaceGeometry(arc.start, false), crumb), new THREE.Mesh(cutFaceGeometry(arc.start + arc.length, true), crumb));
    }
    return g;
  };

  if (!sliced) {
    const body = build();
    dress(body, lib, id, () => true);
    group.add(body);
    return { group, wedge: null };
  }
  const inWedge = (x: number, z: number) => {
    const a = (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2);
    return a >= PULL.start && a <= PULL.start + PULL.length;
  };
  const rest = build({ start: PULL.start + PULL.length, length: Math.PI * 2 - PULL.length });
  const wedge = build(PULL);
  dress(rest, lib, id, (x, z) => !inWedge(x, z));
  dress(wedge, lib, id, inWedge);
  group.add(rest, wedge);
  return { group, wedge };
}
