/** When a companion sits down by a fire, and when they point something out. Pure rules, no drawing. */
import type { Clip } from '../body/clips';
import type { Pt } from '../land/valley/types';

/** How near a fire has to be (m), how far from its middle they sit, how long all has to be quiet first (s), and how fast they sit down, and get up when they have to hurry. */
export const REST = { near: 4.5, from: 1.45, quiet: 6, down: 1.3, up: 1.5, quick: 3 };
export type Whole = { move: Extract<Clip, 'rise' | 'warm' | 'get_up'>; /** How far into it (s). */ at: number };

/** Sitting down by the fire, sitting there, getting up again. `long`: how long the recorded getting up takes. */
export class Rest {
  private phase: 'no' | 'down' | 'on' | 'up' = 'no'; private t = 0; private quiet = 0;
  constructor(private long = 3) {}
  /** Not standing: they stay where they are. */
  get on() { return this.phase !== 'no'; }
  /** All has been quiet for long enough to sit. */
  get ready() { return this.quiet >= REST.quiet; }
  /** `may`: nothing to do and nothing wrong. `there`: at their spot by the fire and turned to it. `hurry`: up, now. */
  update(dt: number, may: boolean, there: boolean, hurry: boolean): void {
    this.quiet = may ? this.quiet + dt : 0; this.t += dt * (this.phase === 'down' ? REST.down : this.phase === 'up' ? (hurry ? REST.quick : REST.up) : 1);
    if (this.phase === 'no' && this.ready && there) { this.phase = 'down'; this.t = 0; }
    else if (this.phase === 'down') { if (!may) { this.phase = 'up'; this.t = Math.max(0, this.long - this.t); } else if (this.t >= this.long) { this.phase = 'on'; this.t = 0; } }
    else if (this.phase === 'on') { if (!may) { this.phase = 'up'; this.t = 0; } }
    else if (this.phase === 'up' && this.t >= this.long) { this.phase = 'no'; this.quiet = 0; }
  }
  stop() { this.phase = 'no'; this.quiet = 0; }
  /** What their whole body does, or null when they stand. */
  get shows(): Whole | null { return this.phase === 'no' ? null : this.phase === 'on' ? { move: 'warm', at: this.t } : { move: 'rise', at: this.phase === 'down' ? Math.max(0, this.long - this.t) : this.t }; }
}
/** Where to sit by this fire: on the side they are on. */
export const seatBy = (fire: Pt, me: Pt): Pt => { const x = me.x - fire.x, z = me.z - fire.z, d = Math.hypot(x, z) || 1; return { x: fire.x + (x / d) * REST.from, z: fire.z + (z / d) * REST.from }; };

/** They point at the dead you may not have seen: how near and far off (m), how long (s), and how long before the next time. */
export const POINT = { near: 9, far: 32, long: 2.9, again: 45 };
/** The nearest one worth pointing at that has not noticed anybody. */
export function worthPointing<F extends Pt & { hunts: boolean }>(me: Pt, foes: readonly F[], told: { has(f: F): boolean }, sees: (f: F) => boolean): F | null {
  if (foes.some((f) => f.hunts)) return null; let best: F | null = null, near = POINT.far;
  for (const f of foes) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d > POINT.near && d < near && !told.has(f) && sees(f)) { near = d; best = f; } }
  return best;
}
