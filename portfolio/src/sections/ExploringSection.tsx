import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Bot, BrainCircuit, ChevronDown, PenLine } from 'lucide-react';
import { profile, type ExploringDirection } from '../data/profile';
import { links } from '../data/links';
import { StopHeading } from '../components/Path';
import { isFilled } from '../utils/devOnly';
import { cn } from '../utils/cn';

const ICONS = {
  'ai-agents': Bot,
  'ai-systems': BrainCircuit,
  'technical-blogging': PenLine,
} as const;

function DirectionCard({
  direction,
  expanded,
  onToggle,
  index,
}: {
  direction: ExploringDirection;
  expanded: boolean;
  onToggle: () => void;
  index: number;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const Icon = ICONS[direction.id as keyof typeof ICONS] ?? Bot;
  const hasBlog = isFilled(links.blog);

  return (
    <motion.article
      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: prefersReduced ? 0 : 0.42, delay: prefersReduced ? 0 : index * 0.08 }}
      className={cn(
        'card flex flex-col justify-between p-6 transition-colors duration-300 sm:p-7',
        expanded ? 'border-accent/45' : 'hover:border-accent/35'
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-borderc bg-surface text-accent">
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="font-mono text-[12px] tracking-[0.14em] text-muted">
              {direction.number}
            </span>
          </div>
          <span className="rounded-full border border-accent/35 bg-accent/10 px-3 py-1 text-[11px] font-medium text-accent">
            {direction.status}
          </span>
        </div>

        <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.14em] text-muted">
          {direction.eyebrow}
        </p>
        <h3 className="mt-1.5 font-display text-[24px] font-semibold leading-snug text-textc">
          {direction.title}
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{direction.description}</p>

        <div className="mt-5 border-t border-borderc/80 pt-4">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="flex w-full items-center justify-between text-left text-[13px] font-medium text-textc/90 transition-colors hover:text-accent"
          >
            <span>Focus topics ({direction.topics.length})</span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-muted transition-transform duration-200',
                expanded && 'rotate-180 text-accent'
              )}
              aria-hidden="true"
            />
          </button>

          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
              expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="overflow-hidden">
              <ul className="mt-3.5 space-y-2">
                {direction.topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-muted">
                    <span
                      aria-hidden="true"
                      className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80"
                    />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {(direction.projectLink || direction.hasWritingAction) && (
        <div className="mt-6 border-t border-borderc/80 pt-4">
          {direction.projectLink && (
            <div className="flex flex-col gap-2">
              <p className="text-[12.5px] leading-snug text-muted">{direction.projectLink.note}</p>
              <Link
                to={direction.projectLink.to}
                className="group inline-flex w-fit items-center gap-1.5 text-[13.5px] font-medium text-accent transition-colors hover:text-textc"
              >
                {direction.projectLink.label}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          )}

          {direction.hasWritingAction && (
            <div>
              {hasBlog ? (
                <a
                  href={links.blog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  Explore My Writing
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    aria-disabled="true"
                    className="inline-flex cursor-default items-center gap-1.5 rounded-full border border-borderc bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-muted"
                  >
                    Explore My Writing
                  </span>
                  <span className="text-[12px] text-muted">First articles in progress</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </motion.article>
  );
}

export function ExploringSection() {
  const [expandedId, setExpandedId] = useState<string | null>('ai-agents');

  return (
    <section id="exploring" aria-label="Currently Exploring" className="section-pad relative">
      <div className="container-page">
        <StopHeading title="Currently Exploring">
          Things I'm learning, experimenting with and working towards.
        </StopHeading>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          {profile.exploringDirections.map((direction, i) => (
            <DirectionCard
              key={direction.id}
              direction={direction}
              expanded={expandedId === direction.id}
              onToggle={() =>
                setExpandedId((curr) => (curr === direction.id ? null : direction.id))
              }
              index={i}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
