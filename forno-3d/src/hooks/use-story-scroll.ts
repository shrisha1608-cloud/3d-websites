import { useEffect, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { beatAt, measureSections, scrollState } from '@/lib/scrollState';
import { ui } from '@/lib/store';

gsap.registerPlugin(ScrollTrigger);

const COMPACT = '(max-width: 820px), (max-aspect-ratio: 9/10)';

/** Drives the story clock and the copy reveals. Returns the section currently on stage. */
export function useStoryScroll(page: RefObject<HTMLElement | null>, story: RefObject<HTMLElement | null>) {
  const [section, setSection] = useState(0);

  useEffect(() => {
    if (!page.current || !story.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia(COMPACT);
    const read = () => {
      scrollState.reduced = calm.matches;
      scrollState.compact = compact.matches;
    };
    read();

    let current = -1;
    const sync = () => {
      const b = beatAt(window.scrollY);
      scrollState.beat = b;
      const s = Math.min(12, Math.floor(b + 0.4));
      if (s === current) return;
      current = s;
      setSection(s);
      // leaving the lab closes whatever was open there
      if (s !== 1) ui.set({ ingredient: null, hoverIngredient: null });
      if (s !== 9) ui.set({ hoverPizza: null });
    };
    const remeasure = () => {
      read();
      measureSections();
      sync();
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: story.current, start: 'top top', end: 'bottom top', onUpdate: sync, onRefresh: remeasure });
      if (calm.matches) return;
      gsap.utils.toArray<HTMLElement>('.stage').forEach((stage) => {
        const lines = stage.querySelectorAll('.line-in');
        const rest = stage.querySelectorAll('[data-fade]');
        const tl = gsap.timeline({
          scrollTrigger: { trigger: stage, start: 'top 45%', end: 'bottom 55%', toggleActions: 'play reverse play reverse' },
        });
        if (lines.length) tl.fromTo(lines, { yPercent: 112 }, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.07 }, 0);
        if (rest.length) tl.fromTo(rest, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out', stagger: 0.06 }, 0.18);
      });
    }, page);

    remeasure();
    // late font swaps can change section heights
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => undefined);
    calm.addEventListener('change', read);
    compact.addEventListener('change', remeasure);
    return () => {
      ctx.revert();
      calm.removeEventListener('change', read);
      compact.removeEventListener('change', remeasure);
    };
  }, [page, story]);

  return section;
}
