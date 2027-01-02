/**
 * Dropping things, and taking up what lies there (Chris, Dec 31, 2026: "you can't drop anything"). Pure rules, no drawing (`camp/bagView.ts`) and no keys (`camp/dropping.ts`).
 * One thing by itself is a bag that nobody died with (`spare`) and only one kind in it: it is drawn as what it is. So a save and the other player know it already.
 */
import type { Vec } from '../gun/cast';
import type { Bag } from '../life/level';
import { ITEMS, eaten, hung, item, most, placesIn, pocketed, type ItemId, type Pack, type Stack } from './loot';
import { isWhole } from './whole';
import { longOf } from '../world/chest';

/** How near two things have to lie to be at one spot (m), how far apart they lie there, and how many of them make a bag. */
export const SPOT = 1.4, APART = 0.34, HEAP = 4;
/** How many things may lie about by themselves in one town, and together with the bags of odds and ends. Beyond that the two nearest to each other go into one bag, so the game stays quick and nothing is lost. */
export const LOOSE = 40, SPARES = 56;
/** How long these really are on the ground (m). In a chest they are drawn shorter, so they fit. */
const LONG: Partial<Record<ItemId, number>> = { plank: 1.25, log: 0.75, branch: 0.95, scrap: 0.32, stones: 0.17, cloth: 0.3, fiber: 0.34, rope: 0.3, rag: 0.28, rod: 1.45, pump: 1, rifle: 1.08, shotgun: 0.6, bat: 0.84, fireaxe: 0.88, crowbar: 0.62, hatchet: 0.42, stoneaxe: 0.45, pickaxe: 0.5, bedroll: 0.55, sleepbag: 0.6, tarp: 0.7, dried: 0.16, driedFish: 0.3, hide: 0.7, leg: 0.75, ribs: 0.4, rabbit: 0.45, pelt: 0.4, dryPelt: 0.4, roastRibs: 0.4, roastRabbit: 0.45, antlers: 0.5, rawhide: 0.6, herbs: 0.24, drywood: 0.8, wetRags: 0.26, sap: 0.08, pitch: 0.1, fat: 0.12, tallow: 0.08, salt: 0.11, saltBlock: 0.2, pepper: 0.09, dryVeg: 0.12, dryBerries: 0.08, dryCorn: 0.19, cornmeal: 0.13, firTips: 0.13, campSalt: 0.08, stewMix: 0.15, sausage: 0.18, friedSausage: 0.16, pemmican: 0.12, salted: 0.14, saltJerky: 0.16, drySausage: 0.18, hardtack: 0.09, parched: 0.09, trailMix: 0.12, skillet: 0.42, cookpot: 0.26, grate: 0.5, hare: 0.42, bullbar: 1.4, rambar: 1.6, hoodrack: 1.1, roofrack: 1.3, propaneTank: 0.46, jacket: 0.42, shirt: 0.36, jeans: 0.38 };
export const groundLong = (id: ItemId): number => LONG[id] ?? longOf(id);
/** How far this one keeps from others (m): planks need more room than a can. */
const wide = (s: readonly Stack[]): number => (s.length === 1 ? Math.min(0.5, groundLong(s[0].id) * 0.4) : 0.25);
/** One thing lying there by itself, not a bag. */
export const loose = (b: Bag): boolean => !!b.spare && b.stacks.length === 1 && !isWhole(b.stacks[0].id);
const off = (a: Vec, b: Vec) => (Math.abs(a.y - b.y) > 1.2 ? Infinity : Math.hypot(a.x - b.x, a.z - b.z));

/** Puts these with those. What goes bad keeps its hour, and what you picked up whole stays what it was. */
export function together(into: Stack[], more: readonly Stack[]): void {
  for (const m of more) {
    const s = m.kept ? undefined : into.find((k) => k.id === m.id && k.mix === m.mix && !k.kept); if (!s) { into.push({ ...m }); continue; }
    if (m.by !== undefined) s.by = s.by === undefined ? m.by : (s.by * s.n + m.by * m.n) / (s.n + m.n); s.n += m.n;
  }
}
/** Takes so many out of this one place in the pack. */
export function out(pack: Pack, s: Stack, n: number): Stack | null {
  const i = pack.stacks.indexOf(s), k = Math.min(Math.floor(n), s.n); if (i < 0 || k < 1) return null;
  const got: Stack = { ...s, n: k }; if ((s.n -= k) <= 0) pack.stacks.splice(i, 1); return got;
}
/** So many of one thing out of the pack, wherever they are in it, the last places first. */
export function pull(pack: Pack, id: ItemId, n: number): Stack[] {
  const got: Stack[] = []; for (const s of [...pack.stacks].reverse()) { if (n <= 0) break; if (s.id !== id) continue; const o = out(pack, s, n); if (o) { n -= o.n; together(got, [o]); } } return got;
}

/** Where a thing you drop could come to lie, the best first (from where you stand): in front of your feet, and then a little to either side. */
export function ahead({ x, z, yaw }: { x: number; z: number; yaw: number }): { x: number; z: number }[] {
  const all: { x: number; z: number }[] = [];
  for (const far of [0.8, 1.15, 0.55]) for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) all.push({ x: x - Math.sin(yaw + turn) * far, z: z - Math.cos(yaw + turn) * far });
  return all;
}
/** Puts it down at the first of these spots with room for it, `at[0]` being where you would like it. The bag it ended up in. More of the same goes with the first ones, and many things at one spot become one bag. Never the bag you died with. */
export function put(bags: Bag[], s: Stack, at: readonly Vec[]): Bag {
  const want = at[0], near = bags.filter((b) => b.spare && off(b, want) < SPOT).sort((a, b) => off(a, want) - off(b, want)), alone = near.filter(loose), sack = near.find((b) => !loose(b)), same = s.kept ? undefined : alone.find((b) => b.stacks[0].id === s.id && b.stacks[0].mix === s.mix);
  if (same) { together(same.stacks, [s]); return same; }
  if (sack) { together(sack.stacks, [s]); return sack; }
  const free = at.find((p) => bags.every((b) => off(b, p) >= Math.max(APART, wide(b.stacks) + wide([s])))) ?? at.find((p) => bags.every((b) => off(b, p) >= APART));
  if (alone.length < HEAP - 1 && free) { const b: Bag = { x: free.x, y: free.y, z: free.z, stacks: [{ ...s }], spare: true }; bags.push(b); return b; }
  const [first, ...rest] = alone; if (!first) { const b: Bag = { x: want.x, y: want.y, z: want.z, stacks: [{ ...s }], spare: true }; bags.push(b); return b; }
  for (const b of rest) { together(first.stacks, b.stacks); bags.splice(bags.indexOf(b), 1); } together(first.stacks, [s]); return first;
}
/** Too much lies about: the two nearest to each other go into one bag, out of your sight if they can. True if anything changed. */
export function settle(bags: Bag[], me: { x: number; z: number }): boolean {
  let did = false;
  for (;;) {
    const all = bags.filter((b) => b.spare); if (all.length <= SPARES && all.filter(loose).length <= LOOSE) return did;
    const away = all.filter((b) => Math.hypot(b.x - me.x, b.z - me.z) > 30), from = away.length > 1 ? away : all; let best: [Bag, Bag] | null = null, least = Infinity;
    from.forEach((a, i) => { for (const b of from.slice(i + 1)) { const d = Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 3; if (d < least) { least = d; best = [a, b]; } } });
    if (!best) return did; const [a, b] = best as [Bag, Bag], [stays, goes] = b.stacks.length > a.stacks.length ? [b, a] : [a, b]; together(stays.stacks, goes.stacks); bags.splice(bags.indexOf(goes), 1); did = true;
  }
}
/** The one of these you look at: the nearest to the middle of the screen, in reach. A bag is bigger than a can. */
export function lookedAt(bags: readonly Bag[], eye: Vec, dir: Vec, reach = 2.7): { b: Bag; t: number } | null {
  let best: { b: Bag; t: number } | null = null, least = Infinity;
  for (const b of bags) {
    const x = b.x - eye.x, y = b.y + (loose(b) ? 0.05 : 0.12) - eye.y, z = b.z - eye.z, t = x * dir.x + y * dir.y + z * dir.z; if (t < 0.2 || t > reach) continue;
    const miss = Math.hypot(x - dir.x * t, y - dir.y * t, z - dir.z * t); if (miss < (loose(b) ? 0.3 : 0.42) && miss < least) { least = miss; best = { b, t }; }
  }
  return best;
}
/** Takes what fits out of a bag that lies there. How much of what. An empty one is gone. */
export function take(bags: Bag[], b: Bag, pack: Pack): Stack[] {
  const got: Stack[] = []; b.stacks = b.stacks.flatMap((s) => { const n = pack.add(s); if (n < s.n) got.push({ ...s, n: s.n - n }); return n ? [{ ...s, n }] : []; });
  if (!b.stacks.length && bags.includes(b)) bags.splice(bags.indexOf(b), 1); return got;
}

/** How gladly you would leave one behind, the least worth first. Null: never offered. */
function worth(s: Stack, pack: Pack, held: string): number | null {
  const { id } = s, { kind } = ITEMS[id]; if (id === held || pocketed(id) || hung(id) || isWhole(id)) return null;
  if (id === 'can' || id === 'bottle') return 1.5;
  switch (kind) {
    case 'clothes': return 1; case 'handgun': return 2; case 'makings': return 3; case 'part': return 3.5; case 'seeds': return 4; case 'build': return 5; case 'gear': return 6; case 'tool': return 7;
    case 'melee': return pack.blades().length > 1 ? 7.5 : null; case 'crop': return 8; case 'meat': return 9; case 'food': return 10; case 'water': return 11; default: return null; // medicine, rounds and guns
  }
}
/** The same things, what you would want most first: a can of beans before an empty bottle. */
export const prized = (stacks: readonly Stack[], pack: Pack): Stack[] => { const w = (s: Stack) => worth(s, pack, '') ?? 12; return [...stacks].sort((a, b) => w(b) - w(a)); };
/** Your pack is full and you want one of these: what you could leave here for it, the first being what you would miss least. */
export function swaps(pack: Pack, want: ItemId, held: string, few = 3): Stack[] {
  if (pocketed(want) || hung(want) || pack.room(want) > 0 || placesIn(pack.stacks) > pack.places) return [];
  return pack.stacks.flatMap((s) => { const w = s.id === want ? null : worth(s, pack, held); return w === null ? [] : [{ s, w: w + 0.4 * (s.n / most(s.id)) }]; }).sort((a, b) => a.w - b.w).filter(({ s }, i, all) => all.findIndex((k) => k.s.id === s.id) === i).slice(0, few).map(({ s }) => s);
}

/** What your companion needs themselves: something for a wound, something to eat and drink, something to fight with. */
export const needed = (id: ItemId): boolean => item(id).kind === 'medic' || item(id).kind === 'melee' || eaten(id);
/** Places in their pack that stay free for that. */
export const KEPT_FREE = 2;
/** How many more of this your companion takes: everything of what they need, and the rest only while there is room left for it. */
export function carries(pack: Pack, id: ItemId): number {
  if (needed(id) || pocketed(id) || hung(id)) return pack.room(id);
  const full = most(id), free = Math.max(0, pack.places - placesIn(pack.stacks) - KEPT_FREE); return free * full + pack.stacks.reduce((n, s) => n + (s.id === id ? full - s.n : 0), 0);
}

/** How many you let go of after holding the key this long (s): one for a tap, and then more and more, all of them in under two seconds. */
export const counted = (secs: number, have: number): number => (secs < 0.35 ? 1 : Math.min(have, 1 + Math.floor((secs - 0.35) * Math.max(8, have / 1.4))));
/** One of what is named as many, and what has no more than one name however much there is. */
const ONE: Partial<Record<ItemId, string>> = { plank: 'plank', nails: 'nail', log: 'log', branch: 'branch', stones: 'stone', can: 'empty can', bottle: 'empty bottle', parts: 'spare part', rounds: 'pistol round', shells: 'shotgun shell', riflerounds: 'rifle round', rag: 'rag' };
const SAME = /(s|meat|bread|cloth|metal|fiber|water|flour|dough|jerky|soda|lettuce|corn|soup|stew|chili|chowder|hash|venison|trout|cobbler|food|blue|line|wool|paint|tea|rub|rope)$/i;
/** "the boots", "the plank", "5 planks", "3 cans of beans". */
export function inWords({ id, n }: Stack): string {
  const name = ITEMS[id].name, low = name[0].toLowerCase() + name.slice(1); if (n === 1) return `the ${ONE[id] ?? low}`;
  const [first, ...of] = low.split(' of '); return `${n} ${of.length ? `${first}s of ${of.join(' of ')}` : SAME.test(low) ? low : `${low}s`}`;
}
/** No place is left in their pack but those. */
export const laden = (pack: Pack): boolean => pack.places - placesIn(pack.stacks) <= KEPT_FREE;
/** Your companion takes so many of these, as far as they can carry them. How many went in. */
export const packs = (pack: Pack, id: ItemId, n: number): number => { const k = Math.min(n, carries(pack, id)); return k > 0 ? k - pack.add({ id, n: k }) : 0; };
/** So many of one thing from your pack into theirs. How many went. */
export function handOver(from: Pack, to: Pack, s: Stack, n: number): number { const went = Math.min(n, s.n) - to.add({ ...s, n: Math.min(n, s.n) }); if (went > 0) out(from, s, went); return went; }
