import * as THREE from 'three';
import { PIZZAS } from '@/lib/data';
import { ui } from '@/lib/store';
import { lerp } from '@/lib/scrollState';
import { menuX } from './MenuTable';
import { STATION, type Frame } from './stage';

/** One camera position: orbit around a target, then shift the subject on screen. */
interface Pose {
  x: number; y: number; z: number;
  /** degrees */
  az: number; el: number;
  dist: number;
  /** where the subject sits, as a fraction of the screen from centre */
  ox: number; oy: number;
  /** how strongly the background falls out of focus */
  blur: number;
}
type Key = { at: number } & Pose & { m?: Partial<Pose> };

const { lab, prep, oven, menu, table } = STATION;

/** `m` holds the portrait composition: the subject moves below or above the copy instead of beside it. */
const KEYS: Key[] = [
  { at: 0.0, x: prep, y: 2.5, z: 0, az: -4, el: 9, dist: 14.4, ox: 0.215, oy: 0.0, blur: 1, m: { dist: 20.5, ox: 0.02, oy: 0.215, el: 12 } },
  { at: 0.5, x: prep, y: 2.3, z: 0, az: 5, el: 12, dist: 12.6, ox: 0.22, oy: 0.01, blur: 1, m: { dist: 19, ox: 0.02, oy: 0.215 } },
  { at: 1.0, x: lab, y: 3.0, z: -0.3, az: 5, el: 10, dist: 19.6, ox: 0.215, oy: 0.03, blur: 0.55, m: { dist: 36, ox: 0, oy: 0.2, az: 0 } },
  { at: 1.5, x: lab, y: 3.0, z: -0.3, az: -3, el: 11, dist: 19.2, ox: 0.215, oy: 0.03, blur: 0.55, m: { dist: 36, ox: 0, oy: 0.2, az: 0 } },
  { at: 2.0, x: prep, y: 0.9, z: 0, az: 40, el: 17, dist: 11.5, ox: -0.2, oy: 0.1, blur: 1, m: { dist: 17, ox: 0, oy: 0.22 } },
  { at: 2.5, x: prep, y: 0.3, z: 0, az: 24, el: 38, dist: 12.6, ox: -0.2, oy: 0.03, blur: 0.8, m: { dist: 20, ox: 0, oy: 0.2, el: 42 } },
  { at: 3.0, x: prep, y: 0.3, z: 0, az: 10, el: 56, dist: 12.6, ox: 0.2, oy: 0.0, blur: 0.5, m: { dist: 20, ox: 0, oy: 0.2 } },
  { at: 3.5, x: prep, y: 0.3, z: 0, az: -8, el: 60, dist: 12, ox: 0.2, oy: 0.0, blur: 0.5, m: { dist: 19.5, ox: 0, oy: 0.2 } },
  { at: 4.0, x: prep, y: 0.8, z: 0, az: -30, el: 26, dist: 11.8, ox: 0.2, oy: 0.06, blur: 1, m: { dist: 19, ox: 0, oy: 0.22 } },
  { at: 4.5, x: prep, y: 0.4, z: 0, az: -14, el: 32, dist: 11, ox: 0.2, oy: 0.03, blur: 1, m: { dist: 18.5, ox: 0, oy: 0.2 } },
  { at: 5.0, x: prep, y: 0.8, z: 0, az: 38, el: 27, dist: 11.8, ox: -0.2, oy: 0.06, blur: 1, m: { dist: 19, ox: 0, oy: 0.22 } },
  { at: 5.5, x: prep, y: 0.4, z: 0, az: 24, el: 38, dist: 11.2, ox: -0.2, oy: 0.02, blur: 0.9, m: { dist: 19, ox: 0, oy: 0.2 } },
  { at: 6.0, x: prep, y: 0.9, z: 0, az: -22, el: 24, dist: 10.6, ox: 0.2, oy: 0.08, blur: 1.1, m: { dist: 18, ox: 0, oy: 0.22 } },
  { at: 6.45, x: prep, y: 0.6, z: 0, az: -6, el: 27, dist: 10.8, ox: 0.2, oy: 0.04, blur: 1, m: { dist: 18.5, ox: 0, oy: 0.2 } },
  { at: 6.75, x: (prep + oven) / 2, y: 1.6, z: 0, az: -16, el: 18, dist: 15, ox: 0.1, oy: 0.03, blur: 0.4, m: { dist: 24, ox: 0, oy: 0.16 } },
  { at: 7.0, x: oven, y: 2.3, z: -3, az: -9, el: 9, dist: 15.5, ox: 0.2, oy: 0.04, blur: 0.35, m: { dist: 25, ox: 0.09, oy: 0.18 } },
  { at: 7.16, x: oven, y: 1.5, z: -7.5, az: -7, el: 9, dist: 13.5, ox: 0.19, oy: 0.04, blur: 0.3, m: { dist: 21, ox: 0.09, oy: 0.18 } },
  { at: 7.36, x: oven, y: 1.1, z: -8.6, az: 5, el: 12, dist: 11.4, ox: 0.17, oy: 0.06, blur: 0.45, m: { dist: 20.5, ox: 0.1, oy: 0.2 } },
  { at: 7.62, x: oven, y: 1.0, z: -1, az: 9, el: 15, dist: 13.4, ox: 0.2, oy: 0.06, blur: 0.8, m: { dist: 21, ox: 0, oy: 0.2 } },
  { at: 8.0, x: oven, y: 0.8, z: 0.6, az: 15, el: 22, dist: 11, ox: -0.215, oy: 0.06, blur: 1, m: { dist: 19, ox: 0, oy: 0.2 } },
  { at: 8.5, x: oven, y: 0.7, z: 0.6, az: -15, el: 21, dist: 10.6, ox: -0.215, oy: 0.05, blur: 1, m: { dist: 18.5, ox: 0, oy: 0.2 } },
  { at: 9.0, x: menu, y: 0.6, z: 0, az: 0, el: 34, dist: 23, ox: 0, oy: 0.07, blur: 0.5, m: { x: menuX(0), dist: 24, oy: 0.0, el: 44 } },
  { at: 9.25, x: menu, y: 0.6, z: 0, az: 0, el: 35, dist: 22.6, ox: 0, oy: 0.07, blur: 0.5, m: { x: menuX(1), dist: 24, oy: 0.0, el: 44 } },
  { at: 9.5, x: menu, y: 0.6, z: 0, az: 0, el: 36, dist: 22.4, ox: 0, oy: 0.07, blur: 0.5, m: { x: menuX(2), dist: 24, oy: 0.0, el: 44 } },
  { at: 10.0, x: table, y: 1.6, z: 0, az: 14, el: 14, dist: 17, ox: 0.23, oy: 0.12, blur: 1, m: { dist: 25, ox: 0, oy: 0.2 } },
  { at: 10.5, x: table, y: 1.4, z: 0, az: 4, el: 17, dist: 15.6, ox: 0.23, oy: 0.12, blur: 1, m: { dist: 25, ox: 0, oy: 0.2 } },
  { at: 11.0, x: table, y: 0.8, z: 0, az: -24, el: 25, dist: 14, ox: -0.22, oy: 0.06, blur: 0.9, m: { dist: 22, ox: 0, oy: -0.24 } },
  { at: 11.5, x: table, y: 0.7, z: 0, az: -14, el: 28, dist: 13.4, ox: -0.22, oy: 0.05, blur: 0.9, m: { dist: 22, ox: 0, oy: -0.24 } },
  { at: 12.0, x: table, y: 0.9, z: 0.4, az: 10, el: 24, dist: 13, ox: 0.2, oy: 0.05, blur: 0.9, m: { dist: 21, ox: 0, oy: 0.2 } },
  { at: 12.5, x: table, y: 0.9, z: 0.6, az: -4, el: 27, dist: 11.8, ox: 0.2, oy: 0.04, blur: 0.9, m: { dist: 20, ox: 0, oy: 0.2 } },
];

const FIELDS = ['x', 'y', 'z', 'az', 'el', 'dist', 'ox', 'oy', 'blur'] as const;
const wide: Pose[] = KEYS.map((k) => ({ ...k }));
const tall: Pose[] = KEYS.map((k) => ({ ...k, ...k.m }));

function sample(track: Pose[], p: number, out: Pose) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++;
  const t = Math.min(1, Math.max(0, (p - KEYS[i].at) / (KEYS[i + 1].at - KEYS[i].at)));
  const e = t * t * (3 - 2 * t);
  for (const f of FIELDS) out[f] = lerp(track[i][f], track[i + 1][f], e);
}

export class CameraRig {
  private pose: Pose = { ...wide[0] };
  private close: Pose = { ...wide[0] };
  private blend = 0;
  private last = 0;
  private look = new THREE.Vector3();
  /** Read by the effects pass. */
  focus = 14;
  x = 0;
  blur = 1;

  update(f: Frame) {
    const cam = f.camera;
    const p = this.pose;
    sample(f.compact ? tall : wide, f.beat, p);

    // product view: glide in on the chosen pizza, whatever the scroll position
    const chosen = PIZZAS.findIndex((x) => x.id === ui.get().pizza);
    if (chosen >= 0) this.last = chosen;
    this.blend = f.reduced ? (chosen >= 0 ? 1 : 0) : THREE.MathUtils.damp(this.blend, chosen >= 0 ? 1 : 0, 4.2, f.dt);
    if (this.blend < 0.0005) this.blend = 0;
    if (this.blend > 0) {
      const c = this.close;
      Object.assign(c, { x: menuX(this.last), y: 2.6, z: 0, az: -6, el: 30, dist: f.compact ? 22 : 12.6, ox: f.compact ? 0 : -0.19, oy: f.compact ? -0.24 : 0.02, blur: 1 });
      const b = this.blend;
      for (const k of FIELDS) p[k] = lerp(p[k], c[k], b);
    }

    const aspect = f.width / f.height;
    let dist = p.dist;
    if (!f.compact) dist *= Math.min(1.45, Math.max(1, 1.62 / aspect));
    // tablets are wider than phones, short phones have less room below the copy
    else dist *= Math.min(1.25, Math.max(0.74, 0.5 / aspect)) * (f.height < 700 ? 1.16 : 1);
    dist *= 1 + (1 - f.intro) * 0.1;

    const az = THREE.MathUtils.degToRad(p.az + f.mx * 2.6 + (1 - f.intro) * 6);
    const el = THREE.MathUtils.degToRad(p.el + f.my * 1.5);
    this.look.set(p.x, p.y, p.z);
    cam.position.set(p.x + Math.sin(az) * Math.cos(el) * dist, p.y + Math.sin(el) * dist, p.z + Math.cos(az) * Math.cos(el) * dist);
    if (!f.reduced) cam.position.y += Math.sin(f.t * 0.4) * 0.04;
    cam.setViewOffset(f.width, f.height, -p.ox * f.width, -p.oy * f.height, f.width, f.height);
    cam.lookAt(this.look);
    cam.updateMatrixWorld();
    this.focus = dist;
    this.x = p.x;
    this.blur = p.blur;
  }
}
