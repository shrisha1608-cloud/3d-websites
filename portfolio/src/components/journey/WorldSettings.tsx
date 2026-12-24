import { useEffect, useRef, useState } from 'react';
import { Settings2 } from 'lucide-react';
import type { QualityChoice } from './world/quality';

const OPTIONS: { value: QualityChoice; label: string; note: string }[] = [
  { value: 'auto', label: 'Auto', note: 'Adjusts to this device' },
  { value: 'high', label: 'High', note: 'Best light and shadows' },
  { value: 'balanced', label: 'Balanced', note: 'Lighter effects' },
  { value: 'mobile', label: 'Mobile', note: 'Fastest' },
];

/** A small settings button. The picture quality choices open below it. */
export function WorldSettings({ choice, onChoose }: { choice: QualityChoice; onChoose: (next: QualityChoice) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div ref={root} className="relative" onKeyDown={(e) => open && e.key.startsWith('Arrow') && e.stopPropagation()}>
      <button
        ref={button}
        type="button"
        aria-label="3D settings"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="btn btn-ghost btn-sm w-11 !px-0"
      >
        <Settings2 className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {open && (
        <fieldset className="card absolute right-0 top-[52px] w-[232px] p-2">
          <legend className="sr-only">Picture quality</legend>
          <p aria-hidden="true" className="px-3 pb-1 pt-1.5 text-small font-semibold text-textc">Picture quality</p>
          {OPTIONS.map((o) => (
            <label
              key={o.value}
              className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 transition-colors hover:bg-surface-strong has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="radio"
                name="journey-quality"
                value={o.value}
                checked={choice === o.value}
                onChange={() => onChoose(o.value)}
                className="h-4 w-4 shrink-0 accent-[rgb(var(--warm-rgb))] outline-none"
              />
              <span>
                <span className="block text-[15px] font-medium leading-tight text-textc">{o.label}</span>
                <span className="block text-small leading-tight text-muted">{o.note}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
