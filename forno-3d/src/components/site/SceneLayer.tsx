import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { loadBitmaps, onAssetProgress } from '@/lib/assets';
import { detectQuality, hasWebGL } from '@/lib/quality';
import { scrollState } from '@/lib/scrollState';
import { STILLS } from '@/lib/stills';

// code and textures start downloading together, before React has even mounted
const code = hasWebGL() ? import('@/components/three/Experience') : null;
if (code) loadBitmaps().catch(() => undefined); // a failure surfaces in <Experience>, which falls back
code?.catch(() => undefined);
const Experience = lazy(() => code ?? import('@/components/three/Experience'));

class Guard extends Component<{ onError: () => void; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** The fixed 3D backdrop, or a still of it when the device cannot draw one. */
export default function SceneLayer({ live, onFail }: { live: boolean; onFail: () => void }) {
  const [quality] = useState(detectQuality);
  const [ready, setReady] = useState(false);
  // the opening shot as an image: on screen at once, swapped for the live scene when it is ready
  const [poster] = useState(() => window.scrollY < window.innerHeight * 0.4);
  const onReady = useCallback(() => {
    scrollState.ready = true;
    setReady(true);
  }, []);
  if (!live) {
    return (
      <div className="scene-layer scene-still" aria-hidden>
        <img src={STILLS.hero} alt="" width={1600} height={1000} />
      </div>
    );
  }
  return (
    <>
      {poster && (
        <picture className="scene-layer scene-poster" data-gone={ready} aria-hidden>
          <source media="(max-width: 820px), (max-aspect-ratio: 9/10)" srcSet={STILLS.heroTall} />
          <img src={STILLS.hero} alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
      )}
      <div className="scene-layer" data-ready={ready} aria-hidden>
        <Guard onError={onFail}>
          <Suspense fallback={null}>
            <Experience quality={quality} onReady={onReady} onLost={onFail} />
          </Suspense>
        </Guard>
      </div>
      {!ready && <Warming />}
    </>
  );
}

function Warming() {
  const [done, setDone] = useState(0.04);
  useEffect(() => {
    return onAssetProgress((d) => setDone(Math.max(0.04, d * 0.8)));
  }, []);
  return (
    <div className="warming" role="status">
      <span>WARMING THE OVEN</span>
      <i style={{ transform: `scaleX(${done})` }} />
    </div>
  );
}

