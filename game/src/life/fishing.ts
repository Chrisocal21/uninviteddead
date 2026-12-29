/** Fishing with a rod: cast, wait, and pull when the float goes under. Pure rules, no drawing (`fishingView.ts` draws it). */
import type { Pt } from '../land/valley/types';

/** How deep it has to be (m), and how near and far the float goes. */
export const DEEP = 0.45, NEAR = 3.5, FAR = 8;
/** How long a bite takes to come (s), how long you have to pull, and how much longer each fish out of the same water makes it. */
export const WAIT: readonly [number, number] = [5, 14], PULL = 1.4, TIRES = 0.35;
/** How near counts as the same water (m), and game hours until it has rested. */
const SAME = 30, RESTS = 8;
/** Where the float lands when you look this way, or null with no deep water there. */
export function castAt(from: { x: number; z: number; yaw: number }, depthAt: (x: number, z: number) => number): Pt | null {
  let best: Pt | null = null, most = DEEP;
  for (let d = NEAR; d <= FAR; d += 0.75) { const p = { x: from.x - Math.sin(from.yaw) * d, z: from.z - Math.cos(from.yaw) * d }, deep = depthAt(p.x, p.z); if (deep > most + 0.02) { most = deep; best = p; } }
  return best;
}
/** They feed at first light and at dusk. */
export const feeding = (hour: number) => (hour >= 4.5 && hour < 9) || (hour >= 17.5 && hour < 21.5);
export type Caught = Pt & { hours: number };
/** How many you had from this water lately. */
export const tired = (caught: Caught[], p: Pt, now: number) => caught.filter((c) => now - c.hours < RESTS && Math.hypot(c.x - p.x, c.z - p.z) < SAME).length;
export class Line {
  /** `bite`: how long you still have (s), or null while you wait. */
  bite: number | null = null; private left: number;
  constructor(readonly at: Pt, hour: number, before: number, private rnd: () => number = Math.random) { this.wait = (feeding(hour) ? 0.6 : 1) * (1 + TIRES * before); this.left = this.again(); }
  private wait: number;
  private again() { return (WAIT[0] + this.rnd() * (WAIT[1] - WAIT[0])) * this.wait; }
  /** What just happened: one took it, or let go again. */
  update(dt: number): 'bite' | 'gone' | null {
    if (this.bite !== null) { this.bite -= dt; if (this.bite > 0) return null; this.bite = null; this.left = this.again(); return 'gone'; }
    this.left -= dt; if (this.left > 0) return null;
    this.bite = PULL; return 'bite';
  }
  /** You pull it in: is there one on it? */
  pull(): boolean { return this.bite !== null; }
}
