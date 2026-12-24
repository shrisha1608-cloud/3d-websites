import * as THREE from 'three';
import { lerp } from '@/lib/scrollState';
import type { Quality } from '@/lib/quality';
import type { Frame } from './stage';

interface Mood {
  at: number;
  key: number; keyColor: string;
  sky: number; env: number;
  air: string;
  haze: number;
}

/** Morning kitchen → oven dark → tasting-table evening → golden late light. */
const MOODS: Mood[] = [
  { at: 0, key: 3.7, keyColor: '#fff3e0', sky: 0.95, env: 0.62, air: '#f4ead8', haze: 0.012 },
  { at: 5.5, key: 3.7, keyColor: '#fff0da', sky: 0.9, env: 0.6, air: '#f1e2c8', haze: 0.012 },
  { at: 6.4, key: 2.6, keyColor: '#ffdcb4', sky: 0.6, env: 0.45, air: '#e3bd92', haze: 0.012 },
  { at: 7.0, key: 0.35, keyColor: '#ffa765', sky: 0.1, env: 0.1, air: '#2b1a11', haze: 0.02 },
  { at: 7.4, key: 0.2, keyColor: '#ff9a55', sky: 0.06, env: 0.07, air: '#1f120b', haze: 0.02 },
  { at: 8.0, key: 2.9, keyColor: '#ffe3c2', sky: 0.3, env: 0.36, air: '#2b1a11', haze: 0.018 },
  { at: 8.5, key: 3.1, keyColor: '#ffe3c2', sky: 0.3, env: 0.36, air: '#2b1a11', haze: 0.018 },
  { at: 9.0, key: 4.4, keyColor: '#ffeacb', sky: 0.3, env: 0.42, air: '#2b1a11', haze: 0.03 },
  { at: 9.5, key: 4.4, keyColor: '#ffeacb', sky: 0.3, env: 0.42, air: '#2b1a11', haze: 0.03 },
  { at: 10.0, key: 3.7, keyColor: '#fff0dc', sky: 0.9, env: 0.6, air: '#f1e2c8', haze: 0.012 },
  { at: 12.5, key: 3.7, keyColor: '#ffeed6', sky: 0.9, env: 0.6, air: '#f1e2c8', haze: 0.012 },
];

/** Softbox room rendered once into a reflection map: no HDR download needed. */
export function studioReflections(gl: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene();
  const panel = (w: number, h: number, x: number, y: number, z: number, color: string, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.background = new THREE.Color('#6e6055');
  panel(9, 8, -9, 6, -2, '#fff4e2', 8); // window, to the side
  panel(12, 4, -1, 7, -10, '#fff0da', 5); // soft strip behind the food: this is what makes sauce and oil glisten
  panel(12, 3, 2, 10, 2, '#fff0d8', 4); // overhead
  panel(6, 6, 10, 3, 2, '#ffe3c4', 1.6); // warm wall
  panel(14, 5, 0, 3, 11, '#f0dcc0', 0.9); // room behind the camera
  panel(24, 24, 0, -8, 0, '#75604a', 0.7); // wooden counter
  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(s, 0.035);
  pmrem.dispose();
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return target.texture;
}

export class Lighting {
  group = new THREE.Group();
  private key = new THREE.DirectionalLight('#ffe6c4', 3);
  private sky = new THREE.HemisphereLight('#fffdf8', '#d0bfa8', 1);
  readonly lamps: [THREE.PointLight, THREE.PointLight] = [new THREE.PointLight('#ffffff', 0), new THREE.PointLight('#ffffff', 0)];
  private a = new THREE.Color();
  private b = new THREE.Color();
  private air = new THREE.Color('#f4ead8');
  private fog = new THREE.FogExp2('#f4ead8', 0.012);

  constructor(q: Quality) {
    this.key.castShadow = q.shadow > 0;
    this.key.shadow.mapSize.set(q.shadow || 256, q.shadow || 256);
    this.key.shadow.radius = 5;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.03;
    const c = this.key.shadow.camera;
    c.left = -13;
    c.right = 13;
    c.top = 11;
    c.bottom = -11;
    c.near = 1;
    c.far = 42;
    this.group.add(this.key, this.key.target, this.sky, ...this.lamps);
  }

  update(f: Frame, scene: THREE.Scene, focusX: number) {
    this.lamps[0].intensity = this.lamps[1].intensity = 0;
    let i = 0;
    while (i < MOODS.length - 2 && f.beat > MOODS[i + 1].at) i++;
    const m = MOODS[i];
    const n = MOODS[i + 1];
    const t = Math.min(1, Math.max(0, (f.beat - m.at) / (n.at - m.at)));
    this.key.intensity = lerp(m.key, n.key, t);
    this.key.color.copy(this.a.set(m.keyColor)).lerp(this.b.set(n.keyColor), t);
    this.sky.intensity = lerp(m.sky, n.sky, t);
    scene.environmentIntensity = lerp(m.env, n.env, t);
    this.air.copy(this.a.set(m.air)).lerp(this.b.set(n.air), t);
    scene.background = this.air;
    this.fog.color.copy(this.air);
    this.fog.density = lerp(m.haze, n.haze, t);
    scene.fog = this.fog;

    // follow the action in whole shadow texels so edges never crawl
    const x = Math.round(focusX * 20) / 20;
    this.key.position.set(x - 12, 12, 3.6);
    this.key.target.position.set(x, 0, -0.5);
  }
}
