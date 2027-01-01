/** Things done with your hands that take a moment, and can be broken off. Pure rules. */
import type { Vec } from '../gun/cast';
import type { ItemId } from '../loot/loot';
import { doing, overAndOver, type Deed } from './deeds';

export const USES = { search: 0.95, bandage: 1.7, pills: 1.1, eat: 2, drink: 1.8, /** Hammering: a board goes up, or one comes off something. */ board: 3.2, /** Cutting up an animal. */ cut: 2.4, /** Taking something apart: as long as that takes (`build/strip.ts`). */ strip: 3, /** A part goes on a weapon, or comes off: with your hands, or at a bench. */ fit: 3, bench: 5 } as const;
export type Using = keyof typeof USES;
export const USE_IDS = Object.keys(USES) as Using[];

export class Use {
  private what: Using | null = null; private t = 0; private long = 1; private how: Deed | null = null; private item: ItemId | undefined; /** Where the thing is that the hand goes to, in the world. */ private to: Vec | null = null;
  /** What the free hand is still doing after the thing is done, or shows for one that is done at once. */ private after: { how: Deed; t: number; item?: ItemId } | null = null;
  /** `how`: what the hand does, for a search. It takes as long as that takes. `long`: or as long as this (s). `to`: where the thing is. */
  start(what: Using, how: Deed | null = null, item?: ItemId, long?: number, to: Vec | null = null): boolean {
    if (this.what) return false; this.to = to;
    this.what = what; this.t = 0; this.how = what === 'search' ? how ?? 'rummage' : how; this.item = item; this.after = null; this.long = long ?? (what === 'search' && how ? doing(how).long * (doing(how).does || 1) : USES[what]); return true;
  }
  /** The hand shows it, and nothing waits for it. */
  touch(how: Deed, item?: ItemId, to: Vec | null = null) { if (!this.what) this.to = to, this.after = { how, t: 0, ...(item ? { item } : {}) }; }
  /** What came out of it is in the hand from now on. */
  holds(item: ItemId | undefined) { if (this.after && item) this.after.item = item; }
  stop() { this.what = null; this.after = null; }
  /** What, and 0 to 1 through it. */
  get now(): { what: Using; k: number } | null { return this.what && { what: this.what, k: Math.min(1, this.t / this.long) }; }
  /** Where the thing is that the hand goes to now. */
  get at(): Vec | null { return this.deed && this.to; }
  /** What the free hand is doing, and 0 to 1 through that. */
  get deed(): { how: Deed; k: number; item?: ItemId } | null {
    if (this.what === 'search' && this.how) return { how: this.how, k: this.reached(this.how), ...(this.item ? { item: this.item } : {}) };
    return this.after && { how: this.after.how, k: Math.min(1, this.after.t / doing(this.after.how).long), ...(this.after.item ? { item: this.after.item } : {}) };
  }
  /** How far through the deed the hand is. Something that takes longer than the hand does: it gets hold of it, and holds on. */
  private reached(how: Deed): number {
    const { long, does, beat } = doing(how); if (beat) return overAndOver(how, this.t, this.long);
    const k = Math.min(1, this.t / long), got = does * 0.65; if (this.long <= long * (does || 1) + 1e-6 || k < got) return k;
    return got + (does - got) * Math.min(1, (this.t - got * long) / (this.long - got * long));
  }
  /** What was just finished, or null. */
  update(dt: number): Using | null {
    if (this.after && (this.after.t += dt) >= doing(this.after.how).long) this.after = null;
    if (!this.what || (this.t += dt) < this.long) return null;
    const done = this.what; this.what = null; if (done === 'search' && this.how) this.after = { how: this.how, t: doing(this.how).beat ? doing(this.how).long * doing(this.how).does : Math.min(this.t, this.long, doing(this.how).long * (doing(this.how).does || 1)), ...(this.item ? { item: this.item } : {}) };
    return done;
  }
}
