import { useRef, type ReactNode } from 'react';
import { motion, useScroll } from 'framer-motion';

/**
 * The Journey's path, carried on through the rest of the page. A quiet line runs
 * beside every section and fills with lantern light as the visitor scrolls.
 */
export function Path({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 60%', 'end 60%'] });
  return (
    <div ref={ref} className="deep-sky relative">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-full">
        <div className="container-page relative h-full">
          <div className="path-line">
            <motion.div style={{ scaleY: scrollYProgress }} className="h-full w-full origin-top bg-warm" />
          </div>
        </div>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

/** A section heading, marked as a stop on the path. */
export function StopHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="path-stop relative mb-10 max-w-[680px] md:mb-14">
      <h2 className="font-display text-h2 font-semibold text-textc">{title}</h2>
      {children && <p className="mt-4 text-body text-muted md:text-lead">{children}</p>}
    </header>
  );
}
