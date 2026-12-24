import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { JourneyStage, scrollPageTo } from '../components/journey/JourneyStage';
import { JourneyTimeline } from '../components/journey/JourneyTimeline';
import { useGraph } from '../context/GraphContext';

const VIEW_KEY = 'shvk-journey-view';

let webgl: boolean | null = null;
function hasWebGL(): boolean {
  if (webgl === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      webgl = Boolean(gl);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

function savedView(): string | null {
  try {
    return localStorage.getItem(VIEW_KEY);
  } catch {
    return null;
  }
}

/**
 * The Journey:
 * Defaults strictly to the 8-chapter horizontal timeline (zero Three.js / WebGL loaded).
 * The 3D floating-island world loads ONLY when the visitor explicitly clicks
 * "Explore in 3D" or "Launch 3D Journey".
 */
export function JourneySection() {
  const prefersReduced = Boolean(useReducedMotion());
  const { highlightedNodeIds } = useGraph();
  const highlighted = useMemo(() => new Set(highlightedNodeIds), [highlightedNodeIds]);
  const section = useRef<HTMLElement>(null);
  const switched = useRef(false);
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState(savedView);

  const possible = !failed && hasWebGL();
  // Never auto-switch into 3D on scroll: only open 3D when the visitor explicitly asks for it.
  const in3D = possible && choice === '3d';

  const choose = useCallback((view: '3d' | '2d') => {
    switched.current = true;
    setChoice(view);
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Allow other sections (like Projects showcase) to navigate straight into the 3D world.
  useEffect(() => {
    const open3D = () => {
      choose('3d');
      section.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('open-3d-journey', open3D);
    return () => window.removeEventListener('open-3d-journey', open3D);
  }, [choose]);

  const fail = useCallback(() => {
    switched.current = true;
    setFailed(true);
  }, []);

  // The two versions differ in height, so keep the visitor at the section's top.
  useLayoutEffect(() => {
    if (!switched.current || !section.current) return;
    switched.current = false;
    const top = section.current.getBoundingClientRect().top;
    if (top < window.innerHeight) scrollPageTo(top + window.scrollY - 66);
  }, [in3D]);

  return (
    <section
      ref={section}
      id="journey"
      aria-label="Journey: The Making of an AI Builder"
      className="relative overflow-x-clip border-y border-borderc/40"
      style={
        in3D
          ? { scrollMarginTop: 66 }
          : {
              backgroundImage:
                'linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }
      }
    >
      {in3D ? (
        <JourneyStage
          highlightedNodeIds={highlighted}
          reducedMotion={prefersReduced}
          onSkip={() => choose('2d')}
          onFail={fail}
        />
      ) : (
        <JourneyTimeline
          highlightedNodeIds={highlighted}
          onEnter3D={possible ? () => choose('3d') : undefined}
        />
      )}
    </section>
  );
}
