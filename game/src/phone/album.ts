/** The photos on your phone. They are pictures, too big for where the save is, so they have a place of their own in this browser. */
import { ours } from '../world/names';
import { PHOTOS, nextId, type When } from './rules';

export type Photo = When & { blob: Blob; url: string };
export const NAME = 'uninvited-dead:phone', STORE = 'photos';
const done = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error ?? new Error('refused')); });

export class Album {
  /** The newest first. */
  readonly photos: Photo[] = [];
  /** The browser keeps them. If not, they are there until the page is closed. */
  kept = false;
  private db: IDBDatabase | null = null;
  /** `name`: every game has a phone of its own. */
  constructor(private name = NAME) {}
  /** `empty`: a new game begins, so what is in there goes. */
  async open(empty = false): Promise<this> {
    try {
      const ask = indexedDB.open(this.name, 1); ask.onupgradeneeded = () => { if (!ask.result.objectStoreNames.contains(STORE)) ask.result.createObjectStore(STORE, { keyPath: 'id' }); };
      this.db = await Promise.race([done(ask), new Promise<never>((_, no) => { setTimeout(() => no(new Error('slow')), 2500); })]); this.kept = true; // the game does not wait for it for ever
      if (empty) await done(this.at('readwrite').clear());
      const all = await done(this.at('readonly').getAll()) as (When & { blob: Blob })[];
      for (const p of all) if (p.blob instanceof Blob) this.photos.push({ ...p, town: ours(p.town ?? ''), url: URL.createObjectURL(p.blob) });
      this.photos.sort((a, b) => b.id - a.id);
    } catch { this.kept = this.db !== null; }
    return this;
  }
  /** The phone of a new game: another place, with nothing in it. */
  async to(name: string): Promise<this> { this.shut(); this.photos.length = 0; this.name = name; return this.open(true); }
  shut() { this.db?.close(); this.db = null; }
  private at(how: IDBTransactionMode) { return this.db!.transaction(STORE, how).objectStore(STORE); }
  get full() { return this.photos.length >= PHOTOS; }
  /** False if the browser would not keep it; you still have it until you close the page. */
  async add(when: Omit<When, 'id'>, blob: Blob): Promise<boolean> {
    if (this.full) return false;
    const one = { id: nextId(this.photos), ...when, blob }; this.photos.unshift({ ...one, url: URL.createObjectURL(blob) });
    try { if (!this.db) return false; await done(this.at('readwrite').put(one)); return true; } catch { return false; }
  }
  async remove(id: number): Promise<void> {
    const i = this.photos.findIndex((p) => p.id === id); if (i < 0) return;
    const [p] = this.photos.splice(i, 1); setTimeout(() => URL.revokeObjectURL(p.url), 1000);
    try { if (this.db) await done(this.at('readwrite').delete(id)); } catch { /* it comes back next time */ }
  }
}
