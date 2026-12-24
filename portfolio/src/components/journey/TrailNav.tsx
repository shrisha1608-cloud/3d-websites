import { useMemo } from 'react';
import { destinations } from '../../data/journey';
import { cn } from '../../utils/cn';
import { LAST_STOP, trailElevation } from './world/places';

interface TrailNavProps {
  activeStop: number;
  highlighted: Set<number>;
  onJump: (stop: number) => void;
}

const STEPS = 14;

/**
 * The trail drawn as an elevation profile. Its height at each stop is the real
 * height of that island, so the climb to the observatory reads at a glance.
 * The stage sets --trail-x and --trail-y while scrolling.
 */
export function TrailNav({ activeStop, highlighted, onJump }: TrailNavProps) {
  const { line, area } = useMemo(() => {
    const pts = Array.from({ length: LAST_STOP * STEPS + 1 }, (_, i) => {
      const stop = i / STEPS;
      return `${((stop / LAST_STOP) * 100).toFixed(2)},${((1 - trailElevation(stop)) * 100).toFixed(2)}`;
    });
    return { line: `M${pts.join('L')}`, area: `M${pts.join('L')}L100,130L0,130Z` };
  }, []);

  const stops = [
    { name: 'Aerial view', short: 'Start' },
    ...destinations.map((d) => ({ name: `${d.number} ${d.name}`, short: d.shortName })),
    { name: 'Full journey', short: 'Overview' },
  ];

  return (
    <nav aria-label="Journey destinations" className="relative mx-5 h-[76px] sm:mx-12 md:h-[92px]">
      <div className="pointer-events-none absolute inset-x-0 top-2 h-[34px] md:h-[42px]" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <path d={area} fill="var(--accent)" opacity="0.07" />
          <path d={line} fill="none" stroke="var(--text)" strokeOpacity="0.38" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute -inset-y-3 left-0 overflow-hidden" style={{ width: 'calc(var(--trail-x, 0) * 100%)' }}>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute bottom-3 left-0 top-3 h-[calc(100%-24px)] overflow-visible"
            style={{ width: 'calc(100% / max(var(--trail-x, 0), 0.0001))' }}
          >
            <path d={line} fill="none" stroke="var(--warm)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
      <ol>
        {stops.map((s, stop) => {
          const active = stop === activeStop;
          const end = stop === 0 || stop === LAST_STOP;
          return (
            <li key={s.name}>
              <button
                type="button"
                onClick={() => onJump(stop)}
                aria-label={s.name.includes(s.short) ? s.name : `${s.short}: ${s.name}`}
                aria-current={active ? 'step' : undefined}
                className="group absolute inset-y-0 w-[11.1%] -translate-x-1/2 rounded-xl"
                style={{ left: `${(stop / LAST_STOP) * 100}%` }}
              >
                <span className="absolute inset-x-0 top-2 h-[34px] md:h-[42px]" aria-hidden="true">
                  <span
                    className={cn(
                      'absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-transform duration-200 group-hover:scale-125',
                      end ? 'h-1.5 w-1.5 border-textc/60 bg-textc/60' : 'h-3 w-3 bg-bg',
                      !end && (active ? 'border-warm bg-warm' : 'border-textc/80 group-hover:border-accent'),
                      highlighted.has(stop) && 'ring-4 ring-accent/50'
                    )}
                    style={{ top: `${(1 - trailElevation(stop)) * 100}%` }}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] transition-colors md:text-[13px]',
                    active ? 'font-semibold text-textc' : 'hidden text-muted group-hover:text-textc md:block',
                    end && 'hidden lg:block'
                  )}
                >
                  {s.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <span className="pointer-events-none absolute inset-x-0 top-2 h-[34px] md:h-[42px]" aria-hidden="true">
        <span
          className="absolute h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-warm/80"
          style={{ left: 'calc(var(--trail-x, 0) * 100%)', top: 'calc((1 - var(--trail-y, 0)) * 100%)' }}
        />
      </span>
    </nav>
  );
}
