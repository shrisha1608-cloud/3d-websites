import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Mountain } from 'lucide-react';
import { journeyCopy, milestones } from '../../data/journey';
import { internshipData } from '../../data/internship';
import { cn } from '../../utils/cn';
import { visibleItems } from '../../utils/devOnly';
import { InternshipPanel } from '../InternshipPanel';
import { StoryList } from './StoryContent';

interface JourneyTimelineProps {
  highlightedNodeIds: Set<string>;
  /** Missing when the browser cannot show the 3D world */
  onEnter3D?: () => void;
}

const DEFAULT_CHAPTER_INDEX = Math.max(
  0,
  milestones.findIndex((m) => m.isInternship)
);

/** The 8-chapter horizontal Journey timeline. */
export function JourneyTimeline({ highlightedNodeIds, onEnter3D }: JourneyTimelineProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const [index, setIndex] = useState(DEFAULT_CHAPTER_INDEX);
  const active = milestones[index];
  const facts = useMemo(() => visibleItems(active.details), [active]);

  const go = (next: number) => {
    setIndex(Math.min(milestones.length - 1, Math.max(0, next)));
  };

  return (
    <div
      className="section-pad"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div className="container-page relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">{journeyCopy.eyebrow}</p>
            <h2 className="mt-3 font-display text-h2 font-semibold text-gradient">{journeyCopy.title}</h2>
            <p className="mt-3 max-w-xl text-lead text-muted">{journeyCopy.introFlat}</p>
          </div>
          {onEnter3D && (
            <button
              type="button"
              onClick={onEnter3D}
              onMouseEnter={() => void import('./world/JourneyWorld')}
              onFocus={() => void import('./world/JourneyWorld')}
              className="btn btn-primary btn-sm"
            >
              <Mountain className="h-4 w-4" aria-hidden="true" />
              Explore in 3D
            </button>
          )}
        </div>

        <div className="-mx-6 mt-14 overflow-x-auto px-6 no-scrollbar sm:mx-0 sm:px-0">
          <div className="relative min-w-[860px] lg:min-w-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[6.25%] right-[6.25%] top-[15px] h-[2px] rounded-full"
              style={{ background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent) 55%, var(--warm) 100%)' }}
            />
            <ol className="relative grid grid-cols-8 gap-2 pt-1" aria-label="Journey chapters">
              {milestones.map((m, i) => {
                const isActive = i === index;
                const marked = highlightedNodeIds.has(`chapter-${m.id}`);
                const badge = m.isInternship ? internshipData.duration : m.isPresent ? 'You are here' : null;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => go(i)}
                      className="group flex w-full flex-col items-center rounded-xl pb-2 text-center"
                    >
                      <span className="relative flex h-6 w-6 items-center justify-center">
                        {(isActive || marked) && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute inset-[-3px] rounded-full border-2 bg-bg',
                              isActive ? 'border-warm/80' : 'border-accent/70'
                            )}
                          />
                        )}
                        <span
                          className={cn(
                            'relative block rounded-full transition-colors',
                            isActive
                              ? 'h-3.5 w-3.5 bg-warm'
                              : m.isPresent
                                ? 'h-2.5 w-2.5 bg-warm'
                                : 'h-2.5 w-2.5 border-2 border-textc/85 bg-bg group-hover:border-accent'
                          )}
                        />
                      </span>
                      <span className={cn('mt-5 font-mono text-[11px] tracking-wider', isActive ? 'text-accent' : 'text-muted')}>
                        {m.number}
                      </span>
                      <span className="mt-1 text-[13px] font-semibold leading-snug text-textc group-hover:text-accent">
                        {m.title}
                      </span>
                      <span className="mt-1.5 max-w-[140px] text-[12px] leading-snug text-muted">{m.summary}</span>
                      {badge && (
                        <span className="mt-3 whitespace-nowrap rounded-full border border-warm/60 bg-warm/5 px-2.5 py-0.5 font-mono text-[10px] text-warm">
                          {badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active.id}
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.18 }}
            className="card mt-10 border-l-2 border-l-accent/80 p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-eyebrow uppercase text-accent">Chapter {active.number}</p>
                <h3 className="mt-2 font-display text-h2-sm font-semibold text-textc">{active.title}</h3>
                <p className="mt-2 max-w-2xl text-lead text-textc/90">{active.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { label: 'Previous chapter', Icon: ArrowLeft, to: index - 1, off: index === 0 },
                  { label: 'Next chapter', Icon: ArrowRight, to: index + 1, off: index === milestones.length - 1 },
                ].map(({ label, Icon, to, off }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => go(to)}
                    disabled={off}
                    aria-label={label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-borderc bg-surface text-textc transition-colors hover:border-accent/60 hover:text-accent disabled:pointer-events-none disabled:opacity-35"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            {facts.length > 0 && (
              <div className="mt-5">
                <StoryList items={facts} />
              </div>
            )}
            {active.isInternship && (
              <div className="mt-6 border-t border-borderc pt-5">
                <InternshipPanel />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
