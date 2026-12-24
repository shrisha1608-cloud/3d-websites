import type { ReactNode } from 'react';
import type { SectionId } from '@/lib/scrollState';

interface Props {
  id: SectionId;
  children: ReactNode;
  side?: 'left' | 'right' | 'full';
  className?: string;
  label?: string;
}

/** A pinned stage: the copy holds still while the scene behind it plays. */
export default function Section({ id, children, side = 'left', className = '', label }: Props) {
  return (
    <section id={id} className={`stage stage-${id} side-${side} ${className}`} aria-label={label}>
      <div className="stage-pin">{children}</div>
    </section>
  );
}
