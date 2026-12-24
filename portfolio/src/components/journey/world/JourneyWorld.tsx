import { startTransition, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor, SoftShadows } from '@react-three/drei';
import { Clouds, installHeightFog, SkyLight, Sun } from './Atmosphere';
import type { JourneyBridge } from './bridge';
import { CameraRig } from './CameraRig';
import { worldTime } from './clock';
import { Effects } from './Effects';
import { IslandView } from './Islands';
import { WorldContext, type WorldActions } from './Landmark';
import { LightPool } from './kit/lights';
import { SharedKit } from './kit/shared';
import { Pathway } from './Pathway';
import { places, progressToStop } from './places';
import { QUALITY, type Quality } from './quality';
import { HAZE, Sky } from './Sky';

export interface JourneyWorldProps {
  bridge: MutableRefObject<JourneyBridge>;
  /** False while the section is off screen or the tab is hidden */
  running: boolean;
  reducedMotion: boolean;
  quality: Quality;
  activeStop: number;
  focusId: string | null;
  hoveredId: string | null;
  highlighted: Set<string>;
  onHover: (id: string | null) => void;
  onLandmark: (id: string) => void;
  onIsland: (stop: number) => void;
  /** 0 to 1 while islands are being built */
  onProgress: (done: number) => void;
  onFail: () => void;
  /** The frame rate has stayed too low */
  onSlow: () => void;
  onStats?: (text: string) => void;
}

/** Falls back to the 2D version if the GPU gives up and does not come back. */
function ContextGuard({ onFail }: { onFail: () => void }) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    let timer = 0;
    const lost = (e: Event) => {
      e.preventDefault();
      timer = window.setTimeout(onFail, 3000);
    };
    const restored = () => window.clearTimeout(timer);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [canvas, onFail]);
  return null;
}

/** Waits its turn, so the sky, the shared shapes and the first island are not all made in one go. */
function After({ ms, children }: { ms: number; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => startTransition(() => setReady(true)), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return ready ? children : null;
}

/** Each island is built in three steps: land, buildings, plants and life. */
const STEPS = 3;
const TOTAL = places.length * STEPS;

/**
 * Builds the islands progressively, starting with the one in view, so the
 * page stays responsive and the visitor sees the world immediately instead
 * of waiting for all 7 islands and redundant shader compiles.
 */
function Islands({ bridge, onProgress }: { bridge: MutableRefObject<JourneyBridge>; onProgress: (done: number) => void }) {
  const [step, setStep] = useState(0);
  const order = useMemo(() => {
    const here = progressToStop(bridge.current.progress) - 1;
    return places.map((_, i) => i).sort((a, b) => Math.abs(a - here) - Math.abs(b - here));
  }, [bridge]);

  useEffect(() => {
    // Report ready as soon as the visible starting island is built (first 3 steps).
    // Remaining islands stream quietly in the background without blocking the user
    // or triggering 8x overlapping gl.compileAsync stalls on Windows ANGLE/D3D11.
    if (step >= STEPS) {
      onProgress(1);
    } else {
      onProgress(Math.min(0.95, step / STEPS));
    }
    if (step >= TOTAL) return;
    // Build starting island quickly; pace remaining islands so scrolling never stutters.
    const delay = step < STEPS ? 16 : 160;
    const id = window.setTimeout(() => startTransition(() => setStep(step + 1)), delay);
    return () => window.clearTimeout(id);
  }, [step, onProgress]);

  return (
    <>
      {places.map((place, i) => (
        <IslandView key={place.id} index={i} stage={Math.min(STEPS, Math.max(0, step - order.indexOf(i) * STEPS))} bridge={bridge} />
      ))}
    </>
  );
}

installHeightFog();

/** Real numbers for `?stats`: frame rate, draw calls and triangles. */
function Stats({ onStats }: { onStats: (text: string) => void }) {
  const gl = useThree((s) => s.gl);
  const t = useRef({ frames: 0, from: performance.now() }).current;
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  useFrame(() => {
    t.frames += 1;
    const now = performance.now();
    const { calls, triangles } = gl.info.render;
    gl.info.reset();
    if (now - t.from < 1000) return;
    onStats(`${Math.round((t.frames * 1000) / (now - t.from))} fps, ${calls} draw calls, ${Math.round(triangles / 1000)}k triangles`);
    t.frames = 0;
    t.from = now;
  });
  return null;
}

/** Development only: `?step` freezes the loop so single frames can be drawn and checked. */
function DevTools() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __journey?: unknown }).__journey = { get, worldTime };
  }, [get]);
  return null;
}

export default function JourneyWorld(props: JourneyWorldProps) {
  const { bridge, running, reducedMotion, quality, onProgress, onFail, onSlow, onStats } = props;
  const q = QUALITY[quality];
  const { activeStop, focusId, hoveredId, highlighted, onHover, onLandmark, onIsland } = props;
  const actions = useMemo<WorldActions>(
    () => ({
      activeStop,
      focusId,
      hoveredId,
      highlighted,
      onHover,
      onLandmark,
      onIsland,
      wasDragged: () => bridge.current.dragged,
    }),
    [activeStop, focusId, hoveredId, highlighted, onHover, onLandmark, onIsland, bridge]
  );

  return (
    <Canvas
      dpr={Math.min(window.devicePixelRatio || 1, q.dpr)}
      shadows
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: 40, near: 0.5, far: 1600 }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.18 }}
      resize={{ scroll: false }}
      // Vertical swipes belong to the page. Only sideways drags reach the scene.
      style={{ touchAction: 'pan-y pinch-zoom' }}
    >
      <PerformanceMonitor flipflops={1} bounds={() => (quality === 'mobile' ? [24, 60] : [42, 60])} onDecline={onSlow} />
      {onStats && <Stats onStats={onStats} />}
      <DevTools />
      <fogExp2 attach="fog" args={[HAZE, 0.0045]} />
      {q.softShadows && <SoftShadows size={16} samples={12} focus={0.35} />}
      <SkyLight />
      <LightPool bridge={bridge} count={q.ao ? 5 : 2} />
      <Sun bridge={bridge} q={q} still={reducedMotion} />
      <Sky />
      <After ms={30}>
        <Clouds count={q.clouds} />
      </After>
      <WorldContext.Provider value={actions}>
        <After ms={60}>
        <SharedKit key={quality} q={q}>
          <After ms={20}>
            <Islands bridge={bridge} onProgress={onProgress} />
          </After>
          <Pathway bridge={bridge} />
        </SharedKit>
        </After>
      </WorldContext.Provider>
      <CameraRig bridge={bridge} reducedMotion={reducedMotion} />
      <Effects q={q} />
      <ContextGuard onFail={onFail} />
    </Canvas>
  );
}
