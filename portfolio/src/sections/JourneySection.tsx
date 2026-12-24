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
 * 1. Initial Home load stays 100% lightweight (no Three.js / WebGL).
 * 2. When the visitor scrolls towards #journey, IntersectionObserver dynamically
 *    imports the 3D chunk and activates the immersive 7-island 3D scene.
 * 3. Visitors who prefer reduced motion, lack WebGL2, or click "Skip 3D" get the
 *    8-chapter horizontal timeline.
 */
export function JourneySection() {
  const prefersReduced = Boolean(useReducedMotion());
  const { highlightedNodeIds } = useGraph();
  const highlighted = useMemo(() => new Set(highlightedNodeIds), [highlightedNodeIds]);
  const section = useRef<HTMLElement>(null);
  const switched = useRef(false);
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState(savedView);
  const [approached, setApproached] = useState(false);

  const possible = !failed && hasWebGL();
  // Activate 3D when approaching #journey (unless user chose '2d' or prefers reduced motion),
  // or immediately when user explicitly chooses '3d'.
  const in3D =
    possible &&
    (choice === '3d' || (choice !== '2d' && !prefersReduced && approached));

  // Prefetch and trigger 3D only once the visitor scrolls toward the Journey section.
  useEffect(() => {
    const el = section.current;
    if (!el || !possible || choice === '2d' || prefersReduced || approached) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void import('../components/journey/world/JourneyWorld');
        setApproached(true);
      },
      { rootMargin: '40% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [possible, choice, prefersReduced, approached]);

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
