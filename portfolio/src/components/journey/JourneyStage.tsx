import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, BookOpen, Undo2, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { destinations, journeyCopy } from '../../data/journey';
import { cn } from '../../utils/cn';
import { DestinationStory, LandmarkStory, visibleLandmarks } from './StoryContent';
import { TrailNav } from './TrailNav';
import { WorldSettings } from './WorldSettings';
import { createBridge } from './world/bridge';
import { detectQuality, savedQuality, saveQuality, stepDown, type Quality, type QualityChoice } from './world/quality';
import {
  LAST_STOP,
  progressToStop,
  progressToTrail,
  SCROLL_SCREENS,
  stopToProgress,
  trailElevation,
} from './world/places';

const JourneyWorld = lazy(() => import('./world/JourneyWorld'));

/** `?stats` shows the frame rate. `?step` (development only) freezes the loop for checks. */
const query = new URLSearchParams(window.location.search);
const SHOW_STATS = query.has('stats');
const FROZEN = import.meta.env.DEV && query.has('step');

/** Navbar height: 64px bar, 2px progress line, 1px border */
const NAV = 67;
/** Scrolling this far while a story is open means "carry on travelling" */
const RELEASE = 80;

interface LenisLike {
  scrollTo: (y: number, options: { immediate: boolean; force: boolean }) => void;
}

/** Jumps the page without an animation. Lenis has to know, or it would scroll back. */
export function scrollPageTo(y: number) {
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface JourneyStageProps {
  highlightedNodeIds: Set<string>;
  reducedMotion: boolean;
  onSkip: () => void;
  onFail: () => void;
}

export function JourneyStage({ highlightedNodeIds, reducedMotion, onSkip, onFail }: JourneyStageProps) {
  const { theme } = useTheme();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const openedAt = useRef<number | null>(null);
  const bridge = useRef(useMemo(createBridge, []));

  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  const [built, setBuilt] = useState(0);
  const [ready, setReady] = useState(false);
  const [activeStop, setActiveStop] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [turned, setTurned] = useState(false);
  const [choice, setChoice] = useState<QualityChoice>(savedQuality);
  const [auto, setAuto] = useState<Quality>(detectQuality);
  const [stats, setStats] = useState('');
  const quality = choice === 'auto' ? auto : choice;
  /** A landmark id, 'story' for the whole chapter, or null */
  const [open, setOpen] = useState<string | null>(null);

  const destination = activeStop >= 1 && activeStop <= destinations.length ? destinations[activeStop - 1] : null;
  const landmark = destination?.landmarks.find((l) => l.id === open) ?? null;
  const panelOpen = Boolean(destination && (landmark || open === 'story'));

  const highlightedLandmarks = useMemo(
    () =>
      new Set(
        destinations.flatMap((d) =>
          d.landmarks.filter((l) => l.nodeIds.some((n) => highlightedNodeIds.has(n))).map((l) => l.id)
        )
      ),
    [highlightedNodeIds]
  );
  const highlightedStops = useMemo(
    () =>
      new Set(
        destinations.flatMap((d, i) => (d.landmarks.some((l) => highlightedLandmarks.has(l.id)) ? [i + 1] : []))
      ),
    [highlightedLandmarks]
  );

  /* ---------- Opening and closing stories ---------- */
  const close = useCallback((restoreFocus = false) => {
    openedAt.current = null;
    bridge.current.focusId = null;
    bridge.current.panelRight = 0;
    bridge.current.panelBottom = 0;
    setOpen(null);
    if (restoreFocus) opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }, []);

  const openStory = useCallback((id: string) => {
    if (openedAt.current === null) opener.current = document.activeElement as HTMLElement | null;
    // Stop any scroll momentum, so the story does not close straight away.
    scrollPageTo(window.scrollY);
    openedAt.current = window.scrollY;
    bridge.current.focusId = id === 'story' ? null : id;
    setHoveredId(null);
    setOpen(id);
  }, []);

  const openLandmark = useCallback(
    (id: string) => {
      if (destinations.some((d) => visibleLandmarks(d).some((l) => l.id === id))) openStory(id);
    },
    [openStory]
  );

  const returnToPath = useCallback(() => {
    bridge.current.recentre = true;
    close(true);
  }, [close]);

  /* ---------- Scroll ---------- */
  const measure = useCallback(() => {
    const el = track.current;
    const box = stage.current;
    if (!el || !box) return;
    const span = el.offsetHeight - box.offsetHeight;
    const p = Math.min(1, Math.max(0, (NAV - el.getBoundingClientRect().top) / Math.max(1, span)));
    bridge.current.progress = p;
    const trail = progressToTrail(p);
    box.style.setProperty('--trail-x', (trail / LAST_STOP).toFixed(4));
    box.style.setProperty('--trail-y', trailElevation(trail).toFixed(4));
    setActiveStop(Math.round(progressToStop(p)));
    if (openedAt.current !== null && Math.abs(window.scrollY - openedAt.current) > RELEASE) close();
  }, [close]);

  useEffect(() => {
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const jumpTo = useCallback(
    (stop: number) => {
      const el = track.current;
      const box = stage.current;
      if (!el || !box) return;
      const to = Math.min(LAST_STOP, Math.max(0, stop));
      const top = el.getBoundingClientRect().top + window.scrollY - NAV;
      close();
      bridge.current.progress = stopToProgress(to);
      bridge.current.jump += 1;
      scrollPageTo(Math.round(top + (el.offsetHeight - box.offsetHeight) * stopToProgress(to)));
    },
    [close]
  );

  /* ---------- Load late, pause when unseen ---------- */
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // The section starts just below the first screen, so being close is not enough:
    // the 3D library waits until the visitor has actually started to scroll.
    const load = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      load.disconnect();
    }, { rootMargin: '25% 0px' });
    const run = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    const start = () => load.observe(el);
    if (window.scrollY > 0) start();
    else window.addEventListener('scroll', start, { passive: true, once: true });
    run.observe(el);
    const tab = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', tab);
    return () => {
      window.removeEventListener('scroll', start);
      load.disconnect();
      run.disconnect();
      document.removeEventListener('visibilitychange', tab);
    };
  }, []);

  useEffect(() => {
    bridge.current.onTurned = setTurned;
  }, []);

  /* ---------- Panel: free space for the camera, focus, Escape ---------- */
  useEffect(() => {
    const el = panel.current;
    if (!panelOpen || !el) return;
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
    const fit = () => {
      const wide = window.innerWidth >= 768;
      bridge.current.panelRight = wide ? el.offsetWidth + 24 : 0;
      bridge.current.panelBottom = wide ? 0 : el.offsetHeight;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [panelOpen, open]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') returnToPath();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, returnToPath]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('[data-journey-panel]')) return;
    if (e.key === 'ArrowRight') jumpTo(activeStop + 1);
    else if (e.key === 'ArrowLeft') jumpTo(activeStop - 1);
    else return;
    e.preventDefault();
  };

  // Only the automatic mode steps down. A mode the visitor picked is theirs to keep.
  const handleSlow = useCallback(() => setAuto(stepDown), []);
  const handleProgress = useCallback((done: number) => {
    setBuilt(done);
    if (done === 1) setReady(true);
  }, []);
  const title = landmark ? landmark.label : destination?.name;
  const fade = { duration: reducedMotion ? 0 : 0.28 };

  return (
    // About one screen of scrolling per stop, plus the pinned screen itself.
    <div ref={track} style={{ height: `calc(${SCROLL_SCREENS} * 100svh)` }}>
      {/* The world is always dusk, so its overlay always uses the dark tokens. */}
      <div
        ref={stage}
        onKeyDown={onKeyDown}
        className="dark sticky select-none overflow-hidden bg-bg text-textc"
        style={
          {
            top: NAV,
            height: `calc(100svh - ${NAV}px)`,
            background: 'linear-gradient(180deg, #0d2b38 0%, #26525a 46%, #6f8580 62%, #1b3d44 100%)',
          } as CSSProperties
        }
      >
        {near && (
          <div
            className={cn('absolute inset-0 transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}
            style={{ cursor: hoveredId ? 'pointer' : 'grab' }}
            role="img"
            aria-label="A chain of seven floating islands at dusk, joined by one lantern-lit path that climbs to an observatory"
          >
            <SceneBoundary onError={onFail}>
              <Suspense fallback={null}>
                <JourneyWorld
                  bridge={bridge}
                  running={onScreen && visible && !FROZEN}
                  quality={quality}
                  onSlow={handleSlow}
                  onStats={SHOW_STATS ? setStats : undefined}
                  reducedMotion={reducedMotion}
                  activeStop={activeStop}
                  focusId={landmark?.id ?? null}
                  hoveredId={hoveredId}
                  highlighted={highlightedLandmarks}
                  onHover={setHoveredId}
                  onLandmark={openLandmark}
                  onIsland={jumpTo}
                  onProgress={handleProgress}
                  onFail={onFail}
                />
              </Suspense>
            </SceneBoundary>
          </div>
        )}

        {/* Quiet ground for the caption and the trail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%]"
          style={{ background: 'linear-gradient(0deg, rgb(var(--bg-rgb) / 0.86) 0%, rgb(var(--bg-rgb) / 0.42) 48%, transparent 100%)' }}
        />

        {/* Landmark labels, placed by the scene */}
        <div className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block">
          {destinations.flatMap((d) =>
            visibleLandmarks(d).map((l) => (
              <button
                key={l.id}
                type="button"
                ref={(el) => {
                  if (el) bridge.current.labels.set(l.id, el);
                  else bridge.current.labels.delete(l.id);
                }}
                data-show="false"
                onClick={() => openLandmark(l.id)}
                onMouseEnter={() => setHoveredId(l.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(l.id)}
                onBlur={() => setHoveredId(null)}
                className="pointer-events-auto invisible absolute left-0 top-0 flex flex-col items-center opacity-0 transition-[opacity,visibility] duration-300 data-[show=true]:visible data-[show=true]:opacity-100"
              >
                <span
                  className={cn(
                    'whitespace-nowrap rounded-full border bg-bg/85 px-3 py-1 text-[13px] font-medium transition-colors',
                    hoveredId === l.id || highlightedLandmarks.has(l.id)
                      ? 'border-warm text-warm'
                      : 'border-textc/25 text-textc'
                  )}
                >
                  {l.label}
                </span>
                <span aria-hidden="true" className="h-4 w-px bg-textc/50" />
              </button>
            ))
          )}
        </div>

        {/* Top controls */}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex items-start justify-between px-4 sm:px-6">
          <div className="pointer-events-auto">
            {(panelOpen || turned) && (
              <button type="button" onClick={returnToPath} className="btn btn-primary btn-sm">
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                Return to path
              </button>
            )}
          </div>
          <div className={cn('pointer-events-auto flex gap-2', panelOpen && 'md:invisible')}>
            <WorldSettings
              choice={choice}
              onChoose={(next) => {
                if (next === 'auto') setAuto(detectQuality());
                setChoice(next);
                saveQuality(next);
              }}
            />
            <button type="button" onClick={onSkip} className="btn btn-ghost btn-sm">
              Skip 3D
            </button>
          </div>
        </div>

        {/* Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[84px] z-10 px-5 sm:px-8 md:bottom-[108px]">
          <AnimatePresence mode="wait" initial={false}>
            {!panelOpen && (
              <motion.div
                key={activeStop}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="max-w-[520px]"
              >
                {activeStop === 0 && (
                  <>
                    <p className="eyebrow">{journeyCopy.eyebrow}</p>
                    <h2 className="mt-2 font-display text-h2-sm font-semibold text-textc md:text-h2">{journeyCopy.title}</h2>
                    <p className="mt-3 text-body text-textc/90 md:text-lead">{journeyCopy.intro}</p>
                    <p className="mt-1 text-sm text-textc/75">
                      <span className="[@media(hover:none)]:hidden">{journeyCopy.hintMouse}</span>
                      <span className="hidden [@media(hover:none)]:inline">{journeyCopy.hintTouch}</span>
                    </p>
                  </>
                )}
                {destination && (
                  <>
                    <p className="font-mono text-[13px] text-warm">{destination.number}</p>
                    <h3 className="mt-1 font-display text-h2-sm font-semibold text-textc">{destination.name}</h3>
                    <p className="mt-1 text-body text-textc/85">{destination.line}</p>
                    <div className="pointer-events-auto mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => openStory('story')} className="btn btn-ghost btn-sm">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        Read this chapter
                      </button>
                      {visibleLandmarks(destination).map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => openLandmark(l.id)}
                          className="chip chip-neutral chip-button min-h-[44px] bg-bg/80 md:hidden"
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {activeStop === LAST_STOP && (
                  <>
                    <h3 className="max-w-[14ch] font-display text-h2-sm font-semibold text-textc md:text-h2">
                      {journeyCopy.closing}
                    </h3>
                    <a
                      href="#projects"
                      onClick={(e) => {
                        e.preventDefault();
                        document
                          .getElementById('projects')
                          ?.scrollIntoView({ behavior: reducedMotion ? ('instant' as ScrollBehavior) : 'smooth', block: 'start' });
                      }}
                      className="btn btn-primary btn-sm pointer-events-auto mt-4"
                    >
                      Continue to projects
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Story panel: right side on wide screens, bottom sheet on phones. It follows the site theme. */}
        <AnimatePresence>
          {panelOpen && destination && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, x: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={fade}
              className={cn(
                theme,
                'absolute inset-x-3 bottom-[80px] z-20 md:inset-x-auto md:bottom-[104px] md:right-6 md:top-4 md:flex md:w-[400px] md:items-start lg:w-[430px]'
              )}
            >
              <div
                ref={panel}
                role="dialog"
                aria-label={title}
                data-journey-panel
                data-lenis-prevent
                tabIndex={-1}
                className="card max-h-[52svh] w-full select-text overflow-y-auto border-l-2 border-l-accent/80 text-textc outline-none md:max-h-full"
              >
                <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-bg-elevated px-5 pb-3 pt-4 sm:px-6">
                  <div>
                    <p className="font-mono text-[12px] text-accent">
                      {landmark ? `${destination.number} ${destination.name}` : `Chapter ${destination.number}`}
                    </p>
                    <h3 className="mt-1 font-display text-h3 font-semibold text-textc">{title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={returnToPath}
                    aria-label="Close and return to path"
                    className="-mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-borderc bg-surface text-textc transition-colors hover:border-accent/60 hover:text-accent"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="px-5 pb-6 sm:px-6">
                  {landmark ? (
                    <LandmarkStory landmark={landmark} onRoleChange={(role) => openLandmark(`role-${role}`)} />
                  ) : (
                    <DestinationStory destination={destination} onOpen={openLandmark} />
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-0 z-10">
          <TrailNav activeStop={activeStop} highlighted={highlightedStops} onJump={jumpTo} />
        </div>

        {SHOW_STATS && (
          <p className="absolute left-4 top-16 z-20 rounded-md bg-bg/85 px-2.5 py-1 font-mono text-[12px] text-textc">
            {quality}: {stats || 'measuring'}
          </p>
        )}
        {built < 1 && (
          <p role="status" className="absolute inset-x-0 top-[34%] text-center text-sm text-textc/85">
            <span className="inline-flex items-center gap-2.5 rounded-full bg-bg/70 px-4 py-2">
              <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-warm" />
              {ready ? 'Changing quality' : 'Building the world'} {Math.round(built * 100)}%
            </span>
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {onScreen && destination ? `Destination ${destination.number} of 07: ${destination.name}` : ''}
        </p>
      </div>
    </div>
  );
}
