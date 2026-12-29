/** Which place this page is about: the one your save is in. Going to another one loads the page again. */
import { load, type Save } from '../save/save';
import type { PlaceId } from './places';

/** Null where the browser keeps nothing: it still plays. */
export const STORE: Storage | null = (() => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } })();
export const SAVED: Save | null = STORE && load(STORE);
export const HERE: PlaceId = SAVED?.place ?? 'concrete';
