import { useRef, useState, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyBridge } from '../bridge';
import type { QualitySettings } from '../quality';
import { Cabin } from './Cabin';
import { Garden } from './Garden';
import { Ground } from './Ground';
import { OriginLandmarks } from './Landmarks';
import { Life } from './Life';
import { Planting } from './Planting';
import { Water } from './Water';

const at = new THREE.Vector3();

/** 01 The Origin: a cabin to study in, a school bell, books, a garden. */
export function Origin({ q, bridge }: { q: QualitySettings; bridge: MutableRefObject<JourneyBridge> }) {
  const root = useRef<THREE.Group>(null);
  const [near, setNear] = useState(true);
  useFrame(({ camera }) => {
    if (!root.current) return;
    const d = root.current.getWorldPosition(at).distanceTo(camera.position);
    const next = near ? d < 62 : d < 55;
    if (next !== near) setNear(next);
  });
  return (
    <group ref={root}>
      <Ground q={q} />
      <Planting q={q} near={near} />
      <Cabin />
      <OriginLandmarks />
      <Garden />
      <Water q={q} />
      <Life q={q} bridge={bridge} near={near} />
    </group>
  );
}
