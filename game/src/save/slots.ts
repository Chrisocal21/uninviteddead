/**
 * Five games side by side in this browser (docs/TWO_LANES.md). Each has its save, the one before it and the notes on its phone under names of its own, so a new game never touches another.
 * The first keeps the names from when there was only one: whoever had a game has it in slot 1. Pure rules, no page.
 */
import { erase, load, type Save } from './save';
import { levelOf, type LevelId } from '../life/level';
import { whoOf, type Who } from '../friend/duo';

export const SLOTS = 5;
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const LAST = 'uninvited-dead:last-slot', NOTES = 'uninvited-dead:notes', about = (n: number) => `uninvited-dead:slot-info:${n}`;
const slotOf = (v: unknown): number | null => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= SLOTS ? n : null; };
/** What something is called in slot `n`. */
export const named = (key: string, n: number) => (n === 1 ? key : `${key}:${n}`);

/** The browser's store as one game sees it. `use`: from now on it is that slot. */
export class Shelf implements Store {
  constructor(private readonly store: Store, private at = 1) {}
  get slot() { return this.at; }
  use(n: number) { this.at = n; }
  getItem(k: string) { return this.store.getItem(named(k, this.at)); }
  setItem(k: string, v: string) { this.store.setItem(named(k, this.at), v); }
  removeItem(k: string) { this.store.removeItem(named(k, this.at)); }
}

/** `played`: when, by the clock on the wall (ms). `picture`: a small one, as an address. */
export type Slot = { n: number; save: Save | null; played: number | null; picture: string | null };
const infoOf = (store: Store, n: number): { played: number | null; picture: string | null } => {
  try { const v = JSON.parse(store.getItem(about(n)) ?? 'null') as { played?: unknown; picture?: unknown } | null, p = v?.picture; return { played: typeof v?.played === 'number' && Number.isFinite(v.played) ? v.played : null, picture: typeof p === 'string' && p.startsWith('data:image/') ? p : null }; } catch { return { played: null, picture: null }; }
};
export const slotAt = (store: Store, n: number): Slot => ({ n, save: load(new Shelf(store, n)), ...infoOf(store, n) });
export const slotsOf = (store: Store): Slot[] => Array.from({ length: SLOTS }, (_, i) => slotAt(store, i + 1));
/** The one played last, if there is still a game in it, or else the one that was played most recently. Null: there is none at all. */
export function lastSlot(store: Store): number | null {
  const said = slotOf(get(store, LAST)), all = slotsOf(store).filter((s) => s.save); return all.find((s) => s.n === said)?.n ?? all.sort((a, b) => (b.played ?? 0) - (a.played ?? 0))[0]?.n ?? null;
}
export const firstFree = (store: Store): number | null => slotsOf(store).find((s) => !s.save)?.n ?? null;
const get = (store: Store, k: string) => { try { return store.getItem(k); } catch { return null; } };
/** This game was just kept. Without a picture it holds on to the one it had; and if there is no room for a picture, it goes without. */
export function touch(store: Store, n: number, now: number, picture?: string | null): void {
  try { store.setItem(LAST, String(n)); store.setItem(about(n), JSON.stringify({ played: now, picture: picture ?? infoOf(store, n).picture })); } catch { try { store.setItem(about(n), JSON.stringify({ played: now, picture: null })); } catch { /* the save itself is what counts */ } }
}
/** Gone for good: the player said so. */
export function clear(store: Store, n: number): void { const s = new Shelf(store, n); erase(s); try { s.removeItem(NOTES); store.removeItem(about(n)); if (get(store, LAST) === String(n)) store.removeItem(LAST); } catch { /* nothing was kept */ } }

/** What the page is to do as soon as it has loaded again: go on with a game, or begin one. It is said once, and then forgotten. */
export type Intent = { slot: number; fresh: { who: Who; level: LevelId } | null; /** Straight in, without the menu in between. */ go: boolean };
const WANTED = 'uninvited-dead:wanted';
export function want(once: Store, i: Intent): boolean { try { once.setItem(WANTED, JSON.stringify(i)); return true; } catch { return false; } }
export function wanted(once: Store | null): Intent | null {
  try {
    const v = JSON.parse(once?.getItem(WANTED) ?? 'null') as { slot?: unknown; go?: unknown; fresh?: { who?: unknown; level?: unknown } | null } | null; once?.removeItem(WANTED); const slot = slotOf(v?.slot); if (!v || slot === null) return null;
    return { slot, go: v.go === true, fresh: v.fresh ? { who: whoOf(v.fresh.who), level: levelOf(v.fresh.level) } : null };
  } catch { return null; }
}
/** When that was, in words. `now`, `then`: ms. */
export function ago(then: number | null, now: number): string {
  if (then === null) return ''; const m = Math.max(0, Math.round((now - then) / 60000)), many = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'} ago`;
  return m < 2 ? 'Just now' : m < 60 ? many(m, 'minute') : m < 1440 ? many(Math.round(m / 60), 'hour') : m < 1440 * 30 ? many(Math.round(m / 1440), 'day') : new Date(then).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
