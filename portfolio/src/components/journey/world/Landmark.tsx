import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { groundHeight } from './layout';
import { places, type LandmarkPlace } from './places';

export interface WorldActions {
  hoveredId: string | null;
  highlighted: Set<string>;
  activeStop: number;
  focusId: string | null;
  onHover: (id: string | null) => void;
  onLandmark: (id: string) => void;
  onIsland: (stop: number) => void;
  /** True when the last press was a drag */
  wasDragged: () => boolean;
}
export const WorldContext = createContext<WorldActions | null>(null);

/* ---------- Clickable landmark ---------- */
const ringGeo = new THREE.RingGeometry(0.93, 1, 56);

export function Landmark({ id, children }: { id: string; children: ReactNode }) {
  const world = useContext(WorldContext)!;
  const { place, spot, index } = useMemo(() => {
    const i = places.findIndex((p) => p.landmarks.some((l) => l.id === id));
    return { place: places[i], index: i, spot: places[i].landmarks.find((l) => l.id === id) as LandmarkPlace };
  }, [id]);
  const body = useRef<THREE.Group>(null);
  const ring = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFD3A1',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    []
  );
  useEffect(() => () => ring.dispose(), [ring]);

  const here = world.activeStop === index + 1;
  const hot = here && (world.hoveredId === id || world.focusId === id);
  const marked = world.highlighted.has(id);

  useFrame((_, dt) => {
    const goal = hot ? 0.95 : marked ? 0.8 : here && !world.focusId ? 0.2 : 0;
    ring.opacity = THREE.MathUtils.damp(ring.opacity, goal, 7, dt);
    if (body.current) {
      const s = THREE.MathUtils.damp(body.current.scale.x, hot && !world.focusId ? 1.035 : 1, 9, dt);
      body.current.scale.setScalar(s);
    }
  });

  const y = groundHeight(index, spot.at[0], spot.at[2]);
  return (
    <group position={[spot.at[0], y, spot.at[2]]} userData={{ landmark: id, island: place.id }}>
      <group
        ref={body}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (here && e.pointerType === 'mouse') world.onHover(id);
        }}
        onPointerOut={() => world.onHover(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (world.wasDragged()) return;
          if (here) world.onLandmark(id);
          else world.onIsland(index + 1);
        }}
      >
        {children}
      </group>
      {spot.ring > 0 && (
        <mesh
          geometry={ringGeo}
          material={ring}
          position={[0, 0.16, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={spot.ring}
          raycast={() => null}
        />
      )}
    </group>
  );
}

/** An invisible box, so a landmark made of thin parts is easy to point at. */
export function HitArea({ size }: { size: [number, number, number] }) {
  return (
    <mesh visible={false} position={[0, size[1] / 2, 0]}>
      <boxGeometry args={size} />
    </mesh>
  );
}
