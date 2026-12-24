import { useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { worldTime } from '../clock';
import { Batch, Parts } from '../kit/Batch';
import { surfaceMaterial, woodMaterial } from '../kit/materials';
import { seeded } from '../kit/random';
import { pageTexture } from '../kit/textures';
import { HitArea, Landmark, WorldContext } from '../Landmark';

function useKit() {
  const kit = useMemo(
    () => ({
      box: new THREE.BoxGeometry(),
      block: new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
      wood: woodMaterial(0.35),
      cloth: woodMaterial(0),
      tile: surfaceMaterial({ dark: '#8f8f8f', base: '#d6d6d6', light: '#ffffff', scale: [1.1, 0.7, 1.1], bump: 0.55, roughness: 0.78 }),
      stone: surfaceMaterial({ dark: '#5b554c', base: '#a29380', light: '#c4b396', scale: [0.9, 0.9, 0.9], moss: 0.3, bump: 1 }),
      brass: new THREE.MeshStandardMaterial({ color: '#d29a4c', roughness: 0.27, metalness: 0.92, side: THREE.DoubleSide }),
      iron: new THREE.MeshStandardMaterial({ color: '#2f3434', roughness: 0.6, metalness: 0.6 }),
    }),
    []
  );
  useEffect(() => () => Object.values(kit).forEach((x) => x.dispose()), [kit]);
  return kit;
}

/** School bell under a small shingled roof, with the topper's medal on the post. */
function Bell() {
  const kit = useKit();
  const world = useContext(WorldContext)!;
  const swing = useRef<THREE.Group>(null);
  const medal = useRef<THREE.Group>(null);
  const state = useRef({ angle: 0, speed: 0, last: worldTime.value, rung: false }).current;
  const lit = world.activeStop === 1 && (world.hoveredId === 'origin-topper' || world.focusId === 'origin-topper');

  const parts = useMemo(() => {
    const r = seeded(6);
    const wood = new Parts();
    const roof = new Parts();
    const stone = new Parts();
    [-0.82, 0.82].forEach((x) => {
      wood.add([x, 1.62, 0], [0.19, 3, 0.19], [0, 0, 0], '#8a6440');
      [-1, 1].forEach((s) => wood.add([x, 0.62, s * 0.3], [0.1, 0.92, 0.1], [s * -0.62, 0, 0], '#7a5636'));
      wood.add([x * 0.72, 2.72, 0], [0.09, 0.62, 0.09], [0, 0, Math.sign(x) * -0.78], '#7a5636');
      stone.add([x, 0.1, 0], [0.62, 0.36, 0.78], [0, x * 0.2, 0]);
    });
    wood.add([0, 3.02, 0], [2.15, 0.17, 0.19], [0, 0, 0], '#8a6440');
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 9) * 6.283;
      stone.add([Math.cos(a) * 0.62, 0.03, Math.sin(a) * 0.5], [0.4, 0.14, 0.34], [0, -a, 0], '#ffffff', r.range(0.8, 1.1));
    }
    [1, -1].forEach((dir) => {
      wood.add([0, 3.32, dir * 0.27], [2.3, 0.045, 0.72], [dir * 0.72, 0, 0], '#5c4029');
      for (let j = 0; j < 4; j += 1) {
        for (let x = -1.2 + (j % 2) * 0.1; x < 1.18; ) {
          const w = Math.min(r.range(0.2, 0.28), 1.22 - x);
          const s = 0.72 - j * 0.19;
          roof.add([x + w / 2, 3.62 - Math.sin(0.72) * s + 0.04, dir * Math.cos(0.72) * s], [w - 0.012, 0.04, 0.27], [dir * 0.62, r.range(-0.04, 0.04), 0], r.pick(['#7d9a9b', '#8aa29c', '#6d8a8f', '#929c8a']), r.range(0.8, 1.12));
          x += w;
        }
      }
    });
    roof.add([0, 3.65, 0], [2.42, 0.08, 0.18], [0, 0, 0], '#6d8a8f');
    return { wood, roof, stone };
  }, []);

  const bell = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0.02, 0], [0.13, -0.01], [0.2, -0.06], [0.245, -0.18], [0.27, -0.36], [0.32, -0.52], [0.42, -0.65], [0.46, -0.7], [0.45, -0.73], [0.4, -0.7], [0.29, -0.52], [0.24, -0.3], [0.1, -0.08]].map(
          ([x, y]) => new THREE.Vector2(x, y)
        ),
        36
      ),
    []
  );
  useEffect(() => () => bell.dispose(), [bell]);

  useFrame(() => {
    const dt = Math.min(0.05, worldTime.value - state.last);
    state.last = worldTime.value;
    // A push when it is first pointed at, then it swings down like a real pendulum.
    if (lit && !state.rung) state.speed += 3.1;
    state.rung = lit;
    const breeze = Math.sin(worldTime.value * 1.3) * 0.05;
    state.speed += (-(state.angle - breeze) * 15 - state.speed * 0.55) * dt;
    state.angle += state.speed * dt;
    if (swing.current) swing.current.rotation.x = state.angle;
    if (medal.current) medal.current.rotation.z = Math.sin(worldTime.value * 1.7) * 0.07;
  });

  return (
    <Landmark id="origin-topper">
      <HitArea size={[2.3, 3.8, 1.6]} />
      <group rotation={[0, -0.34, 0]}>
        <Batch parts={parts.wood} geometry={kit.box} material={kit.wood} />
        <Batch parts={parts.roof} geometry={kit.box} material={kit.tile} />
        <Batch parts={parts.stone} geometry={kit.block} material={kit.stone} />
        <group ref={swing} position={[0, 2.92, 0]}>
          <mesh material={kit.iron} position={[0, -0.06, 0]} castShadow>
            <boxGeometry args={[0.5, 0.09, 0.12]} />
          </mesh>
          <mesh geometry={bell} material={kit.brass} position={[0, -0.1, 0]} scale={1.22} castShadow />
          <mesh material={kit.iron} position={[0, -0.92, 0]}>
            <sphereGeometry args={[0.1, 14, 10]} />
          </mesh>
          <mesh position={[0, -1.42, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.95, 6]} />
            <meshStandardMaterial color="#c9b189" roughness={1} />
          </mesh>
        </group>
        {/* medal */}
        <group ref={medal} position={[0.82, 2.2, 0.15]}>
          {[-0.1, 0.1].map((x) => (
            <mesh key={x} position={[x * 0.62, -0.2, 0]} rotation={[0, 0, x * -2.6]} castShadow>
              <boxGeometry args={[0.13, 0.46, 0.018]} />
              <meshStandardMaterial color={x < 0 ? '#2f7a72' : '#cf6e47'} roughness={0.9} />
            </mesh>
          ))}
          <group position={[0, -0.56, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={kit.brass} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.05, 36]} />
            </mesh>
            <mesh material={kit.brass} position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.205, 0.022, 8, 36]} />
            </mesh>
            <mesh material={kit.brass} position={[0, 0.035, 0]}>
              <cylinderGeometry args={[0.12, 0.13, 0.04, 5]} />
            </mesh>
          </group>
        </group>
      </group>
    </Landmark>
  );
}

const CLOTH = ['#a8472f', '#2f6a63', '#d0a04c', '#3c4d5a', '#8c5a33', '#c67a52', '#54683c'];

/** Reading table outdoors: stacked books, a slanted stand with an open one. */
function Books() {
  const kit = useKit();
  const page = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => {
    const r = seeded(31);
    const wood = new Parts();
    const cover = new Parts();
    const paper = new Parts();
    const stone = new Parts();
    // table
    for (let k = 0; k < 5; k += 1) wood.add([0, 0.86, -0.5 + k * 0.255], [2.75, 0.09, 0.245], [0, 0, 0], '#a57c52', r.range(0.85, 1.1));
    [-1.1, 1.1].forEach((x) => {
      [-0.36, 0.36].forEach((z) => wood.add([x, 0.42, z], [0.13, 0.86, 0.13], [z * 0.25, 0, x * -0.08], '#7a5636'));
      wood.add([x, 0.3, 0], [0.08, 0.1, 0.74], [0, 0, 0], '#7a5636');
      stone.add([x, 0, 0], [0.42, 0.14, 1.2], [0, x * 0.1, 0]);
    });
    wood.add([0, 0.3, 0], [2.1, 0.09, 0.09], [0, 0, 0], '#7a5636');
    // bench
    wood.add([-0.1, 0.42, 1.12], [2, 0.08, 0.36], [0, 0.05, 0], '#a57c52');
    [-0.8, 0.6].forEach((x) => wood.add([x, 0.2, 1.12], [0.1, 0.42, 0.3], [0, 0.05, 0], '#7a5636'));

    const book = (x: number, y: number, z: number, w: number, h: number, d: number, turn: number, c: string) => {
      cover.add([x, y + 0.012, z], [w, 0.024, d], [0, turn, 0], c);
      cover.add([x, y + h - 0.012, z], [w, 0.024, d], [0, turn, 0], c);
      cover.add([x - (Math.cos(turn) * w) / 2, y + h / 2, z + (Math.sin(turn) * w) / 2], [0.026, h, d], [0, turn, 0], c, 0.85);
      paper.add([x + 0.012, y + h / 2, z], [w - 0.05, h - 0.045, d - 0.05], [0, turn, 0], '#eadfc4');
    };
    let y = 0.905;
    [0, 1, 2, 3, 4].forEach((i) => {
      const h = r.range(0.13, 0.2);
      book(-0.88 + r.range(-0.03, 0.03), y, -0.05, 0.82 - i * 0.045, h, 0.6 - i * 0.03, r.range(-0.35, 0.35), CLOTH[i]);
      y += h;
    });
    y = 0.905;
    [5, 6].forEach((i) => {
      const h = r.range(0.12, 0.16);
      book(1.02, y, 0.28, 0.55, h, 0.42, r.range(-0.5, 0.5), CLOTH[i]);
      y += h;
    });
    // books left on the bench and in the grass
    book(-0.55, 0.465, 1.12, 0.5, 0.11, 0.34, 0.4, CLOTH[2]);
    book(1.35, 0.02, 1.0, 0.56, 0.13, 0.4, -0.5, CLOTH[0]);
    // reading stand
    wood.add([0.22, 1.18, -0.14], [1.3, 0.05, 0.86], [0.62, 0, 0], '#8a6440');
    wood.add([0.22, 0.98, 0.22], [1.3, 0.09, 0.07], [0.62, 0, 0], '#8a6440');
    wood.add([0.22, 1.08, -0.3], [0.08, 0.42, 0.08], [0, 0, 0], '#7a5636');
    cover.add([0.22, 1.215, -0.12], [1.2, 0.03, 0.78], [0.62, 0, 0], CLOTH[1]);
    return { wood, cover, paper, stone };
  }, []);

  // Two pages that bow up from the spine, and one that lifts in the wind.
  const [left, right, loose] = useMemo(() => {
    const make = (dir: 1 | -1) => {
      const g = new THREE.PlaneGeometry(0.56, 0.72, 14, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const k = (p.getX(i) + 0.28) / 0.56;
        const d = dir > 0 ? k : 1 - k;
        p.setX(i, dir * d * 0.56);
        p.setZ(i, Math.sin(Math.min(1, d * 1.15) * Math.PI) * 0.085 + 0.03);
      }
      g.computeVertexNormals();
      return g;
    };
    return [make(-1), make(1), make(1)];
  }, []);
  useEffect(() => () => [left, right, loose].forEach((g) => g.dispose()), [left, right, loose]);

  useFrame(() => {
    if (!page.current) return;
    const t = worldTime.value;
    const gust = Math.max(0, Math.sin(t * 0.55) * 0.6 + Math.sin(t * 1.37) * 0.4 - 0.1);
    page.current.rotation.y = -gust * 1.15 - Math.sin(t * 7) * 0.05 * gust;
  });

  const paper = <meshStandardMaterial map={pageTexture()} roughness={0.95} side={THREE.DoubleSide} />;
  return (
    <Landmark id="origin-curiosity">
      <HitArea size={[3.1, 2.2, 2]} />
      <group rotation={[0, 0.3, 0]}>
        <Batch parts={parts.wood} geometry={kit.box} material={kit.wood} />
        <Batch parts={parts.stone} geometry={kit.block} material={kit.stone} />
        <Batch parts={parts.cover} geometry={kit.box} material={kit.cloth} />
        <Batch parts={parts.paper} geometry={kit.box} material={kit.cloth} />
        <group position={[0.22, 1.24, -0.11]} rotation={[0.62 - Math.PI / 2, 0, 0]}>
          <mesh geometry={left} castShadow receiveShadow>{paper}</mesh>
          <mesh geometry={right} castShadow receiveShadow>{paper}</mesh>
          <mesh ref={page} geometry={loose} position={[0, 0, 0.008]} castShadow>{paper}</mesh>
        </group>
      </group>
    </Landmark>
  );
}

export function OriginLandmarks() {
  return (
    <>
      <Bell />
      <Books />
    </>
  );
}
