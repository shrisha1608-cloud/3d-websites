import * as THREE from 'three';
import { BEAT, phase } from '@/lib/scrollState';
import { bakedPizza, PULL } from './BakedPizza';
import { put, roundBoard, type SetGeometry, type SetMaterials } from './props';
import type { ToppingLibrary } from './toppings';
import { STATION, type Actor, type Frame, type Kit } from './stage';

/** The last stop: the finished pizza on the table, first slice coming away. */
export function createDiningTable(kit: Kit, lib: ToppingLibrary, geo: SetGeometry, set: SetMaterials): Actor {
  const group = new THREE.Group();
  group.position.x = STATION.table;
  const board = new THREE.Mesh(roundBoard(3.4, 0.28), set.darkBoard);
  board.castShadow = board.receiveShadow = true;
  const { group: pizza, wedge } = bakedPizza(kit, lib, 'house', true);
  pizza.position.y = 0.28;
  // turn the free slice towards the camera
  const mid = PULL.start + PULL.length / 2;
  pizza.rotation.y = mid - Math.PI / 2 - 0.12;
  group.add(board, pizza);
  put(group, geo.glass, set.glass, [{ x: 3.4, y: 0, z: -4.2, s: 1.1 }, { x: 4.7, y: 0, z: -3.6, s: 1.1 }], false);
  const dir = new THREE.Vector2(Math.cos(mid), Math.sin(mid));

  return {
    group,
    update(f: Frame) {
      group.visible = f.beat > 9.45;
      if (!group.visible || !wedge) return;
      const pull = phase(f.beat, BEAT.order - 0.35, BEAT.order + 0.42);
      // tip up, crust down: the slice shows its face to the guest
      wedge.position.set(dir.x * pull * 1.7, pull * 1.0, dir.y * pull * 1.7);
      wedge.rotation.set(0, 0, 0);
      wedge.rotateOnAxis(axis.set(-dir.y, 0, dir.x), pull * -0.34);
    },
  };
}
const axis = new THREE.Vector3();
