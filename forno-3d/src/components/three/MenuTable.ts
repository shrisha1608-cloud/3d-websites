import * as THREE from 'three';
import { BEAT } from '@/lib/scrollState';
import { PIZZAS } from '@/lib/data';
import { dragSpin, ui } from '@/lib/store';
import { bakedPizza } from './BakedPizza';
import { roundBoard, type SetMaterials } from './props';
import type { ToppingLibrary } from './toppings';
import { projectAnchor } from './project';
import { lightLamp, STATION, type Actor, type Frame, type Kit } from './stage';

export const MENU_GAP = 7.4;
export const menuX = (i: number) => STATION.menu + (i - 1) * MENU_GAP;

/** Three finished pizzas on dark boards, lit like a tasting table. */
export function createMenuTable(kit: Kit, lib: ToppingLibrary, set: SetMaterials): Actor {
  const group = new THREE.Group();
  const board = roundBoard(3.25, 0.26);
  const lamp = kit.lamps[1];
  let glow = 0;
  const lampPos = new THREE.Vector3(STATION.menu, 5, 2);
  const lampAt = new THREE.Vector3(STATION.menu, 5, 2);

  const items = PIZZAS.map((p, i) => {
    const b = new THREE.Mesh(board, set.darkBoard);
    b.position.set(menuX(i), 0, 0);
    b.castShadow = b.receiveShadow = true;
    const tilt = new THREE.Group();
    const { group: pizza } = bakedPizza(kit, lib, p.id);
    tilt.add(pizza);
    group.add(b, tilt);
    return { id: p.id, tilt, pizza, up: 0, sel: 0, spin: i * 1.3, dragY: 0, dragX: 0 };
  });
  const at = new THREE.Vector3();

  return {
    group,
    update(f: Frame) {
      const { hoverPizza, pizza: selected } = ui.get();
      group.visible = (f.beat > 8.35 && f.beat < 9.98) || !!selected;
      const open = f.beat > BEAT.menu - 0.12 && f.beat < BEAT.menu + 0.6 && !selected;
      if (!group.visible) {
        glow = 0;
        items.forEach((it) => projectAnchor(f, `pz-${it.id}`, at.set(0, 0, 0), 1, false));
        return;
      }
      const focus = selected ?? hoverPizza;
      items.forEach((it, i) => {
        const hot = it.id === focus;
        const sel = it.id === selected;
        it.up = THREE.MathUtils.damp(it.up, hot ? 1 : 0, 5, f.dt);
        it.sel = THREE.MathUtils.damp(it.sel, sel ? 1 : 0, 4, f.dt);
        it.dragY = THREE.MathUtils.damp(it.dragY, sel ? dragSpin.y : 0, 9, f.dt);
        it.dragX = THREE.MathUtils.damp(it.dragX, sel ? dragSpin.x : 0, 9, f.dt);
        if (!f.reduced) it.spin += f.dt * (0.05 + it.up * 0.22);
        const bob = f.reduced ? 0 : Math.sin(f.t * 0.9 + i * 2) * 0.05;
        it.tilt.position.set(menuX(i), 0.27 + it.up * (0.75 + bob) + it.sel * 1.7, it.up * 0.3);
        it.tilt.rotation.x = it.up * 0.16 + it.sel * 0.34 + it.dragX;
        it.tilt.rotation.z = it.up * -f.mx * 0.06;
        it.pizza.rotation.y = it.spin + it.dragY;
        projectAnchor(f, `pz-${it.id}`, at.set(menuX(i), 0.4, 0.2), 2.85, open);
        if (hot) lampAt.set(menuX(i) - 4.6, 4.6 + it.sel * 2.4, 0.4);
      });
      lampPos.lerp(lampAt, 1 - Math.exp(-6 * f.dt));
      glow = THREE.MathUtils.damp(glow, focus ? 70 : 0, 5, f.dt);
      // until then the oven is still using it
      if (f.beat > 8.85 || selected) lightLamp(lamp, '#ffd9a3', glow, 13, 1.5, lampPos.x, lampPos.y, lampPos.z);
    },
  };
}
