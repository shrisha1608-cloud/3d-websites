import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { internshipData } from '../data/internship';
import { cn } from '../utils/cn';
import { isFilled, visibleItems } from '../utils/devOnly';

interface InternshipPanelProps {
  /** Optional controlled role tab ID for two-way sync with the 3D orbit rings */
  activeRoleId?: string;
  onRoleChange?: (roleId: string) => void;
}

export function InternshipPanel({
  activeRoleId,
  onRoleChange,
}: InternshipPanelProps) {
  const [internalTab, setInternalTab] = useState(
    internshipData.roles[1]?.id ?? internshipData.roles[0].id
  );
  const prefersReduced = useReducedMotion();
  const activeTab = activeRoleId ?? internalTab;
  const setTab = (id: string) => {
    setInternalTab(id);
    onRoleChange?.(id);
  };

  const current = internshipData.roles.find((r) => r.id === activeTab) ?? internshipData.roles[0];
  const metaParts = [current.organization, current.period || current.duration].filter((part) =>
    isFilled(part)
  );
  const bullets = visibleItems(current.bullets);

  const content = (
    <div className="relative z-10 flex flex-col gap-4">
      {/* Role Tabs */}
      <div
        role="tablist"
        aria-label="Internship responsibilities"
        className="flex flex-wrap gap-2 border-b border-borderc pb-3"
      >
        {internshipData.roles.map((role) => {
          const selected = role.id === activeTab;
          return (
            <button
              key={role.id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setTab(role.id)}
              className={cn(
                'min-h-[40px] rounded-full px-4 py-1.5 text-small font-medium transition-colors',
                selected
                  ? 'btn-primary'
                  : 'border border-borderc bg-surface text-textc hover:border-accent/40'
              )}
            >
              {role.label}
            </button>
          );
        })}
      </div>

      {/* Active Role Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          role="tabpanel"
          initial={prefersReduced ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.16 }}
          className="space-y-2.5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-display text-lg font-semibold text-textc">{current.title}</h4>
            {metaParts.length > 0 && (
              <span className="text-small text-muted">{metaParts.join(', ')}</span>
            )}
          </div>

          {bullets.length > 0 && (
            <ul className="space-y-1.5">
              {bullets.map((bullet, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[15px] leading-relaxed text-textc/90"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {current.stack.length > 0 && <p className="text-small text-muted">{current.stack.join(', ')}</p>}
          {isFilled(current.liveUrl) && (
            <a href={current.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {current.liveLabel}
            </a>
          )}
        </motion.div>
      </AnimatePresence>

      <p className="border-t border-borderc pt-3 text-[15px] leading-relaxed text-muted">
        <span className="font-semibold text-textc">What I took from it: </span>
        {internshipData.takeaways.join(', ')}.
      </p>
    </div>
  );

  return content;
}
