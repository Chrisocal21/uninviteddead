/**
 * The workbench of a home (Chris, Jan 1, 2027): what goes in each of its tabs, how long it keeps the place up, and what the days do to a place nobody looks after.
 * Pure rules, no drawing (`benchView.ts` shows the tools on its board and the lumber beside it).
 */
import type { Cost, Stuff } from '../build/stuff';
import type { Pt } from '../land/valley/types';
import { Pack, item, type ItemId, type Stack } from '../loot/loot';
import { KEEPS, RING } from './numbers';

/** How high a workbench's top is, and where the board behind it begins (m). */
export const BENCH_TOP = 0.92, BOARD_AT = 1.03;
/** Its tabs, and the little drawers on its board. What you craft with is in the bench's own pack. */
export type Tab = 'upkeep' | 'tools' | 'small';
export const TABS = { upkeep: 'Upkeep', craft: 'Crafting', tools: 'Tools', small: 'Little drawers' } as const;
/** What a place can be built of. */
export const MATERIALS: readonly ItemId[] = ['plank', 'nails', 'scrap', 'stones', 'cloth', 'log'];
/** What hangs on the board: each has one outline, in this order from the left. */
export const PEGS = ['hammer', 'hatchet', 'stoneaxe', 'pickaxe', 'wrench', 'crowbar', 'screwdriver', 'hunting', 'knife', 'stone', 'fireaxe'] as const satisfies readonly ItemId[];
export type Peg = (typeof PEGS)[number];
export const isPeg = (id: ItemId): id is Peg => (PEGS as readonly ItemId[]).includes(id);
/** How long each really is (m). */
export const LONG: Record<Peg, number> = { hammer: 0.33, hatchet: 0.38, stoneaxe: 0.42, pickaxe: 0.46, wrench: 0.36, crowbar: 0.6, screwdriver: 0.24, hunting: 0.27, knife: 0.3, stone: 0.22, fireaxe: 0.9 };
/** The part of the board tools hang on, from the bench's left end (m). A big one has more board, for the little drawers and the sockets. */
const HANG = { x0: 0.1, x1: 1.72, y1: BOARD_AT + 0.89 } as const;
/** Where the middle of each is, by how wide and how high it is: the fire axe lies on top with the small ones beside it, and the long ones hang in a row under them. */
export function hangAt(sizes: Partial<Record<Peg, readonly [number, number]>>): Partial<Record<Peg, { x: number; y: number }>> {
  const out: Partial<Record<Peg, { x: number; y: number }>> = {}, high = (ids: readonly Peg[]) => Math.max(0, ...ids.map((i) => sizes[i]?.[1] ?? 0));
  const row = (ids: readonly Peg[], top: number) => { const mine = ids.filter((i) => sizes[i]), wide = mine.reduce((n, i) => n + sizes[i]![0], 0), gap = Math.min(0.12, (HANG.x1 - HANG.x0 - wide) / Math.max(1, mine.length - 1)); let x = HANG.x0; for (const i of mine) { const [w, h] = sizes[i]!; out[i] = { x: x + w / 2, y: top - h / 2 }; x += w + gap; } };
  const first = ['fireaxe', 'screwdriver', 'hunting', 'knife', 'stone'] as const; row(first, HANG.y1); row(PEGS.filter((i) => !(first as readonly Peg[]).includes(i)), HANG.y1 - high(first) - 0.03); return out;
}
/** Does this go in there, and why not. */
export function refuses(tab: Tab, id: ItemId): string | null {
  if (tab === 'upkeep') return MATERIALS.includes(id) ? null : 'Only building material goes in here';
  if (tab === 'tools') return isPeg(id) ? null : 'Only tools hang here';
  return (item(id).lb ?? 0) > 2 ? 'Too big for a little drawer' : null;
}

/** What one load is: a share of what the place took to build. */
export const loadOf = (built: Cost): Cost => Object.fromEntries((Object.entries(built) as [ItemId, number][]).filter(([, n]) => n > 0).map(([id, n]) => [id, Math.max(1, Math.round(n * KEEPS.share))]));
/** What a house that was there before you counts as, by the ground it covers (square metres). */
export const houseCost = (area: number): Cost => ({ plank: Math.round(area * KEEPS.house.plank), nails: Math.round(area * KEEPS.house.nails) });
export const added = (...all: Cost[]): Cost => { const out: Cost = {}; for (const c of all) for (const [id, n] of Object.entries(c) as [Stuff, number][]) out[id] = (out[id] ?? 0) + n; return out; };
/** The ground inside an outline (square metres). */
export const groundIn = (p: readonly Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2);

/** Where the lumber lies under it, from its left end and its back (m): boards cut to length, side by side and on top of each other. */
export const LUMBER = { x: 0.16, z: 0.12, y: 0.07, long: 1.16, wide: 0.089, thick: 0.038, across: 5, high: 6 } as const;
/** How many of them lie there: all of them as long as it lasts for two loads or more, and none when it is over. */
export const boardsFor = (left: number, days: number = RING.days) => (left <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, left === Infinity ? 1 : left / (2 * days)) * LUMBER.across * LUMBER.high)));

const eps = 1e-9, paid = (due: number, n: number) => Math.ceil(due * n - eps);
/** How many days it lasts yet. `due`: how much of the load that is running is over, 0 to 1. A place with nothing to keep up lasts forever. */
export function daysLeft(p: Pack, load: Cost, due: number, days: number = RING.days): number {
  let least = Infinity; for (const [id, n] of Object.entries(load) as [ItemId, number][]) least = Math.min(least, ((paid(due, n) + p.count(id)) / n - due) * days); return Math.max(0, least);
}
/** So many days go by: it takes what they cost. How many of them the place was kept up, and how far into a load it is now. */
export function keepUp(p: Pack, load: Cost, due: number, gone: number, days: number = RING.days): { kept: number; due: number } {
  const all = Object.entries(load) as [ItemId, number][]; if (!all.length || gone <= 0) return { kept: Math.max(0, gone), due };
  const kept = Math.min(gone, daysLeft(p, load, due, days)), to = due + kept / days; for (const [id, n] of all) p.spend(id, Math.max(0, Math.min(p.count(id), paid(to, n) - paid(due, n))));
  return { kept, due: to - Math.floor(to + eps) };
}
/** What a wall has lost after these days: `kept` ones mend it, the others wear it down, but never all of it. `most`: what it can take when it is new. */
export function weathered(hurt: number, most: number, kept: number, bare: number): number {
  if (!Number.isFinite(most)) return hurt; const floor_ = most * (1 - KEEPS.least), mended = Math.max(0, hurt - most * KEEPS.mends * kept);
  return bare > 0 && mended < floor_ ? Math.min(floor_, mended + (most * (1 - KEEPS.least) * bare) / KEEPS.bad) : mended;
}
/** In words, for the top of the tab. */
export const saidDays = (d: number): string => (d === Infinity ? 'Nothing here to keep up yet' : d <= 0 ? 'Nothing left: the place is falling apart' : d < 1 ? `Lasts ${Math.max(1, Math.round(d * 24))} more hours` : `Lasts ${d < 10 ? Math.round(d * 10) / 10 : Math.round(d)} more days`);

/** Your pack, and what else is in reach of the table you stand at: its own places first, then every box that lets you pull, and your pack last. What is made goes in your pack. */
export class Reach extends Pack {
  /** `hangs`: tools on the board. They count, and nobody uses them up. */
  constructor(private own: Pack, private more: readonly Pack[], private hangs: readonly Pack[] = []) { super(own.places); }
  override count(id: ItemId): number { return this.own.count(id) + [...this.more, ...this.hangs].reduce((n, p) => n + p.count(id), 0); }
  override take(id: ItemId): boolean { return this.more.some((p) => p.take(id)) || this.own.take(id); }
  /** What only hangs there is not used up. */
  override spend(id: ItemId, n: number): boolean { if (this.count(id) - this.hangs.reduce((k, p) => k + p.count(id), 0) < n) return false; while (n-- > 0) this.take(id); return true; }
  override add(s: Stack): number { return this.own.add(s); }
  override room(id: ItemId): number { return this.own.room(id); }
  override get full(): boolean { return this.own.full; }
}
