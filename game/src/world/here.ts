/** Which place this page is about: the one your save is in. Going to another one loads the page again. */
import { load, type Save } from '../save/save';
import { brief } from '../save/brief';
import { shelfWith, startOf } from '../save/starts';
import { ROOM } from '../net/address';
import type { PlaceId } from './places';

/** Null where the browser keeps nothing: it still plays. A room forgets everything with the page, and so does a start with a name while we work on it. */
const start = import.meta.env.DEV && typeof location !== 'undefined' ? startOf(location.search) : null;
export const STORE: Storage | null = (() => { if (ROOM) return brief(); if (import.meta.env.DEV && start) return shelfWith(start); try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } })();
export const SAVED: Save | null = STORE && load(STORE);
export const HERE: PlaceId = SAVED?.place ?? 'concrete';
