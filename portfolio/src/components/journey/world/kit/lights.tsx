import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from '../bridge';
import { worldTime } from '../clock';
import { toWorld } from '../layout';
import { places, progressToStop, type Vec3 } from '../places';

interface LampSpec {
  at: THREE.Vector3;
  colour: THREE.Color;
  power: number;
  distance: number;
  seed: number;
  /** Lower comes first when a mode has fewer lights */
  order: number;
  /** Stop from which it is lit */
  from: number;
  steady: boolean;
}
const registry: Set<LampSpec>[] = places.map(() => new Set());

interface LampProps {
  island: number;
  /** In the island's own coordinates */
  at: Vec3;
  colour: string;
  power: number;
  distance: number;
  seed?: number;
  order?: number;
  from?: number;
  /** Electric light: no flicker */
  steady?: boolean;
}

/**
 * Marks a place that should give light. The scene only owns a few real lights
 * and hands them to the island being visited, so seven islands cost no more
 * than one and materials never have to recompile.
 */
export function Lamp({ island, at, colour, power, distance, seed = 0, order = 0, from = 0, steady = false }: LampProps) {
  const [x, y, z] = at;
  useEffect(() => {
    const spec: LampSpec = {
      at: toWorld(places[island], [x, y, z]), colour: new THREE.Color(colour), power, distance, seed, order, from, steady,
    };
    registry[island].add(spec);
    return () => {
      registry[island].delete(spec);
    };
  }, [island, x, y, z, colour, power, distance, seed, order, from, steady]);
  return null;
}

export const flicker = (i: number) => {
  const t = worldTime.value;
  return 1 + Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 3.1 + i * 4.7) * 0.16 + Math.sin(t * 13.7 + i) * 0.05;
};

export function LightPool({ bridge, count }: { bridge: MutableRefObject<JourneyBridge>; count: number }) {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const slots = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  useFrame(() => {
    const stop = progressToStop(bridge.current.progress);
    const near = THREE.MathUtils.clamp(Math.round(stop), 1, places.length);
    const fade = 1 - THREE.MathUtils.smoothstep(Math.abs(stop - near), 0.3, 0.5);
    const specs = [...registry[near - 1]].sort((a, b) => a.order - b.order);
    slots.forEach((i) => {
      const l = lights.current[i];
      if (!l) return;
      const s = specs[i];
      if (!s) {
        l.intensity = 0;
        return;
      }
      l.position.copy(s.at);
      l.color.copy(s.colour);
      l.distance = s.distance;
      const on = s.from ? THREE.MathUtils.smoothstep(stop, s.from, s.from + 0.18) : 1;
      l.intensity = s.power * fade * (0.12 + on * 0.88) * (s.steady ? 1 : flicker(s.seed));
    });
  });
  return (
    <>
      {slots.map((i) => (
        <pointLight key={i} ref={(l) => (lights.current[i] = l)} intensity={0} decay={1.8} />
      ))}
    </>
  );
}
