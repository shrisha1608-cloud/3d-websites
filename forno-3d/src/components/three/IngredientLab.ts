import * as THREE from 'three';
import { BEAT, phase } from '@/lib/scrollState';
import { placeAnchor, ui } from '@/lib/store';
import { leafGeometry, sliceGeometry, tornGeometry } from './pizzaGeometry';
import { roundBoard, tomatoGeometry, type SetGeometry, type SetMaterials } from './props';
import type { ToppingLibrary } from './toppings';
import { projectAnchor } from './project';
import { lightLamp, STATION, type Actor, type Frame, type Kit } from './stage';

interface Specimen {
  id: string;
  root: THREE.Group;
  /** Plays the ingredient's own trick. `k` springs 0 → 1 while it is selected. */
  play: (k: number, f: Frame) => void;
  x: number;
  y: number;
  z: number;
  hover: number;
  open: number;
  velocity: number;
  seed: number;
}

/** Six specimens hovering over turned-wood stands. Each one reacts in its own way. */
export function createLab(_kit: Kit, lib: ToppingLibrary, geo: SetGeometry, set: SetMaterials): Actor {
  const group = new THREE.Group();
  group.position.x = STATION.lab;

  const milk = new THREE.MeshPhysicalMaterial({ color: '#fbf3e3', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.22, emissive: '#6b4d28', emissiveIntensity: 0.1 });
  const doughMat = new THREE.MeshStandardMaterial({ color: '#ecd3a4', roughness: 0.85, normalMap: _kit.tex.dough_n, normalScale: new THREE.Vector2(0.5, 0.5) });
  const cutMat = new THREE.MeshPhysicalMaterial({ map: _kit.tex.tomato_cut, roughness: 0.25, clearcoat: 0.6 });
  const stem = new THREE.MeshStandardMaterial({ color: '#55702f', roughness: 0.7 });
  const casing = new THREE.MeshPhysicalMaterial({ color: '#7d2415', roughness: 0.42, clearcoat: 0.3 });

  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const makers: Record<string, (root: THREE.Group) => Specimen['play']> = {
    tomato(root) {
      const upper = new THREE.Group();
      const lower = new THREE.Group();
      add(upper, tomatoGeometry(48, 18, 0, Math.PI / 2), set.tomato);
      add(lower, tomatoGeometry(48, 18, Math.PI / 2, Math.PI / 2), set.tomato);
      const cap = new THREE.CircleGeometry(1.04, 48);
      add(upper, cap, cutMat).rotation.x = Math.PI / 2;
      add(lower, cap, cutMat).rotation.x = -Math.PI / 2;
      const calyx = new THREE.Group();
      const sepal = leafGeometry(0.62, 0.16, 0.7, 0.5, 4, 8);
      for (let i = 0; i < 6; i++) {
        const l = add(calyx, sepal, stem);
        l.rotation.y = (i / 6) * Math.PI * 2;
        l.translateZ(0.3);
      }
      const stalk = add(calyx, new THREE.CylinderGeometry(0.045, 0.06, 0.34, 10), stem);
      stalk.position.y = 0.14;
      stalk.rotation.z = 0.25;
      calyx.position.y = 0.66;
      upper.add(calyx);
      root.add(upper, lower);
      return (k) => {
        upper.position.set(-k * 0.2, k * 0.95, -k * 0.2);
        upper.rotation.z = k * 0.5;
        lower.position.y = -k * 0.3;
        lower.rotation.x = k * 0.85;
      };
    },
    mozzarella(root) {
      const big = add(root, tornSmooth(), milk);
      big.scale.setScalar(0.92);
      const a = add(root, tornGeometry(4.2), milk);
      const b = add(root, tornGeometry(8.7), milk);
      return (k, f) => {
        const j = Math.sin(f.t * 7) * 0.02 * k;
        big.scale.set(0.92 + k * 0.1 + j, 0.92 - k * 0.2 - j, 0.92 + k * 0.1 + j);
        a.position.set(0.72 + k * 0.62, -0.5 + k * 0.15, 0.5);
        b.position.set(-0.66 - k * 0.6, -0.55 + k * 0.4, 0.55);
        a.scale.setScalar(0.27 + k * 0.1);
        b.scale.setScalar(0.22 + k * 0.12);
        a.rotation.y = k * 2;
        b.rotation.z = k * 2;
      };
    },
    basil(root) {
      const leaf = leafGeometry(1.35, 0.8, 0.6, 0.5, 10, 16, 2);
      const small = leafGeometry(0.85, 0.56, 0.5, 0.5, 10, 16, 6);
      const holders: THREE.Group[] = [];
      for (let i = 0; i < 8; i++) {
        const h = new THREE.Group();
        const l = add(h, i < 5 ? leaf : small, lib.mat.basil);
        l.position.z = i < 5 ? 0.72 : 0.44;
        h.rotation.y = i * 2.4;
        h.position.y = i < 5 ? 0 : 0.34;
        root.add(h);
        holders.push(h);
      }
      const s = add(root, new THREE.CylinderGeometry(0.035, 0.05, 1.3, 10), stem);
      s.position.y = -0.5;
      return (k, f) =>
        holders.forEach((h, i) => {
          const flutter = Math.sin(f.t * 5 + i * 1.7) * 0.07 * k;
          h.rotation.x = (i < 5 ? -0.32 : -0.85) + k * 0.5 + flutter;
          h.scale.setScalar(1 + k * 0.12);
        });
    },
    pepperoni(root) {
      const stub = new THREE.Group();
      const body = add(stub, new THREE.CylinderGeometry(0.62, 0.62, 1.1, 40, 1, true), casing);
      body.position.y = -0.02;
      const cut = [0, 1, 2].map((c) => sliceGeometry(0.64, 0.12, 0.08, c));
      const base = add(stub, cut[0], lib.mat.pepperoni);
      base.position.y = -0.55;
      const slices = [0, 1, 2].map((i) => {
        const m = add(stub, cut[i], lib.mat.pepperoni);
        m.position.y = 0.6 + i * 0.15;
        return m;
      });
      root.add(stub);
      root.rotation.set(0, 0, 0);
      return (k) => {
        stub.rotation.set(0.62, 0, 0.3);
        slices.forEach((m, i) => {
          const o = (i - 1) * k;
          m.position.set(o * 0.95, 0.6 + i * 0.15 + k * (0.75 - Math.abs(o) * 0.25), k * 0.35);
          m.rotation.set(k * 0.6, 0, -o * 0.4);
        });
      };
    },
    dough(root) {
      const m = add(root, tornSmooth(), doughMat);
      return (k, f) => {
        const w = Math.sin(f.t * 3) * 0.02 * k;
        m.scale.set(1.0 + k * 0.5 + w, 0.86 - k * 0.5, 1.0 + k * 0.5 - w);
        m.rotation.x = k * 0.55;
      };
    },
    oil(root) {
      const pour = new THREE.Group();
      const bottle = new THREE.Mesh(geo.bottle, set.glass);
      bottle.renderOrder = 2;
      const liquid = add(pour, geo.liquid, set.oil);
      liquid.receiveShadow = false;
      pour.add(bottle);
      pour.position.y = -1.1;
      pour.scale.setScalar(0.82);
      root.add(pour);
      const drop = add(root, new THREE.SphereGeometry(0.11, 20, 16), set.oil);
      return (k, f) => {
        pour.rotation.z = k * 1.15;
        pour.position.set(k * 0.95, -1.1 + k * 0.75, 0);
        const c = (f.t * 0.9) % 1;
        drop.visible = k > 0.5;
        drop.position.set(-1.35, 0.42 - c * c * 1.5, 0);
        drop.scale.set(1 - c * 0.15, 1 + c * 0.7, 1 - c * 0.15);
      };
    },
  };

  const stand = roundBoard(1.15, 0.2);
  const order = ['tomato', 'mozzarella', 'basil', 'pepperoni', 'dough', 'oil'];
  const specimens: Specimen[] = order.map((id, i) => {
    const root = new THREE.Group();
    const col = i % 3;
    const back = i > 2;
    const x = (col - 1) * 3.6 + (back ? 0.35 : 0);
    const z = back ? -2.2 : 1.5;
    const y = back ? 4.55 : 1.75;
    group.add(root);
    if (!back) {
      const s = add(group, stand, set.darkBoard);
      s.position.set(x, 0, z);
    }
    return { id, root, play: makers[id](root), x, y, z, hover: 0, open: 0, velocity: 0, seed: i * 1.7 };
  });
  // the upper row rests on a raised plank, so nothing floats without a reason
  const riser = add(group, new THREE.BoxGeometry(11.6, 0.24, 2.3), set.board);
  riser.position.set(0.35, 2.75, -2.2);
  [-5.2, 0.35, 5.9].forEach((x) => {
    const leg = add(group, new THREE.BoxGeometry(0.22, 2.65, 1.9), set.board);
    leg.position.set(x, 1.32, -2.2);
  });

  const lamp = _kit.lamps[1];
  let glow = 0;
  const lampPos = new THREE.Vector3(0, 3, 3);
  const lampAt = new THREE.Vector3(0, 3, 3);
  const at = new THREE.Vector3();

  return {
    group,
    update(f: Frame) {
      const live = f.beat > 0.45 && f.beat < 1.75;
      group.visible = live;
      const open = f.beat > BEAT.craft - 0.12 && f.beat < BEAT.craft + 0.62;
      if (!live) {
        specimens.forEach((s) => placeAnchor(`ing-${s.id}`, 0, 0, 0, false));
        return;
      }
      const { hoverIngredient, ingredient } = ui.get();
      const focus = hoverIngredient ?? ingredient;
      const step = Math.min(f.dt, 0.033);
      const rise = phase(f.beat, 0.55, 0.98);
      specimens.forEach((s, i) => {
        const hot = s.id === focus ? 1 : 0;
        const sel = s.id === ingredient ? 1 : 0;
        s.hover = THREE.MathUtils.damp(s.hover, hot, 7, f.dt);
        // underdamped spring: the trick lands with a little life in it
        s.velocity += ((sel - s.open) * 90 - s.velocity * 11) * step;
        s.open = f.reduced ? sel : s.open + s.velocity * step;
        const calm = f.reduced ? 0 : 1;
        const bob = Math.sin(f.t * (0.7 + i * 0.07) + s.seed) * 0.09 * calm;
        s.root.position.set(s.x + f.mx * 0.12 * (1 + i * 0.1), s.y + bob - (1 - rise) * (1.2 + i * 0.35) + s.hover * 0.12, s.z + s.open * 0.7 + s.hover * 0.25);
        const turn = s.id === 'oil' || s.id === 'pepperoni' ? 0.16 : 0.3;
        s.root.rotation.y = Math.sin(f.t * 0.45 + s.seed) * turn * calm + s.hover * 0.35 + s.open * 0.3 + f.mx * 0.15;
        s.root.rotation.x = -f.my * 0.12 + 0.1;
        const dim = focus && !hot ? 0.95 : 1;
        s.root.scale.setScalar((0.98 + s.hover * 0.13 + s.open * 0.06) * dim);
        s.play(s.open, f);
        s.root.getWorldPosition(at);
        projectAnchor(f, `ing-${s.id}`, at, 1.35, open);
        if (hot) lampAt.set(s.x + 0.8, s.y + 1.9, s.z + 2.3);
      });
      lampPos.lerp(lampAt, 1 - Math.exp(-8 * f.dt));
      glow = THREE.MathUtils.damp(glow, focus ? 9 : 0, 6, f.dt);
      lightLamp(lamp, '#ffdfae', glow, 7, 1.6, lampPos.x + STATION.lab, lampPos.y, lampPos.z);
    },
  };
}

/** A ball that has been handled: round overall, never perfect. */
function tornSmooth() {
  const g = new THREE.SphereGeometry(1, 56, 40);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = 1 + 0.035 * Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) + 0.02 * Math.sin(y * 5 + x * 2);
    const fold = 0.09 * Math.exp(-((x * 0.8 + z * 0.6) ** 2) / 0.012) * Math.max(0, y);
    p.setXYZ(i, x * n, y * n * 0.93 - fold, z * n);
  }
  g.computeVertexNormals();
  return g;
}
