import { FULL_NAME, PHOTO } from '../data/profile';
import { cn } from '../utils/cn';

interface PolaroidFrameProps {
  tilt?: string;
  caption?: string;
  floating?: boolean;
  className?: string;
}

export function PolaroidFrame({
  tilt = '-2deg',
  caption = 'Research · Build · Ship',
  floating = true,
  className,
}: PolaroidFrameProps) {
  return (
    <div
      className={cn(
        'relative w-[220px] sm:w-[248px] lg:w-[262px] rounded-sm bg-[#F8F6F1] p-3 pb-8 shadow-polaroid select-none',
        floating && 'animate-polaroid-float',
        className
      )}
      style={{ ['--polaroid-tilt' as string]: tilt, transform: `rotate(${tilt})` }}
    >
      {/* Subtle translucent tape strip (teal system) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-16 rotate-[-2deg] rounded-[2px] border border-accent/30 bg-accent/20 backdrop-blur-[2px]"
      />

      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] flex items-center justify-center"
        style={{
          background:
            'radial-gradient(circle at 30% 25%, rgba(94, 234, 212, 0.24), transparent 62%), linear-gradient(155deg, #0F262A 0%, #0A171A 100%)',
        }}
      >
        {PHOTO ? (
          <img
            src={PHOTO}
            alt={`Portrait of ${FULL_NAME}`}
            className="h-full w-full object-cover object-top"
            loading="eager"
          />
        ) : (
          <div className="flex flex-col items-center justify-center select-none">
            <span
              className="font-display text-6xl sm:text-7xl font-semibold tracking-tight text-gradient"
              aria-label={`Initials for ${FULL_NAME}`}
            >
              SH
            </span>
            <span
              aria-hidden="true"
              className="mt-3 h-px w-10 bg-gradient-to-r from-transparent via-accent/60 to-transparent"
            />
          </div>
        )}
      </div>

      <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#0F2A2E]/70 leading-none">
        {caption}
      </p>
    </div>
  );
}
