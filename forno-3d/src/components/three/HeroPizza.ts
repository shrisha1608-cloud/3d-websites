import * as THREE from 'three';
import { BEAT, lerp, phase } from '@/lib/scrollState';
import type { Actor, Frame, Kit } from './stage';
import { STATION } from './stage';
import { bakedPizza } from './BakedPizza';
import type { ToppingLibrary } from './toppings';

/** The finished pizza hovering over the counter on the first screen. */
export function createHeroPizza(kit: Kit, lib: ToppingLibrary): Actor {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  const { group: pizza } = bakedPizza(kit, lib, 'house');
  tilt.add(pizza);
  group.add(tilt);
  group.position.x = STATION.prep;

  return {
    group,
    update(f: Frame) {
      group.visible = f.beat < BEAT.craft + 0.1;
      if (!group.visible) return;
      const still = f.reduced ? 0 : 1;
      const drop = 1 - Math.pow(1 - f.intro, 4);
      const away = phase(f.beat, 0.2, 1);
      const bob = Math.sin(f.t * 0.75) * 0.1 * still;
      group.position.y = lerp(3.5, 2.75, drop) + bob - away * 0.5;
      group.position.z = -0.4;
      tilt.rotation.x = lerp(1.02, 0.84, drop) - f.my * 0.07 + Math.sin(f.t * 0.5) * 0.02 * still - away * 0.25;
      tilt.rotation.z = -0.1 - f.mx * 0.09;
      pizza.rotation.y = f.t * 0.11 * still + (1 - drop) * -1.6 + f.beat * 0.9 + f.mx * 0.12;
    },
  };
}
