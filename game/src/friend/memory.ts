/**
 * What the two of them lived through together, so they know what day it is, how long the way took and who pulled whom up. Pure rules, no page.
 * It stays small: the newest are kept as they were, the older ones only as a number, and first times and the few big ones for good.
 */
import { ours } from '../world/names';
import { spoken, type Facts } from './moments';
import type { PlanName } from '../world/plans';
import { WHO, type Who } from './duo';

export const KINDS = ['trip', 'fight', 'down', 'fish', 'game', 'meal', 'night', 'horde', 'find'] as const;
export type Kind = (typeof KINDS)[number];
export type Lived = {
  k: Kind; /** The day and the hour. */ d: number; h: number; /** Where. For a trip, from where. */ at: string;
  /** How many: of the dead, fish on that day, or nights in this place. */ n?: number; /** A trip: to where, how long it took (h), and whether in the truck. */ to?: string; t?: number; truck?: true;
  /** A fight in which one of you was hurt, and what you did it with if it was all by hand. */ close?: true; by?: string; /** Who was down. */ who?: Who; /** The dish, the animal, or what you found. */ what?: string;
  /** The first time ever, and what is kept for good. */ first?: true; big?: true; /** Which lines brought it up, and the day of the last one. */ told?: number[]; last?: number;
};
/** So many are kept, and so many of them for good. */
export const CAP = 60, FOR_GOOD = 24;
/** Brought up this often at the very most, and not again before so many days. */
export const TWICE = 2, AGAIN = 10;
export type KeptMemory = { list: Lived[]; sums: Partial<Record<Kind, number>> };

export class Memory {
  list: Lived[]; sums: Partial<Record<Kind, number>>;
  constructor(k: KeptMemory = { list: [], sums: {} }) { this.list = k.list.map((e) => ({ ...e })); this.sums = { ...k.sums }; }
  get kept(): KeptMemory { return { list: this.list, sums: this.sums }; }
  many(k: Kind) { return this.sums[k] ?? 0; }
  add(e: Lived): Lived {
    const first = !this.many(e.k); this.sums[e.k] = this.many(e.k) + 1; let same: Lived | undefined;
    if (e.k === 'fish' || e.k === 'game') same = this.list.find((o) => o.k === e.k && o.d === e.d && o.what === e.what); else if (e.k === 'night') same = this.list.find((o) => o.k === 'night' && o.at === e.at); else if (e.k === 'meal') same = this.list.find((o) => o.k === 'meal' && o.what === e.what && e.d - o.d < 6 && !o.told); else if (e.k === 'trip') same = this.list.find((o) => o.k === 'trip' && o.at === e.at && o.to === e.to && o.truck === e.truck && !o.big && e.d - o.d < 12);
    if (same) { if (e.k === 'fish' || e.k === 'game' || e.k === 'night') same.n = (same.n ?? 1) + 1; if (e.k !== 'trip' || !same.told) { same.d = e.d; same.h = e.h; if (e.t) same.t = e.t; } return same; }
    const now: Lived = { ...e, ...(e.k === 'fish' || e.k === 'game' || e.k === 'night' ? { n: 1 } : {}), ...(first ? { first: true as const } : {}) }; if (first || e.k === 'down' || (e.k === 'fight' && ((e.n ?? 0) >= 9 || (e.close && (e.n ?? 0) >= 5)))) now.big = true;
    this.list.push(now); this.fold(); return now;
  }
  /** The oldest go. What is kept for good stays, but only so much of it: first times the longest. */
  private fold() {
    const big = this.list.filter((e) => e.big); if (big.length > FOR_GOOD) delete (big.find((e) => !e.first && (e.told?.length ?? 0) >= TWICE) ?? big.find((e) => !e.first) ?? big[0]).big;
    while (this.list.length > CAP) this.list.splice(Math.max(0, this.list.findIndex((e) => !e.big)), 1);
  }
  /** What of this kind may be brought up, the newest first. */
  open(k: Kind, day: number, from: number, to: number): Lived[] { return this.list.filter((e) => e.k === k && day - e.d >= from && day - e.d <= to && (e.told?.length ?? 0) < TWICE && (e.last === undefined || day - e.last >= AGAIN)).reverse(); }
  /** It was brought up. */
  tell(e: Lived, day: number, line = 0) { e.told = [...(e.told ?? []), line]; e.last = day; }
}

const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined), str = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length < 40 ? v : undefined);
/** Where that was. Saves from before the places had names of our own say the real one. */
const town = (v: unknown) => { const s = str(v); return s && ours(s); };
/** From a save. Old saves have none, and whatever does not make sense is left out. */
export function memoryOf(v: unknown): KeptMemory {
  const s = (v && typeof v === 'object' ? v : {}) as { list?: unknown; sums?: unknown }, sums: KeptMemory['sums'] = {}, list: Lived[] = [];
  for (const k of KINDS) { const n = num((s.sums as Record<string, unknown> | undefined)?.[k], 0, 1e6); if (n) sums[k] = Math.floor(n); }
  for (const o of Array.isArray(s.list) ? s.list : []) {
    const e = (o ?? {}) as Record<string, unknown>, k = KINDS.find((q) => q === e.k), d = num(e.d, 1, 1e6), h = num(e.h, 0, 24), at = town(e.at); if (!k || d === undefined || h === undefined || !at) continue;
    const to = town(e.to), t = num(e.t, 0, 48), n = num(e.n, 1, 1e4), by = str(e.by), what = str(e.what), who = WHO.find((w) => w === e.who), last = num(e.last, 1, 1e6), told = Array.isArray(e.told) ? e.told.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < 99).slice(0, TWICE) : []; if (k === 'trip' && (!to || !t)) continue;
    list.push({ k, d, h, at, ...(n ? { n: Math.floor(n) } : {}), ...(to ? { to } : {}), ...(t ? { t } : {}), ...(by ? { by } : {}), ...(what ? { what } : {}), ...(who ? { who } : {}), ...(e.truck === true ? { truck: true as const } : {}), ...(e.close === true ? { close: true as const } : {}), ...(e.first === true ? { first: true as const } : {}), ...(e.big === true ? { big: true as const } : {}), ...(told.length ? { told } : {}), ...(last !== undefined ? { last } : {}) });
  }
  return { list: list.slice(-CAP), sums };
}

/** The places as people say them: by themselves, and where something was. */
const WORDS: Record<string, readonly [string, string]> = {
  'Main Street': ['Main Street', 'on Main Street'], 'The River': ['the river', 'by the river'], 'Deep Woods': ['the deep woods', 'in the deep woods'], 'The Power Line': ['the power line', 'by the power line'], 'The Big River': ['the big river', 'by the big river'], 'The Old Bridge': ['the old bridge', 'by the old bridge'],
  'The Campground': ['the campground', 'at the campground'], 'Old Forest': ['the old forest', 'in the old forest'], 'The Bridge': ['the bridge', 'by the bridge'], 'The Highway': ['the highway', 'on the highway'], home: ['our place', 'at our place'],
};
/** What people call each kind of building. */
export const SHOP_WORDS: Record<PlanName, string> = { store: 'store', house: 'house', diner: 'diner', clinic: 'clinic', workshop: 'workshop', hardware: 'hardware store', sports: 'sports store', bakery: 'bakery', barber: 'barber shop', theatre: 'theater', drugs: 'drugstore', tavern: 'tavern', shoes: 'shoe store', thrift: 'thrift store', bank: 'bank', books: 'bookstore', grocery: 'grocery store', auto: 'auto shop', feed: 'feed store', laundry: 'laundromat', florist: 'flower shop', fire: 'fire station' };
export const isNamed = (at: string) => at in WORDS;
export const placed = (at: string) => WORDS[at]?.[0] ?? at, where = (at: string) => WORDS[at]?.[1] ?? `in ${at}`;
/** How long it took, the way you would say it. */
export const tookOf = (t: number) => (t < 0.35 ? 'fifteen minutes' : t < 0.75 ? 'half an hour' : t < 1.5 ? 'an hour' : `${spoken(Math.round(t))} hours`);
/** How long ago, in days. */
export const agoOf = (d: number) => (d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${spoken(d)} days ago` : d < 11 ? 'a week ago' : d < 18 ? 'two weeks ago' : d < 25 ? 'three weeks ago' : d < 45 ? 'a month ago' : `${spoken(Math.round(d / 30))} months ago`);
/** What a line can say about it. Only what is known. */
export function factsOf(e: Lived, day: number, m: Memory): Facts {
  return { ago: agoOf(day - e.d), then: e.d, at: placed(e.at), where: where(e.at), all: m.many(e.k), ...(e.n ? { n: e.n } : {}), ...(e.to ? { from: placed(e.at), to: placed(e.to) } : {}), ...(e.t ? { took: tookOf(e.t) } : {}), ...(e.what ? { what: e.what } : {}), ...(e.by ? { by: e.by } : {}) };
}

/** From one place with a name to the next: where you were last, and since when. Looked at now and then, not all the time. */
export class Way {
  private at: string | null = null; private left = 0; private drove = false;
  /** You slept, or were set down somewhere else. */
  reset() { this.at = null; }
  /** `here`: the place with a name you are at, if any. A trip once you get to another one. */
  update(here: string | null, hours: number, truck: boolean): { at: string; to: string; t: number; truck?: true } | null {
    if (truck) this.drove = true; if (!here) return null; const from = this.at, t = hours - this.left, drove = this.drove;
    this.at = here; this.left = hours; this.drove = truck; return from && from !== here && t > 0.1 && t < 14 ? { at: from, to: here, t: Math.round(t * 10) / 10, ...(drove ? { truck: true as const } : {}) } : null;
  }
}
