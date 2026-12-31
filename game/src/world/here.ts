/** Which place this page is about: the one your save is in. Going to another one loads the page again. */
import { load, type Save } from '../save/save';
import { ROOM } from '../net/address';
import type { PlaceId } from './places';

/** For a room with somebody else in it: it forgets everything with the page, so your own playthrough is never touched. */
const brief = (): Storage => { const m = new Map<string, string>(); return { get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

/** Null where the browser keeps nothing: it still plays. */
export const STORE: Storage | null = (() => { if (ROOM) return brief(); try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } })();
export const SAVED: Save | null = STORE && load(STORE);
export const HERE: PlaceId = SAVED?.place ?? 'concrete';
