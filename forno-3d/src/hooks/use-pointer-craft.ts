import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { scrollState } from '@/lib/scrollState';

/** Scene parallax, custom cursor ring and magnetic buttons: one listener for all three. */
export function usePointerCraft(ring: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = ring.current;
    const x = el && gsap.quickTo(el, 'x', { duration: 0.32, ease: 'power3' });
    const y = el && gsap.quickTo(el, 'y', { duration: 0.32, ease: 'power3' });
    const pulls = new WeakMap<HTMLElement, [gsap.QuickToFunc, gsap.QuickToFunc]>();
    let held: HTMLElement | null = null;
    let mode = '';

    const pull = (b: HTMLElement) => {
      let p = pulls.get(b);
      if (!p) {
        p = [gsap.quickTo(b, 'x', { duration: 0.45, ease: 'power3' }), gsap.quickTo(b, 'y', { duration: 0.45, ease: 'power3' })];
        pulls.set(b, p);
      }
      return p;
    };
    const release = () => {
      if (!held) return;
      const [px, py] = pull(held);
      px(0);
      py(0);
      held = null;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      scrollState.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      scrollState.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
      if (!fine) return;
      const t = e.target instanceof Element ? e.target : null;
      if (el && x && y) {
        x(e.clientX);
        y(e.clientY);
        const next = t?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? (t?.closest('a,button') ? 'link' : 'idle');
        if (next !== mode) {
          mode = next;
          el.dataset.mode = next;
          const word = el.firstElementChild;
          if (word) word.textContent = next === 'link' || next === 'idle' ? '' : next;
        }
      }
      if (calm) return;
      const m = t?.closest<HTMLElement>('[data-magnetic]') ?? null;
      if (m !== held) release();
      if (m) {
        held = m;
        const r = m.getBoundingClientRect();
        const [px, py] = pull(m);
        px((e.clientX - (r.left + r.width / 2)) * 0.18);
        py((e.clientY - (r.top + r.height / 2)) * 0.24);
      }
    };
    const leave = () => {
      release();
      scrollState.mouse.x = scrollState.mouse.y = 0;
      if (el) el.dataset.mode = mode = 'gone';
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [ring]);
}
