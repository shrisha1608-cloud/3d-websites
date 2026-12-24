import raw from '@/assets/textures/layout.json';
import { innerHeight } from './pizzaGeometry';

export type PizzaId = 'house' | 'rosso' | 'picante' | 'verde';
export type ToppingKind = 'pepperoni' | 'basil' | 'chili' | 'zucchini' | 'olive';

export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  tiltX: number;
  tiltZ: number;
  s: number;
}

const RISE: Record<ToppingKind, number> = { pepperoni: 0.035, basil: 0.02, chili: 0.015, zucchini: 0.025, olive: 0.03 };
const LEAN: Record<ToppingKind, number> = { pepperoni: 0.16, basil: 0.26, chili: 0.5, zucchini: 0.18, olive: 0.4 };

type Table = Record<PizzaId, Partial<Record<ToppingKind, number[][]>> & { cheese: number[][] }>;
const table = raw as Table;

/** Topping positions come from the texture baker, because the stains and shadows are baked at the same spots. */
export function toppingSpots(id: PizzaId): Array<[ToppingKind, Spot[]]> {
  const rows = table[id];
  return (Object.keys(RISE) as ToppingKind[]).filter((kind) => rows[kind]).map((kind) => [
    kind,
    (rows[kind] ?? []).map(([x, z, yaw, s, h]) => ({
      x, z, yaw, s,
      y: innerHeight(x, z) + h + RISE[kind],
      tiltX: Math.sin(yaw * 7.3) * LEAN[kind] * 0.5,
      tiltZ: Math.cos(yaw * 5.1) * LEAN[kind] * 0.5,
    })),
  ]);
}
export const cheeseSpots = (id: PizzaId) => table[id].cheese;
