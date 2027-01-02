/** The blood a hurt deer leaves, and how you follow it: crouch by one spot, and the next one catches the light. Pure rules; `trailView.ts` draws it. */
import { HURT } from '../camp/numbers';
import type { Pt } from '../land/valley/types';
import type { Spill } from './herds';

/** `h`: when it fell (game hours). */
export type Drop = Spill & { h: number };
/** Never more spots than this, and two that follow each other are never further apart (m): else the same animal was hurt again, somewhere else. */
export const DROPS = 400, APART = 9;
const KEY = /^blood:(\d+):(\d+)$/, /** Only numbers above 0 are told well, so the map is moved over by this much (m). */ OVER = 5000, far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
export const dropKey = (d: Spill) => `blood:${d.i}:${d.n}`;

export class Trail {
  private all = new Map<string, Drop>();
  /** Goes up whenever there is something else to draw. */ turns = 0;
  /** The one that catches the light, and for how long still (s). */
  private lit: Drop | null = null; private left = 0;
  /** How clearly it does, 0 to 1. */ shine = 0;

  get drops(): Iterable<Drop> { return this.all.values(); }
  get size() { return this.all.size; }
  get next(): Drop | null { return this.shine > 0 ? this.lit : null; }
  add(d: Drop) { this.all.set(dropKey(d), d); while (this.all.size > DROPS) this.all.delete(this.all.keys().next().value!); this.turns++; }
  /** What dried up long ago is gone. */
  fade(hours: number) { for (const [k, d] of this.all) if (hours - d.h > HURT.dries || d.h > hours + 1) { this.all.delete(k); this.turns++; } }
  /** The next one after this on the same trail. */
  after(d: Spill): Drop | null { const n = this.all.get(`blood:${d.i}:${d.n + 1}`); return n && far(n, d) < APART ? n : null; }
  private first(d: Spill) { const b = this.all.get(`blood:${d.i}:${d.n - 1}`); return !b || far(b, d) >= APART; }
  /** The nearest one here. */
  near(at: Pt, reach: number): Drop | null { let best: Drop | null = null, least = reach; for (const d of this.all.values()) { const k = far(d, at); if (k < least) { least = k; best = d; } } return best; }
  /** `low`: you crouch. `helps`: the switch in the settings. */
  update(dt: number, at: Pt, low: boolean, helps: boolean) {
    if (!helps) { this.lit = null; this.shine = 0; return; }
    if (low && this.all.size) {
      const by = this.near(at, HURT.near), to = by ? this.after(by) : this.start(at); if (to && to !== this.lit) { this.lit = to; this.shine = 0; } if (to) this.left = HURT.shows; else if (by) this.left = 0;
    }
    this.left = Math.max(0, this.left - dt); this.shine = Math.max(0, Math.min(1, this.shine + (this.left > 0 ? dt * 2.5 : -dt * 1.5))); if (!this.shine && !this.left) this.lit = null;
  }
  /** You crouch where you hit it: the first spot is the one to see. */
  private start(at: Pt): Drop | null { let best: Drop | null = null, least: number = HURT.first; for (const d of this.all.values()) { const k = far(d, at); if (k < least && this.first(d)) { least = k; best = d; } } return best; }

  // for the other player: the spots are told like everything else that changed (`world/shared.ts`)
  rows(): [string, number[]][] { return [...this.all.values()].map((d) => [dropKey(d), this.row(d)]); }
  private row(d: Drop) { return [d.x + OVER, d.z + OVER, d.h].map((v) => Math.round(v * 100) / 100); }
  get(key: string): number[] | undefined { const d = this.all.get(key); return d && this.row(d); }
  /** What the other one tells of. Null if it is not a spot of blood at all. */
  hear(key: string, v: readonly number[]): boolean | null { const k = KEY.exec(key); if (!k) return null; if (v.length !== 3) return false; this.add({ i: Number(k[1]), n: Number(k[2]), x: v[0] - OVER, z: v[1] - OVER, h: v[2] }); return true; }
}
