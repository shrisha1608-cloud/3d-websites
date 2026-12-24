import { Suspense, use, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Quality } from '@/lib/quality';
import { createWorld } from './createWorld';
import { loadBitmaps, loadLate } from '@/lib/assets';
import { fill, prepareTextures } from './textures';
import { FrameGovernor } from './governor';
import { Pacer } from './pacer';

interface Props {
  quality: Quality;
  onReady: () => void;
  onLost: () => void;
}

function Kitchen({ quality, onReady }: Pick<Props, 'quality' | 'onReady'>) {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);
  const setDpr = useThree((s) => s.setDpr);
  const images = use(loadBitmaps());
  const textures = useMemo(() => prepareTextures(images, Math.min(quality.tier === 'high' ? 8 : 4, gl.capabilities.getMaxAnisotropy())), [gl, quality, images]);
  const world = useMemo(() => createWorld(gl, quality, textures), [gl, quality, textures]);
  const governor = useMemo(
    () => new FrameGovernor(quality, { setDpr, dropLens: () => world.dropLens(), dropShadows: () => world.dropShadows() }),
    [quality, setDpr, world],
  );
  const pacer = useMemo(() => new Pacer(quality), [quality]);
  const prepared = useRef(false);
  const frames = useRef(0);

  useEffect(() => {
    let live = true;
    const { scene, camera, size } = get();
    world
      .prepare(scene, camera as THREE.PerspectiveCamera, size.width, size.height)
      .catch(() => undefined) // worst case the first frames compile on demand
      .then(() => {
        if (live) prepared.current = true;
        // everything below the first screen arrives while the visitor looks at it
        return loadLate((name, image) => fill(textures[name], image).forEach((t) => live && gl.initTexture(t)));
      });
    const wake = () => governor.pause();
    document.addEventListener('visibilitychange', wake);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', wake);
    };
  }, [world, governor, get, gl, textures]);

  // deferred, so a StrictMode remount can keep the world it already built
  const doomed = useRef(0);
  useEffect(() => {
    window.clearTimeout(doomed.current);
    return () => {
      doomed.current = window.setTimeout(() => world.dispose(), 500);
    };
  }, [world]);

  // priority 1: the world renders itself, so R3F must not render again
  useFrame(({ scene, camera, size }, dt) => {
    if (!prepared.current) return;
    governor.tick(dt);
    const step = pacer.due(dt);
    if (!step) return;
    world.advance(scene, camera as THREE.PerspectiveCamera, size.width, size.height, step);
    world.draw(scene, camera as THREE.PerspectiveCamera);
    frames.current += 1;
    if (frames.current === 2) onReady();
  }, 1);

  return <primitive object={world.root} />;
}

export default function Experience({ quality, onReady, onLost }: Props) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvas) return;
    // let the browser restore the context; if it never does, show the still version
    let timer = 0;
    const lost = (e: Event) => {
      e.preventDefault();
      timer = window.setTimeout(onLost, 4000);
    };
    const back = () => window.clearTimeout(timer);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', back);
    };
  }, [canvas, onLost]);

  return (
    <Canvas
      className="forno-canvas"
      dpr={Math.min(quality.dpr, window.devicePixelRatio || 1)}
      shadows={quality.shadow > 0 ? 'percentage' : false}
      camera={{ position: [0, 4, 15], fov: 34, near: 0.5, far: 90 }}
      gl={{ alpha: false, antialias: quality.antialias, stencil: false, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
      onCreated={({ gl }) => setCanvas(gl.domElement)}
    >
      {/* keep the wait for textures inside the canvas: if it escapes, StrictMode replays the
          Canvas effects on reveal and R3F tears down the live WebGL context */}
      <Suspense fallback={null}>
        <Kitchen quality={quality} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
