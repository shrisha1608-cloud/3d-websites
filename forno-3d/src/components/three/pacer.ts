import type { Quality } from '@/lib/quality';
import { scrollState } from '@/lib/scrollState';
import { ui } from '@/lib/store';

/** Seconds between frames when only ambient motion is left on screen. */
const IDLE: Record<Quality['tier'], number> = { high: 0, medium: 1 / 30, low: 1 / 30, software: 1 / 8 };
/** Nothing here benefits from more than 60 frames a second. */
const FULL = 1 / 62;

/** Decides whether this display frame is worth drawing. */
export class Pacer {
  private owed = 0;
  private calm = 0;
  private x = 0;
  private y = 0;
  private readonly idle: number;

  constructor(q: Quality) {
    this.idle = IDLE[q.tier];
  }

  /** Returns the time step to draw with, or 0 to leave the last picture up. */
  due(dt: number): number {
    this.owed += dt;
    const { mouse, beat, smooth, reduced } = scrollState;
    const u = ui.get();
    const busy =
      mouse.x !== this.x || mouse.y !== this.y || (!reduced && Math.abs(beat - smooth) > 0.0005) ||
      !!(u.hoverIngredient ?? u.ingredient ?? u.hoverPizza ?? u.pizza);
    this.x = mouse.x;
    this.y = mouse.y;
    this.calm = busy ? 0 : this.calm + dt;
    // let springs and easing settle before slowing down
    const gap = this.calm > 2.5 && this.idle ? this.idle : FULL;
    if (this.owed < gap - 0.002) return 0;
    const step = this.owed;
    this.owed = 0;
    return step;
  }
}
