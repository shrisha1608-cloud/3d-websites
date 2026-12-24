import { STAGES } from '@/lib/data';
import { BEAT, type SectionId } from '@/lib/scrollState';

/** Where you are in the making of the pizza. Only shown while it is being made. */
export default function StageRail({ section, go }: { section: number; go: (id: SectionId) => void }) {
  const on = section >= BEAT.dough && section <= BEAT.final;
  return (
    <aside className="progress-rail" data-on={on} aria-label="Pizza stages" inert={!on}>
      {STAGES.map((s) => {
        const i = BEAT[s.section];
        return (
          <button key={s.n} data-state={i === section ? 'now' : i < section ? 'done' : 'next'} aria-current={i === section ? 'step' : undefined} onClick={() => go(s.section)}>
            <span>{s.n}</span>
            {s.label}
          </button>
        );
      })}
    </aside>
  );
}
