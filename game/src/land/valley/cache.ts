import { openDB } from 'idb';
import type { GenStage } from './generate';
import { cacheKey } from './key';
import { ValleyClient } from './client';
import { PLANT_KINDS, VARIANTS } from '../plants/species';
import type { Layout, ValleyData } from './types';

const DB = 'uninvited-dead:land', STORE = 'valleys';
const open = () => openDB(DB, 1, { upgrade(d) { d.createObjectStore(STORE, { keyPath: 'key' }); } });

/** Were these plants made from today's list? A Valley saved while the list was changing can have the right key and the wrong plants. */
const plantsFit = (d: ValleyData) =>
  d.plantModels?.length === PLANT_KINDS.length * VARIANTS && d.plantModels.every((m, i) => m.kind === PLANT_KINDS[Math.floor(i / VARIANTS)]);

/** The name a Valley is kept under: which land it is, then its key. */
export const nameOf = (place: string, key: string) => `${place}|${key}`;
/** What to throw away when this one is kept: an older make of the same land, and what is from before lands had a name. The other town stays, so the way back does not make it again. */
export const outdated = (names: readonly string[], keep: string) => names.filter((n) => n !== keep && (!n.includes('|') || n.split('|')[0] === keep.split('|')[0]));

/** The saved Valley with this name, or null if there is none or its plants are out of date (also null when IndexedDB is unavailable, e.g. private mode). */
export async function loadCached(name: string): Promise<ValleyData | null> {
  try {
    const db = await open();
    try {
      const d = (await db.get(STORE, name)) as ValleyData | undefined;
      return d && plantsFit(d) ? d : null;
    } finally { db.close(); }
  } catch (e) {
    console.warn('valley cache unavailable; generating instead', e);
    return null;
  }
}

/** Save a Valley, in the place of the last one of the same land. Never throws. */
export async function saveCached(data: ValleyData, name: string): Promise<void> {
  /** `alone`: there was no room for both, so only this one. */
  const put = async (alone: boolean) => {
    const db = await open();
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.done.catch(() => {}); // a failed request also rejects `done`; the request's own error is the one we report
      if (alone) await tx.store.clear(); else for (const old of outdated((await tx.store.getAllKeys()) as string[], name)) await tx.store.delete(old);
      await Promise.all([tx.store.put({ ...data, key: name }), tx.done]);
    } finally { db.close(); }
  };
  try { await put(false).catch(() => put(true)); } catch (e) {
    console.warn('could not save the valley cache', e);
  }
}

type Generate = (layout: Layout, grid: number, onProgress: (stage: GenStage, frac: number) => void) => Promise<ValleyData>;
const viaWorker: Generate = async (l, g, p) => {
  const client = new ValleyClient();
  try { return await client.generate(l, g, p); } finally { client.dispose(); }
};

/**
 * The Valley for this layout and grid: from the cache if it is there, otherwise generated in the worker.
 * A fresh Valley is saved in the background (it is returned at once); `saved` settles when that is done and never rejects.
 */
export async function loadValley(
  layout: Layout, grid: number, onProgress: (stage: GenStage, frac: number) => void, generate: Generate = viaWorker,
): Promise<{ data: ValleyData; cached: boolean; saved: Promise<void> }> {
  const key = cacheKey(layout, grid), name = nameOf(layout.real?.base ?? '', key), hit = await loadCached(name);
  if (hit) return { data: hit, cached: true, saved: Promise.resolve() };
  const before = await loadCached(key); // kept before lands had a name: the same land, so it only needs its name
  if (before) return { data: before, cached: true, saved: saveCached(before, name) };
  const data = await generate(layout, grid, onProgress);
  return { data, cached: false, saved: saveCached(data, name) };
}
