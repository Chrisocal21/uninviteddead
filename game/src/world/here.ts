/** Which place this page is about: the one your save is in. Going to another one loads the page again. */
import { load, type Save } from '../save/save';
import { brief } from '../save/brief';
import { shelfWith, startOf } from '../save/starts';
import { ROOM } from '../net/address';
import { Shelf, firstFree, lastSlot, slotAt, wanted, type Intent, type Store } from '../save/slots';
import type { PlaceId } from './places';

/** Null where the browser keeps nothing: it still plays. A room forgets everything with the page, and so does a start with a name while we work on it. */
const start = import.meta.env.DEV && typeof location !== 'undefined' ? startOf(location.search) : null;
const kept = (which: 'localStorage' | 'sessionStorage'): Storage | null => { try { return typeof window === 'undefined' ? null : window[which] ?? null; } catch { return null; } };
/** Where the five games are kept (`save/slots.ts`), or null where there are none to pick from: in a room, and at a start with a name. */
export const DISK: Store | null = ROOM || start ? null : kept('localStorage');
/** Remembers what you wanted while the page loads again. */
export const ONCE: Store | null = kept('sessionStorage');
/** What you picked before the page loaded again, or null. A new game only ever goes into an empty place. */
export const INTENT: Intent | null = (() => { const i = DISK && wanted(ONCE); if (!i || !DISK) return null; if (!i.fresh) return slotAt(DISK, i.slot).save ? i : null; const slot = slotAt(DISK, i.slot).save ? firstFree(DISK) : i.slot; return slot === null ? null : { ...i, slot }; })();
/** The game this page is about. */
export const SHELF: Shelf | null = DISK && new Shelf(DISK, INTENT?.slot ?? lastSlot(DISK) ?? 1);
export const STORE: Store | null = ROOM ? brief() : import.meta.env.DEV && start ? shelfWith(start) : SHELF;
export const SAVED: Save | null = STORE && load(STORE);
export const HERE: PlaceId = SAVED?.place ?? 'concrete';
