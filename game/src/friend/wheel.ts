/** Pointing at one of the orders that stand in a ring round the middle of your screen. Pure rules, no page. */

/** How far out you have to point before one is picked, and how far out it goes (px of the mouse). */
const DEAD = 26, FAR = 90;
/** Which of `n`, the first at the top and on round to the right, or null in the middle. `x`: right, `y`: down. */
export function pointed(x: number, y: number, n: number, dead = DEAD): number | null {
  if (Math.hypot(x, y) < dead) return null;
  return Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * n + n) % n;
}
/** Where that one stands: right and down, out of 1. */
export const place = (i: number, n: number) => ({ x: Math.sin((i / n) * 2 * Math.PI), y: -Math.cos((i / n) * 2 * Math.PI) });

export class Pointer {
  x = 0; y = 0;
  constructor(readonly n: number) {}
  clear() { this.x = this.y = 0; }
  /** The mouse moved. It never gets further out than the ring, so turning back is quick. */
  move(dx: number, dy: number) { this.x += dx; this.y += dy; const d = Math.hypot(this.x, this.y); if (d > FAR) { this.x *= FAR / d; this.y *= FAR / d; } }
  /** A stick, -1 to 1. Letting go of it leaves you where you pointed. */
  stick(x: number, y: number) { if (Math.hypot(x, y) > 0.5) { const d = Math.hypot(x, y); this.x = (x / d) * FAR; this.y = (y / d) * FAR; } }
  get at() { return pointed(this.x, this.y, this.n); }
}
