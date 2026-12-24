import { useState } from 'react';
import type { ArchNode } from '../data/projects';
import { cn } from '../utils/cn';

interface InteractiveArchitectureProps {
  nodes: ArchNode[];
  note?: string;
}

const STATUS: Record<ArchNode['status'], { label: string; dot: string }> = {
  implemented: { label: 'Built', dot: 'bg-accent' },
  prototype: { label: 'In progress', dot: 'bg-warm' },
  planned: { label: 'Planned', dot: 'border-2 border-warm bg-bg' },
};

/** The stages of a project as a path. One stage is open at a time, in place. */
export function InteractiveArchitecture({ nodes, note }: InteractiveArchitectureProps) {
  const [open, setOpen] = useState<string>(nodes[0]?.id ?? '');
  return (
    <div>
      {note && <p className="mb-3 text-[15px] text-muted">{note}</p>}
      <ol className="relative">
        <span aria-hidden="true" className="absolute bottom-7 left-[6px] top-7 w-0.5 bg-borderc" />
        {nodes.map((node) => {
          const isOpen = node.id === open;
          const status = STATUS[node.status];
          return (
            <li key={node.id} className="relative pl-8">
              <span aria-hidden="true" className={cn('absolute left-0 top-[21px] h-3.5 w-3.5 rounded-full ring-4 ring-bg', status.dot)} />
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? '' : node.id)}
                className="group flex min-h-[56px] w-full items-center justify-between gap-3 py-2 text-left"
              >
                <span>
                  <span className={cn('block text-body font-semibold leading-snug transition-colors group-hover:text-accent', isOpen ? 'text-accent' : 'text-textc')}>
                    {node.label}
                  </span>
                  <span className="block text-small text-muted">{node.detail}</span>
                </span>
                {node.status !== 'implemented' && <span className="shrink-0 text-small text-warm">{status.label}</span>}
              </button>
              {isOpen && (
                <p className="pb-4 pr-2 text-[15px] leading-relaxed text-textc/90">
                  {node.explanation ?? node.detail}
                  {node.tech && <span className="mt-1 block text-small text-muted">{node.tech}</span>}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
