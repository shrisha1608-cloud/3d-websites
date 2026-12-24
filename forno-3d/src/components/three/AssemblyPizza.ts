import * as THREE from 'three';
import { BEAT, clamp01, lerp, phase, span } from '@/lib/scrollState';
import { mulberry32 } from '@/lib/random';
import { innerHeight, pizzaGeometry, PIZZA_R, tornGeometry } from './pizzaGeometry';
import { livingMaterials } from './pizzaMaterials';
import { shapeOf, type ToppingLibrary } from './toppings';
import { cheeseSpots, toppingSpots, type Spot } from './layout';
import { lathe, roundBoard, type SetGeometry, type SetMaterials } from './props';
import { STATION, type Actor, type Frame, type Kit } from './stage';

/** Stage timing, in beats. One table, so scene and copy stay in step. */
export const CUES = {
  ballDrop: [1.66, 1.95],
  press: [2.02, 2.24],
  stretch: [2.2, 2.46],
  sauce: [2.84, 3.42],
  cheese: [3.78, 4.42],
  toppings: [4.76, 5.44],
  oil: [5.84, 6.4],
  lift: [6.52, 6.68],
  travel: [6.6, 7.02],
  enter: [7.02, 7.15],
  bake: [7.1, 7.38],
  exit: [7.4, 7.66],
} as const;

export const OVEN_FLOOR_Z = -9.4;
const BOARD_Z = 0.6;

const bounceOut = (t: number) => {
  if (t < 0.62) return (t / 0.62) ** 2;
  if (t < 0.86) return 1 - 0.09 * (1 - ((t - 0.74) / 0.12) ** 2);
  return 1 - 0.02 * (1 - ((t - 0.93) / 0.07) ** 2);
};

/** Spoon position along the sauce spiral, matching the mask baked in bake_textures.py */
function spiral(t: number): [number, number] {
  const r = Math.sqrt(t) * PIZZA_R * 0.78;
  const a = -t * Math.PI * 2 * 3.4;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export function createAssembly(kit: Kit, lib: ToppingLibrary, geo: SetGeometry, set: SetMaterials): Actor {
  const { q, tex } = kit;
  const mats = livingMaterials(tex);
  const group = new THREE.Group();
  const pizza = new THREE.Group();
  group.add(pizza);
  const rnd = mulberry32(77);

  const dough = new THREE.Mesh(pizzaGeometry(q.ring, q.rows, undefined, true), mats.list);
  dough.castShadow = dough.receiveShadow = true;
  dough.frustumCulled = false;
  const morph = dough.morphTargetInfluences ?? [];
  pizza.add(dough);
  /** Top of the sauce, before and after baking. */
  const top = (x: number, z: number) => innerHeight(x, z) + 0.05;

  /* torn mozzarella */
  const curd = new THREE.MeshStandardMaterial({ color: '#f7ecd3', roughness: 0.38, normalMap: tex.dough_n, normalScale: new THREE.Vector2(0.35, 0.35), emissive: '#8a5a24', emissiveIntensity: 0.09 });
  const torn = [tornGeometry(1), tornGeometry(4.2), tornGeometry(8.7)];
  const curds = cheeseSpots('house').map(([x, z, r], i, all) => {
    const m = new THREE.Mesh(torn[i % 3], curd);
    m.castShadow = m.receiveShadow = true;
    pizza.add(m);
    return { m, x, z, r: r * 0.86, yaw: rnd() * 6, dx: (rnd() - 0.5) * 2.4, dz: (rnd() - 0.5) * 2.4, spin: 2 + rnd() * 4, lag: i / all.length };
  });

  /* pepperoni + basil */
  const drops: Array<{ m: THREE.Mesh; s: Spot; kind: 'pepperoni' | 'basil'; lag: number; oil: THREE.Mesh | null; ax: number; az: number; spin: number }> = [];
  const puddles = lib.pool.clone();
  for (const [kind, spots] of toppingSpots('house')) {
    if (kind !== 'pepperoni' && kind !== 'basil') continue;
    spots.forEach((s, i) => {
      const shape = shapeOf(i, 3);
      const m = new THREE.Mesh(kind === 'pepperoni' ? lib.curling[shape] : lib.geo.basil[shape], lib.mat[kind]);
      m.castShadow = m.receiveShadow = true;
      let oil: THREE.Mesh | null = null;
      if (kind === 'pepperoni' && shape === 1) {
        oil = new THREE.Mesh(lib.puddle, puddles);
        oil.position.set(s.x, s.y + 0.035, s.z);
        oil.scale.setScalar(s.s);
        oil.renderOrder = 1;
        pizza.add(oil);
      }
      pizza.add(m);
      const a = rnd() * Math.PI * 2;
      drops.push({ m, s, kind, oil, lag: kind === 'pepperoni' ? (i / spots.length) * 0.42 : 0.42 + (i / spots.length) * 0.3, ax: Math.cos(a), az: Math.sin(a), spin: (rnd() > 0.5 ? 1 : -1) * (5 + rnd() * 6) });
    });
  }

  /* olive oil: beads that appear where the ribbon has passed */
  const beadCount = 64;
  const beadMat = new THREE.MeshPhysicalMaterial({ color: '#c98508', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.6, emissive: '#7a4600', emissiveIntensity: 0.15 });
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), beadMat, beadCount);
  beads.frustumCulled = false;
  pizza.add(beads);
  const beadSeeds = Array.from({ length: beadCount }, (_, i) => {
    const t = (i + 0.5) / beadCount;
    const [x, z] = spiral(t * 0.96);
    const jx = x + (rnd() - 0.5) * 0.34;
    const jz = z + (rnd() - 0.5) * 0.34;
    return { t, x: jx, z: jz, y: top(jx, jz) + 0.03, r: 0.025 + rnd() * rnd() * 0.075, k: 0.8 + rnd() * 0.7 };
  });
  const o = new THREE.Object3D();
  let beadState = -1;

  /* the cruet and its ribbon */
  const cruet = new THREE.Group();
  const bottle = new THREE.Mesh(geo.bottle, set.glass);
  const liquid = new THREE.Mesh(geo.liquid, set.oil);
  liquid.castShadow = true;
  bottle.renderOrder = 2;
  cruet.add(liquid, bottle);
  cruet.scale.setScalar(0.85);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 1, 10).translate(0, -0.5, 0), beadMat);
  group.add(cruet, ribbon);

  /* the ladle that spreads the sauce */
  const ladle = new THREE.Group();
  const cup = new THREE.Mesh(lathe([[0, 0], [0.34, 0.03], [0.55, 0.18], [0.62, 0.42], [0.58, 0.42], [0.5, 0.2], [0.3, 0.08], [0, 0.06]], 36), set.steel);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.56, 32).rotateX(-Math.PI / 2).translate(0, 0.33, 0), new THREE.MeshStandardMaterial({ map: tex.sauce, normalMap: tex.sauce_n, roughness: 0.32 }));
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 5, 12).translate(0, 2.5, 0), set.steel);
  handle.position.set(0.56, 0.36, 0);
  handle.rotation.set(0.12, 0, -0.62);
  [cup, handle].forEach((m) => (m.castShadow = true));
  ladle.add(cup, fill, handle);
  group.add(ladle);

  /* the peel that carries it to the fire */
  const peel = new THREE.Group();
  const blade = new THREE.Mesh(roundBoard(3.0, 0.1), set.board);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 14, 14).rotateX(Math.PI / 2).translate(0, 0.05, 9.6), set.board);
  [blade, shaft].forEach((m) => (m.castShadow = m.receiveShadow = true));
  peel.add(blade, shaft);
  group.add(peel);

  /* contact shadow on the hearth, where the fire casts none of its own */
  const grounded = { value: 0 };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 8.4).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uA: grounded },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float d = length(vUv - vec2(0.52, 0.47)) * 2.0; gl_FragColor = vec4(0.03, 0.012, 0.005, smoothstep(0.95, 0.55, d) * uA); }',
    }),
  );
  group.add(ground);

  /* where it lands afterwards */
  const landing = new THREE.Mesh(roundBoard(3.35, 0.24), set.darkBoard);
  landing.position.set(STATION.oven, 0, BOARD_Z);
  landing.castShadow = landing.receiveShadow = true;
  group.add(landing);

  return {
    group,
    update(f: Frame) {
      const p = f.beat;
      group.visible = p > BEAT.craft + 0.45 && p < BEAT.menu + 0.05;
      if (!group.visible) return;

      /* --- ball → puck → base → (bake) crust --- */
      const fall = bounceOut(span(p, ...CUES.ballDrop));
      const press = phase(p, ...CUES.press);
      const stretch = phase(p, ...CUES.stretch);
      const bake = phase(p, ...CUES.bake);
      morph[2] = 1 - press;
      morph[1] = press * (1 - stretch);
      morph[0] = stretch * (1 - bake);
      const squash = Math.sin(clamp01((span(p, ...CUES.ballDrop) - 0.6) / 0.4) * Math.PI) * 0.16;
      const wobble = Math.sin(stretch * Math.PI) * 0.07;
      dough.scale.set(1 + squash * 0.6 + wobble, 1 - squash, 1 + squash * 0.6 - wobble);
      mats.u.uBake.value = bake;
      mats.u.uFlat.value = stretch;

      /* --- sauce --- */
      const s = span(p, ...CUES.sauce);
      const spread = clamp01((s - 0.12) / 0.8);
      mats.u.uSauce.value = spread * spread * 0.35 + spread * 0.65;
      ladle.visible = s > 0 && s < 1;
      if (ladle.visible) {
        const [x, z] = spiral(clamp01(spread * 1.0));
        const up = (1 - phase(s, 0, 0.12)) * 5 + phase(s, 0.9, 1) * 6;
        ladle.position.set(x, 0.24 + up, z);
        ladle.rotation.set(Math.sin(s * 40) * 0.03, 0.5, 0.1);
        fill.position.y = -spread * 0.2;
      }

      /* --- mozzarella: each piece has its own path, then softens in the heat --- */
      const melt = phase(p, CUES.bake[0] - 0.02, CUES.bake[1] - 0.06);
      mats.u.uMelt.value = melt;
      const c = span(p, ...CUES.cheese);
      for (const k of curds) {
        const l = clamp01((c - k.lag * 0.62) / 0.38);
        k.m.visible = l > 0.001 && melt < 0.8;
        if (!k.m.visible) continue;
        const d = bounceOut(l);
        const air = 1 - d;
        const land = Math.sin(clamp01((l - 0.6) / 0.3) * Math.PI) * 0.22;
        const flat = lerp(0.36, 0.08, melt) * (1 - land);
        const wide = k.r * (1 + melt * 0.5 + land * 0.4);
        k.m.position.set(k.x + k.dx * air, top(k.x, k.z) + k.r * flat * 0.55 + air * 7 - melt * 0.16, k.z + k.dz * air);
        k.m.rotation.set(air * k.spin, k.yaw + air * k.spin * 0.6, air * k.spin * 0.7);
        k.m.scale.set(wide, k.r * lerp(flat, 0.85, Math.min(1, air * 3)), wide);
      }

      /* --- pepperoni tumbles, basil drifts --- */
      const tt = span(p, ...CUES.toppings);
      puddles.opacity = 0.5 * phase(bake, 0.4, 1);
      for (const d of drops) {
        const l = clamp01((tt - d.lag) / 0.28);
        d.m.visible = l > 0.001;
        if (!d.m.visible) {
          if (d.oil) d.oil.visible = false;
          continue;
        }
        const { s: spot, m } = d;
        const rest = spot.y + (1 - melt) * 0.13; // perched on the curds until they soften
        if (d.kind === 'pepperoni') {
          const e = bounceOut(l);
          const air = 1 - e;
          m.position.set(spot.x + d.ax * air * 3.2, rest + air * 6.5, spot.z + d.az * air * 3.2);
          m.rotation.set(spot.tiltX + air * d.spin, spot.yaw + air * 2, spot.tiltZ + air * d.spin * 0.4);
        } else {
          const e = 1 - Math.pow(1 - l, 1.7);
          const air = 1 - e;
          const sway = Math.sin(l * 9 + d.spin) * 0.9 * air;
          m.position.set(spot.x + d.az * sway, rest + air * 6, spot.z + d.ax * sway);
          m.rotation.set(spot.tiltX + sway * 0.8, spot.yaw + air * 2.4, spot.tiltZ + Math.cos(l * 9 + d.spin) * air * 0.9);
        }
        m.scale.setScalar(spot.s * (d.kind === 'basil' ? 1.12 - bake * 0.12 : 1));
        // heat curls each slice into a cup, some sooner than others
        if (m.morphTargetInfluences) m.morphTargetInfluences[0] = 1 - phase(p, CUES.bake[0] + 0.03 + d.lag * 0.14, CUES.bake[1] - 0.06 + d.lag * 0.14);
        if (d.oil) d.oil.visible = bake > 0.35;
      }

      /* --- olive oil --- */
      const oil = span(p, ...CUES.oil);
      const pour = clamp01((oil - 0.16) / 0.68);
      const pouring = oil > 0.12 && oil < 0.88;
      mats.u.uOil.value = pour;
      beads.visible = pour > 0.001 && bake < 0.98;
      beadMat.opacity = 0.6 * (1 - bake);
      if (beads.visible && Math.abs(pour - beadState) > 0.0005) {
        beadState = pour;
        beadSeeds.forEach((b, i) => {
          const g = clamp01((pour - b.t) / 0.07);
          const r = b.r * (g < 1 ? g * (2 - g) : 1);
          o.position.set(b.x, b.y, b.z);
          o.scale.set(r * b.k + 1e-4, r * 0.32 + 1e-4, r / b.k + 1e-4);
          o.rotation.set(0, b.t * 20, 0);
          o.updateMatrix();
          beads.setMatrixAt(i, o.matrix);
        });
        beads.instanceMatrix.needsUpdate = true;
      }
      cruet.visible = oil > 0 && oil < 1;
      ribbon.visible = pouring;
      if (cruet.visible) {
        const [x, z] = spiral(pour * 0.96);
        const inn = phase(oil, 0, 0.16);
        const out = phase(oil, 0.86, 1);
        const away = 1 - inn + out;
        const tip = 2.05 * inn * (1 - out);
        cruet.rotation.set(0, 0.4, tip);
        // keep the spout exactly above the point being dressed
        const spout = 2.86 * 0.85;
        const sx = -Math.sin(tip) * spout;
        const sy = Math.cos(tip) * spout;
        const hx = x + away * 5;
        const hy = 2.5 + away * 4;
        cruet.position.set(hx - sx * Math.cos(0.4), hy - sy, z + sx * Math.sin(0.4));
        ribbon.position.set(x, 2.5, z);
        ribbon.scale.set(1, 2.5 - top(x, z), 1);
        ribbon.rotation.z = Math.sin(f.t * 9) * 0.006;
      }

      /* --- the journey: counter → oven → board --- */
      const lift = phase(p, ...CUES.lift);
      const travel = phase(p, ...CUES.travel);
      const enter = phase(p, ...CUES.enter);
      const exit = phase(p, ...CUES.exit);
      const x = lerp(STATION.prep, STATION.oven, travel);
      const z = lerp(lerp(0, 2.4, travel), OVEN_FLOOR_Z, enter);
      const inOven = enter * (1 - exit);
      const setDown = phase(p, CUES.exit[1] - 0.03, CUES.exit[1] + 0.06);
      // slides off the peel, bakes on the stone, comes back out
      const resting = phase(p, 7.12, 7.18) * (1 - phase(p, 7.34, 7.4));
      const base = lerp(lift * 0.32, 0.22 - resting * 0.19, inOven);
      ground.visible = inOven > 0.02;
      ground.position.set(STATION.oven, 0.035, lerp(z, BOARD_Z, exit));
      grounded.value = inOven * (0.45 + 0.4 * resting);
      const dropIn = phase(p, ...CUES.ballDrop) >= 1 ? 0 : (1 - fall) * 7;
      pizza.position.set(x, dropIn + lerp(base, 0.24, setDown) + Math.sin(travel * Math.PI) * 0.35, lerp(z, BOARD_Z, exit));
      pizza.rotation.y = stretch * 0.9 + (p - 2) * 0.22 + bake * 2.2 + phase(p, 7.6, 8.6) * 1.2;
      pizza.rotation.z = Math.sin(travel * Math.PI) * -0.045;

      const peelIn = phase(p, 6.46, 6.58);
      peel.visible = peelIn > 0.001 && setDown < 1;
      peel.position.set(x, pizza.position.y - 0.12 + resting * 0.1, lerp(z, BOARD_Z, exit) + (1 - peelIn) * 12 + resting * 12 + setDown * 14);
      landing.visible = p > 6.4;
    },
  };
}
