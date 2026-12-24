import { ArrowRight } from 'lucide-react';
import type { ArchNode } from '../data/projects';

interface ArchitectureDiagramProps {
  nodes: ArchNode[];
  compact?: boolean;
}

export function ArchitectureDiagram({ nodes, compact = false }: ArchitectureDiagramProps) {
  return (
    <div
      className={
        compact
          ? 'grid grid-cols-2 sm:grid-cols-3 gap-2'
          : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
      }
    >
      {nodes.map((node, idx) => (
        <div
          key={node.label}
          className="relative flex items-center gap-2 rounded-xl border border-borderc bg-bg-elevated/90 px-3 py-2.5"
        >
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[10px] font-semibold text-accent">
            {idx + 1}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-snug text-textc">{node.label}</p>
            {!compact && <p className="text-[11px] leading-snug text-muted">{node.detail}</p>}
          </div>
          {compact && idx < nodes.length - 1 && (
            <ArrowRight
              aria-hidden="true"
              className="hidden sm:block absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 h-3 w-3 text-accent/70"
            />
          )}
        </div>
      ))}
    </div>
  );
}
