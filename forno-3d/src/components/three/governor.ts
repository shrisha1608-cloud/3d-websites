import type { Quality } from '@/lib/quality';

const TARGET = 1 / 50;

/**
 * Watches real frame times and trades detail for speed within about half a second.
 * It only ever steps down, so the picture never flickers between settings.
 */
export class FrameGovernor {
  private sum = 0;
  private n = 0;
  private skip = 6;
  private dpr: number;
  private lens: boolean;
  private shadows: boolean;
  private readonly locked: boolean;
  private readonly act: { setDpr: (v: number) => void; dropLens: () => void; dropShadows: () => void };

  constructor(q: Quality, act: FrameGovernor['act']) {
    this.act = act;
    this.lens = q.effects;
    this.shadows = q.shadow > 0;
    this.dpr = Math.min(q.dpr, window.devicePixelRatio || 1);
    this.locked = new URLSearchParams(window.location.search).has('quality');
  }

  /** The tab was hidden or something else stalled the page: do not count it. */
  pause() {
    this.skip = 4;
    this.sum = this.n = 0;
  }

  tick(dt: number) {
    if (this.locked) return;
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.sum += dt;
    this.n++;
    if (this.n < 24 && this.sum < 0.6) return;
    const avg = this.sum / this.n;
    this.sum = this.n = 0;
    if (avg <= TARGET * 1.12) return;
    this.skip = 3;
    if (this.lens) {
      this.lens = false;
      this.act.dropLens();
      if (avg < 1 / 30) return;
    }
    if (this.dpr > 0.5) {
      // pixels are the cost, so jump straight to roughly the right number of them
      const jump = Math.max(0.55, Math.min(0.88, Math.sqrt(TARGET / avg)));
      this.dpr = Math.max(0.5, this.dpr * jump);
      this.act.setDpr(this.dpr);
    } else if (this.shadows) {
      this.shadows = false;
      this.act.dropShadows();
    }
  }
}
