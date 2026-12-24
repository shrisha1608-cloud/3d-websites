import { memo, useContext, useEffect, useMemo, type ComponentType, type MutableRefObject } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from './bridge';
import { AiExploration } from './lab/AiExploration';
import { Challenges } from './arena/Challenges';
import { Creator } from './creator/Creator';
import { Experience } from './experience/Experience';
import { Foundation } from './foundation/Foundation';
import type { IslandProps } from './kit/bits';
import { useShared } from './kit/shared';
import { WorldContext } from './Landmark';
import { Origin } from './origin/Origin';
import { places } from './places';
import { Present } from './present/Present';

const OriginIsland = memo(function OriginIsland({ bridge }: IslandProps) {
  return <Origin q={useShared().q} bridge={bridge} />;
});

/** Indexed like `places` */
const ISLANDS: ComponentType<IslandProps>[] = [OriginIsland, Foundation, Creator, Experience, AiExploration, Challenges, Present];

/** One island: its invisible click target, and whatever has been built of it so far. */
export const IslandView = memo(function IslandView({ index, stage, bridge }: {
  index: number;
  stage: number;
  bridge: MutableRefObject<JourneyBridge>;
}) {
  const place = places[index];
  const Island = ISLANDS[index];
  return (
    <group position={place.position} rotation={[0, place.face, 0]}>
      <ClickTarget index={index} />
      {stage > 0 && <Island bridge={bridge} stage={stage} />}
    </group>
  );
});

/** A plain cone the size of the island, so pointing never has to test real terrain. */
function ClickTarget({ index }: { index: number }) {
  const world = useContext(WorldContext)!;
  const { radius } = places[index];
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(radius, 0.4, radius * 1.4, 24, 1);
    g.translate(0, -radius * 0.7 - 0.1, 0);
    return g;
  }, [radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh
      geometry={geo}
      visible={false}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!world.wasDragged() && world.activeStop !== index + 1) world.onIsland(index + 1);
      }}
    />
  );
}
