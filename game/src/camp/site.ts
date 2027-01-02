/** Something you picked in the crafting menu and marked out: it stands there as an outline, and everybody throws parts in until it is real. Pure rules. */
import { furn, type Placed } from '../build/furnish';
import { told, type Cost } from '../build/stuff';
import { ITEMS, type ItemId, type Pack, type Stack } from '../loot/loot';
import type { Task } from '../friend/tasks';
import type { Need } from './camping';
import { STANDS, STAND_IDS, TABLES, TABLE_IDS, type Stand, type StandId, type TableId } from './craft';
import { BY_HAND, HELPS } from './numbers';

export type SiteId = StandId | TableId;
export type Site = { id: SiteId; x: number; y: number; z: number; yaw: number; /** What is in it already. */ has: Need };
/** The most that can wait at once. */
export const SITES = 8;
export const SITE_IDS: readonly SiteId[] = [...STAND_IDS, ...TABLE_IDS];
type Store = Pick<Pack, 'count' | 'take'>;
const rows = (n: Need) => (Object.entries(n) as [ItemId, number][]).filter(([, k]) => k > 0);
export const needsOfSite = (id: SiteId): Need => (id in STANDS ? STANDS[id as StandId] : TABLES[id as TableId]).needs;
/** It takes a hammer to put this one up, once all of it is there. */
export const nailed = (id: SiteId): boolean => !(id in STANDS && (STANDS[id as StandId] as Stand).hand);
export const labelOf = (id: SiteId): string => (id in STANDS ? STANDS[id as StandId] : TABLES[id as TableId]).label;
/** What is not in it yet. */
export const missing = (s: Pick<Site, 'id' | 'has'>): Need => Object.fromEntries(rows(needsOfSite(s.id)).flatMap(([id, n]) => (n > (s.has[id] ?? 0) ? [[id, n - (s.has[id] ?? 0)]] : [])));
export const isFull = (s: Pick<Site, 'id' | 'has'>) => rows(missing(s)).length === 0;
/** What of these would go in it. */
export const fits = (s: Site, from: readonly Store[]): Stack[] => rows(missing(s)).flatMap(([id, n]) => { const k = Math.min(n, from.reduce((m, p) => m + p.count(id), 0)); return k ? [{ id, n: k }] : []; });
/** All of that goes in. What went. */
export function throwIn(s: Site, from: readonly Store[]): Stack[] {
  const all = fits(s, from); for (const { id, n } of all) { let left = n; for (const p of from) while (left > 0 && p.take(id)) left--; s.has[id] = (s.has[id] ?? 0) + n; } return all;
}
/** What you get back when you give it up: all of it. */
export const partsIn = (s: Site): Stack[] => rows(s.has).map(([id, n]) => ({ id, n }));
export const inWords = (all: readonly Stack[]): string => told(Object.fromEntries(all.map((s) => [s.id, s.n])) as Cost);
export const stillNeeds = (s: Site): string => (isFull(s) ? 'everything is there' : `still needs ${told(missing(s) as Cost)}`);
/** The two players put things in at the same moment: nothing that went in goes missing. */
export function merged(s: Site, to: Site) { for (const [id, n] of rows(to.has)) s.has[id] = Math.max(s.has[id] ?? 0, n); }
/** One out of a save, or from the other player, or null if it makes no sense. */
export function siteOf(v: unknown): Site | null {
  const { id, x, y, z, yaw, has } = (v && typeof v === 'object' ? v : {}) as Partial<Site>; if (!SITE_IDS.includes(id as SiteId) || ![x, y, z, yaw].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const needs = needsOfSite(id!), got = (has && typeof has === 'object' ? has : {}) as Record<string, unknown>;
  return { id: id!, x: x!, y: y!, z: z!, yaw: yaw!, has: Object.fromEntries(rows(needs).flatMap(([k, n]) => { const q = got[k]; return typeof q === 'number' && q >= 1 ? [[k, Math.min(n, Math.floor(q))]] : []; })) };
}
/** As a thing, for whatever asks where it is and how big. */
export const asThing = (s: Site): Placed => ({ id: s.id, x: s.x, y: s.y, z: s.z, yaw: s.yaw });
/** How far from its middle somebody stands to work on it (m). */
export const workAt = (s: Site): number => { const { x0, x1, z0, z1 } = furn(s.id); return Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) + 0.4; };

/** What a companion can go and get, and what it is called among the things they do. */
const OUT: readonly (readonly [ItemId, Task])[] = [['branch', 'wood'], ['fiber', 'fiber'], ['log', 'logs'], ['stones', 'stones']];
/**
 * What they go and get for it, in this order. They never make anything: where rope is short they bring the fiber for it, and for planks the logs, and `brings` says that this is for you to work.
 * `theirs`: how many of it they have at hand, in their pack and the boxes. `all`: with yours.
 */
export function gets(short: Need, theirs: (id: ItemId) => number, all: (id: ItemId) => number): { id: ItemId; task: Task; brings: boolean }[] {
  const raw: Need = { fiber: Math.max(0, (short.rope ?? 0) - all('rope')) * BY_HAND.rope.fiber, log: Math.min(HELPS.logs, Math.ceil(Math.max(0, (short.plank ?? 0) - all('plank')) / 2)) };
  return OUT.flatMap(([id, task]): { id: ItemId; task: Task; brings: boolean }[] => { const own = short[id] ?? 0, more = raw[id] ?? 0; return own > theirs(id) ? [{ id, task, brings: false }] : more && own + more > all(id) ? [{ id, task, brings: true }] : []; });
}
export const nameOf = (id: ItemId) => ITEMS[id].name.toLowerCase();
