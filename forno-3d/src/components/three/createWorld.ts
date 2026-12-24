import * as THREE from 'three';
import { phase, scrollState } from '@/lib/scrollState';
import type { Quality } from '@/lib/quality';
import type { Textures } from './textures';
import type { Actor, Frame, Kit } from './stage';
import { setGeometry, setMaterials } from './props';
import { toppingLibrary } from './toppings';
import { createHeroPizza } from './HeroPizza';
import { createAssembly } from './AssemblyPizza';
import { createKitchen } from './Kitchen';
import { createOven } from './Oven';
import { createLab } from './IngredientLab';
import { createMenuTable } from './MenuTable';
import { createDiningTable } from './DiningTable';
import { createAtmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { Lighting, studioReflections } from './Lighting';
import { Effects } from './Effects';

const INTRO_SECONDS = 1.8;

/** The whole kitchen. React owns its lifetime; `step` runs once per frame. */
export function createWorld(gl: THREE.WebGLRenderer, quality: Quality, tex: Textures) {
  const q = { ...quality };
  const light = new Lighting(q);
  const kit: Kit = { q, tex, lamps: light.lamps };
  const root = new THREE.Group();
  const geo = setGeometry();
  const set = setMaterials(tex);
  const lib = toppingLibrary(tex);
  const actors: Actor[] = [
    createKitchen(kit, geo, set),
    createHeroPizza(kit, lib),
    createLab(kit, lib, geo, set),
    createAssembly(kit, lib, geo, set),
    createOven(kit, set),
    createMenuTable(kit, lib, set),
    createDiningTable(kit, lib, geo, set),
  ];
  const air = createAtmosphere(kit);
  const rig = new CameraRig();
  const reflections = studioReflections(gl);
  const lens = q.effects ? new Effects(q) : null;
  actors.forEach((a) => root.add(a.group));
  root.add(air.group, light.group);
  if (!q.gloss) {
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshPhysicalMaterial) o.material.clearcoat = 0;
    });
  }

  const frame: Frame = { t: 0, dt: 0, beat: 0, mx: 0, my: 0, compact: false, reduced: false, intro: 0, camera: new THREE.PerspectiveCamera(), width: 1, height: 1 };
  let intro = 0;
  let heatNow = 0;
  let shadowAge = 0;
  let lastBeat = -1;

  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;

  return {
    root,
    /** Called by the frame governor when a device cannot keep up. */
    dropLens() {
      lens?.simplify();
    },
    dropShadows() {
      q.shadowEvery = 0; // the last shadow map stays: no shader rebuild
    },
    /**
     * Compile every shader and upload every texture before the curtain goes up, off the main
     * thread where the browser allows it, so no scene change ever has to wait for either.
     */
    async prepare(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number) {
      this.advance(scene, camera, width, height, 0);
      gl.setRenderTarget(lens?.buffer ?? null);
      const compiled = gl.compileAsync(scene, camera);
      gl.setRenderTarget(null);
      await compiled;
      // shadow and instancing variants only exist once drawn: draw everything once, tiny, behind the poster
      const parked: Array<[THREE.Object3D, boolean, boolean]> = [];
      root.traverse((o) => {
        parked.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      gl.shadowMap.needsUpdate = true;
      gl.setScissorTest(true);
      gl.setScissor(0, 0, 2, 2);
      this.draw(scene, camera);
      gl.setScissorTest(false);
      parked.forEach(([o, seen, culled]) => {
        o.visible = seen;
        o.frustumCulled = culled;
      });
      gl.shadowMap.needsUpdate = true;
      for (const t of Object.values(tex)) {
        if (!t.image) continue;
        gl.initTexture(t);
        await new Promise((done) => window.setTimeout(done, 0));
      }
    },
    advance(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number, rawDt: number) {
      const dt = Math.min(rawDt, 0.1);
      const s = scrollState;
      const f = frame;
      f.dt = dt;
      f.t += dt;
      f.camera = camera;
      f.width = width;
      f.height = height;
      f.compact = s.compact;
      f.reduced = s.reduced;
      if (s.reduced) {
        // no travelling: hold on one finished composition per section
        s.smooth = Math.floor(s.beat + 0.35) + 0.45;
        intro = 1;
      } else {
        s.smooth = Math.abs(s.beat - s.smooth) > 3.5 ? s.beat : THREE.MathUtils.damp(s.smooth, s.beat, 10, dt);
        // skip the opening move if the page loads part-way down
        intro = s.beat > 0.4 ? 1 : Math.min(1, intro + dt / INTRO_SECONDS);
      }
      f.beat = s.smooth;
      f.intro = 1 - Math.pow(1 - intro, 3);
      f.mx = s.reduced || s.compact ? 0 : THREE.MathUtils.damp(f.mx, s.mouse.x, 3.2, dt);
      f.my = s.reduced || s.compact ? 0 : THREE.MathUtils.damp(f.my, s.mouse.y, 3.2, dt);

      if (scene.environment !== reflections) scene.environment = reflections;
      rig.update(f);
      light.update(f, scene, rig.x);
      for (const a of actors) a.update(f);
      air.update(f);

      const heat = s.reduced ? 0 : phase(f.beat, 6.8, 7.1) * (1 - 0.75 * phase(f.beat, 7.5, 8.1)) * (1 - phase(f.beat, 8.4, 8.8));
      // shadows follow the scroll exactly, and tick over slowly when only idle motion is left
      shadowAge += 1;
      const moving = Math.abs(f.beat - lastBeat) > 0.0004;
      lastBeat = f.beat;
      if (q.shadowEvery && (moving ? shadowAge >= Math.min(2, q.shadowEvery) : shadowAge >= q.shadowEvery)) {
        gl.shadowMap.needsUpdate = true;
        shadowAge = 0;
      }
      heatNow = heat;
    },
    draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
      if (lens) lens.render(gl, scene, camera, rig.focus, rig.blur, heatNow, frame.t);
      else gl.render(scene, camera);
    },
    dispose() {
      lens?.dispose();
      reflections.dispose();
      const seen = new Set<{ dispose: () => void }>();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          seen.add(o.geometry);
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => seen.add(m));
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      seen.forEach((d) => d.dispose());
    },
  };
}
export type World = ReturnType<typeof createWorld>;
