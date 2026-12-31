/** What is the same for two players: doors, windows, boards, and the places that were looked through. What changed on one computer is told to the other, whatever changed it: a hammer, a hand or one of the dead. Pure rules. */
import type { Way } from './ways';

/** Two changes to the same thing within this long may have crossed on the way (s). */
export const CROSSED = 1;
/** Things by name, and how each of them is. */
export class Same<T> {
  /** As the other one knows them. */ private known: Map<string, T>; /** Those that were ever not as in the beginning. */ private touched = new Set<string>(); private sent = new Map<string, number>();
  /** `put`: makes it so here. False if there is no such thing. */
  constructor(private now: () => Iterable<readonly [string, T]>, private get: (key: string) => T | undefined, private put: (key: string, v: T) => boolean | void, private same: (a: T, b: T) => boolean = Object.is, /** What is told of a thing that is not there any more. Without it, nothing is. */ private gone?: T) { this.known = new Map(now()); }
  /** What changed here since the other one was last told. */
  changes(at = 0): [string, T][] {
    const out: [string, T][] = [], here = this.gone === undefined ? null : new Set<string>(); for (const [k, v] of this.now()) { here?.add(k); const was = this.known.get(k); if (was !== undefined && this.same(v, was)) continue; this.known.set(k, v); this.touched.add(k); this.sent.set(k, at); out.push([k, v]); }
    if (here) for (const [k, was] of this.known) if (!here.has(k) && was !== this.gone) { this.known.set(k, this.gone!); this.touched.add(k); this.sent.set(k, at); out.push([k, this.gone!]); }
    return out;
  }
  /** Everything that ever changed, for somebody who has just come. */
  all(at = 0): (readonly [string, T])[] { this.changes(at); return [...this.now(), ...(this.gone === undefined ? [] : [...this.known].filter(([, v]) => v === this.gone))].filter(([k]) => this.touched.has(k) && this.sent.set(k, at)); }
  /** What the other one says: which of them changed, and how they were. `lead`: it is your game. Then you say it once more if it may have crossed with yours, so both end up with the same. */
  hear(news: readonly (readonly [string, T])[], at = 0, lead = false): { key: string; was: T | undefined; now: T }[] {
    return news.flatMap(([key, now]) => {
      const was = this.get(key), same = was !== undefined && this.same(now, was); if (!same && this.put(key, now) === false) return [];
      this.touched.add(key); if (lead && at - (this.sent.get(key) ?? -Infinity) < CROSSED) this.known.delete(key); else this.known.set(key, now); return same ? [] : [{ key, was, now }];
    });
  }
}

/** The same inside, for lists of numbers and stacks. */
export const equal = <T>(a: T, b: T) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** How something that stands about is, in short. Null: it is gone. */
export type Row = readonly unknown[] | null;

/** How a door or a window is. `open`: null for a window. */
export type WayNow = { key: string; boards: number; hurt: number; glass: boolean; open: boolean | null; broken: boolean; /** How old its boards are (days), if they are. */ old?: number };
export const nowOf = (w: Way): WayNow => ({ key: w.key, boards: w.boards, hurt: Math.round(w.hurt * 100) / 100, glass: w.glass, open: w.door ? w.door.open : null, broken: !!w.door?.broken, ...(w.boards && w.old ? { old: Math.round(w.old * 100) / 100 } : {}) });
/** The days go by for both, so what the boards age by themselves is not told: only when it is a day off, after a patch or a night only one of you slept through. */
const alike = (a: WayNow, b: WayNow) => Math.abs((a.old ?? 0) - (b.old ?? 0)) < 1 && a.boards === b.boards && a.hurt === b.hurt && a.glass === b.glass && a.open === b.open && a.broken === b.broken;
export class Shared {
  private by: Map<string, Way>; private all_: Same<WayNow>;
  constructor(ways: Way[]) {
    this.by = new Map(ways.map((w) => [w.key, w]));
    this.all_ = new Same<WayNow>(() => ways.map((w) => [w.key, nowOf(w)] as const), (k) => { const w = this.by.get(k); return w && nowOf(w); }, (k, n) => {
      const w = this.by.get(k); if (!w) return false; w.boards = n.boards; w.hurt = n.hurt; w.glass = n.glass; w.old = n.old ?? 0; if (w.door) { w.door.open = !!n.open; if (n.broken || w.door.broken !== undefined) w.door.broken = n.broken; } return true;
    }, alike);
  }
  changes(at = 0): WayNow[] { return this.all_.changes(at).map(([, n]) => n); }
  all(at = 0): WayNow[] { return this.all_.all(at).map(([, n]) => n); }
  hear(news: readonly WayNow[], at = 0, lead = false): { way: Way; was: WayNow }[] { return this.all_.hear(news.map((n) => [n.key, n] as const), at, lead).map(({ key, was }) => ({ way: this.by.get(key)!, was: was! })); }
}
