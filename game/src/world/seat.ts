/**
 * How a building sits in its land: where its floor goes, and what a builder would dig away and fill up round it. In plain words: `docs/LAND.md`, "A building sits in its land".
 * The ground round every building was measured off the land the game loads and is kept in `ground.json` (`BAKE=1 npx vitest run tests/seat.test.ts` makes it again). Pure rules, no drawing.
 */
import type { Pad, Walk } from '../land/valley/types';
import { fitSurveyRoof, roofOver, storeysIn } from './survey';
import { along, type Plot, type Side, type Yard } from './plots';
import type { Building } from './traced';

/** The step up to a street door, at least and at most (m). */
export const RISE = { least: 0.15, most: 0.45 };
/** Most bare foundation that may show (m), and how much the ground stays under a floor along a wall. */
export const BARE = 0.6, UNDER = 0.15;
/** How deep the hill is dug away along a wall; where it would take more, a closed building is let into it. And how much is filled up; where it falls further, there is a storey underneath (m). */
export const CUT = 1.3, FILL = 1.4;
/** Where the ground falls more than this from one end of a building to the other (m), nobody moves earth: the land stays, and the building climbs it, let in at the top and on storeys at the bottom. */
export const CLIFF = 10;
/** Nearer to a street or a sidewalk than this (m), a door has nothing in front of it that can be filled up. */
const NEAR = 3;
/** What the ground was measured at: along every side, `EVERY` metres or less apart and `OUT` off the wall. */
const EVERY = 2.5, OUT = 0.5;

/** The ground round a building before anything is dug: at its street door, along each side from its left end, and where the path meets the street: how far off and how high. */
export type Around = { door: number; ring: number[][]; way?: [number, number] };
/** As it is kept in the file: centimetres over `at`. */
export type Kept = { at: number; door: number; ring: number[][]; way?: number[] };
export const spots = (s: Side) => { const n = Math.max(1, Math.ceil(s.L / EVERY)); return Array.from({ length: n + 1 }, (_, k) => (s.L * k) / n); };
export function aroundOf(q: Plot, groundAt: (x: number, z: number) => number, way?: { length: number; x: number; z: number }): Around {
  const g = (s: Side, t: number, out: number) => { const p = along(s, t, out); return groundAt(p.x, p.z); }, s = q.sides[q.front], near = [-0.7, 0, 0.7].map((u) => g(s, q.door + u, 0.9));
  return { door: near.reduce((a, b) => a + b, 0) / near.length, ring: q.sides.map((v) => spots(v).map((t) => g(v, t, OUT))), ...(way ? { way: [way.length, groundAt(way.x, way.z)] as [number, number] } : {}) };
}
const cm = (v: number) => Math.round(v * 100);
export function keep(a: Around): Kept { const at = Math.floor(Math.min(a.door, ...a.ring.flat())); return { at, door: cm(a.door - at), ring: a.ring.map((r) => r.map((v) => cm(v - at))), ...(a.way ? { way: [Math.round(a.way[0] * 10) / 10, cm(a.way[1] - at)] } : {}) }; }
/** Null when it was measured for another outline: Chris can redraw them. */
export function taken(k: Kept | undefined, q: Plot): Around | null {
  if (!k || k.ring.length !== q.sides.length || k.ring.some((r, i) => r.length !== spots(q.sides[i]).length)) return null;
  return { door: k.at + k.door / 100, ring: k.ring.map((r) => r.map((v) => k.at + v / 100)), ...(k.way ? { way: [k.way[0], k.at + k.way[1] / 100] as [number, number] } : {}) };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), over = (v: number) => Math.max(0, v), sq = (v: number) => v * v;
/** What one storey of each kind is high when it looks right (m). */
const NICE: Record<string, [number, number]> = { house: [2.45, 3.1], other: [2.3, 3.3], shop: [3.3, 4.5], public: [3.1, 5], works: [3, 8] };
/** What it would cost to put the floor here: the ground to move, a way that gets steep, storeys that come out odd. */
function toil(q: Plot, floor: number, a: Around, walls: number | null, inside: boolean, b: Building): number {
  const rise = clamp(floor - a.door, RISE.least, RISE.most), moved = floor - rise - a.door, all = a.ring.flat(), high = Math.max(...all);
  let cost = 2.5 * sq(moved);
  if (a.way && a.way[0] > 1) { const was = Math.abs(a.door - a.way[1]) / a.way[0], now = Math.abs(floor - rise - a.way[1]) / a.way[0]; cost += 60 * sq(over(now - Math.max(0.13, was))); }
  const cut = high - (floor - UNDER), let_in = !inside && cut > CUT;
  if (let_in) cost += 0.55 + 0.1 * cut; // earth against the back of it
  else for (const g of all) cost += (0.9 * sq(over(g - floor + UNDER)) + 0.35 * sq(over(floor - BARE - g))) / all.length;
  if (inside) cost += 2 * sq(over(cut - CUT));
  if (walls !== null) { const h = walls - floor, n = b.floors ?? storeysIn(h, q.storey), [least, most] = NICE[q.kind] ?? NICE.other; cost += 0.4 * sq(over(h / n - most)) + 3 * sq(over(least - h / n)); }
  return cost;
}
/** Wall that has to stand over the ground wherever a building is let into a hill (m). */
const OPEN_AIR = 2.2;

/**
 * Puts one building in its land: its floor, its storeys and what the ground round it is shaped to. `walls`: the top of its walls and its ridge as measured from the air.
 * `inside`: it can be gone into, so the ground stays under its floor on every side, however much there is to dig.
 */
export function seat(q: Plot, b: Building, a: Around | null, roof: number[] | undefined, inside: boolean): void {
  const step = q.kind === 'house' ? 0.25 : 0.15, old = b.high + step; a ??= { door: (b.low + b.high) / 2, ring: q.sides.map((s) => spots(s).map(() => (b.low + b.high) / 2)) };
  // where the ground is near enough level the floor stays over the highest of it. Else it goes by the street door.
  const paved = a.way !== undefined && a.way[0] < NEAR; let floor = Math.max(old, a.door + RISE.least);
  if (old - a.door > RISE.most + (paved ? 0 : 0.25)) {
    const top = b.top ?? (roof ? roofOver(q, b, roof).wallTop : null); let least = Infinity;
    for (let f = a.door + RISE.least; f <= Math.min(old, a.door + (paved ? RISE.most : 1.35)); f += 0.05) { const c = toil(q, f, a, top, inside, b); if (c < least) { least = c; floor = f; } }
  }
  floor = Math.round(floor * 100) / 100;
  if (b.top === undefined) q.top = floor + q.storey * q.floors; else q.storey = (b.top - floor) / q.floors;
  q.floor = floor;
  if (roof) fitSurveyRoof(q, b, roof);
  const all = a.ring.flat(), high = Math.max(...all), low = Math.min(...all), cut = high - floor + UNDER, tall = (NICE[q.kind] ?? NICE.other)[1], wild = !inside && high - low > CLIFF;
  const raise = (storey: number, floors: number) => { const top = floor + storey * floors; if (q.roofPeak !== undefined) q.roofPeak += top - q.top; Object.assign(q, { storey, floors, top }); };
  if ((q.kind === 'house' || q.kind === 'other') && q.storey > tall + 0.05) raise(tall, q.floors); // the eaves come down with the floor
  if (!inside && cut > CUT + 0.7) while (q.top < high + (wild ? 1.4 : OPEN_AIR) && q.floors < (wild ? 5 : 3)) raise(q.storey, q.floors + 1);
  q.dug = wild || (!inside && cut > CUT && q.top >= high + OPEN_AIR); q.stands = floor - low > BARE + FILL;
  q.low = Math.min(b.low, low, floor - UNDER) - 0.6;
  q.yard = yardOf(q, a, wild);
}
/** The ground along the walls: the lowest and highest it may stand, at every spot it was measured. `wild`: as it lies. */
function yardOf(q: Plot, a: Around, wild: boolean): Yard {
  const { floor } = q, s = q.sides[q.front], rise = clamp(floor - a.door, RISE.least, RISE.most), at: number[] = []; let way = 0;
  for (const v of q.sides) { at.push(way); way += v.L; }
  const door = at[q.front] + q.door, far = (i: number, t: number) => { const d = Math.abs(at[i] + t - door); return over(Math.min(d, way - d) - 1.6); };
  const next = q.floors > 1 ? floor + q.storey + 0.35 : q.top - 2.2;
  const ring = q.sides.map((v, i) => spots(v).map((t, k): [number, number] => {
    const g = a.ring[i][k], d = far(i, t); if (wild) return [g - 50, g + 50];
    const high = q.dug ? Math.max(floor - UNDER, Math.min(floor - rise + 0.6 * d, Math.max(g, floor - UNDER), next)) : floor - UNDER;
    const low = q.stands ? Math.min(floor - 0.5, floor - rise - 0.5 * d) : Math.min(floor - 0.5, g + FILL);
    return [low, high];
  }));
  const wide: Record<string, number> = { house: 0.9, other: 0.9, shop: 1.2, public: 1.6, works: 1.8 }, p = along(s, q.door);
  return { ring, door: { x: p.x, z: p.z, y: floor - rise, half: wide[q.kind] ?? 0.9 }, ...(wild ? { bank: 1.1 } : {}) };
}
/** Every building of a place in its land. `kept`: what was measured round them, by number. */
export function seatAll(plots: Plot[], buildings: Building[], kept: Record<string, Kept>, roofs: Record<string, number[]>, inside: (i: number) => boolean): void {
  plots.forEach((q, i) => { const b = buildings[i], open = inside(i); seat(q, b, taken(kept[b.id], q), open || b.top !== undefined ? undefined : roofs[b.id], open); });
}
/** What the land's maker needs to know of it. `way`: the path from its street door. */
export function padOf(q: Plot, walks: readonly Walk[]): Pad {
  const cm_ = (v: number) => Math.round(v * 100) / 100, from = along(q.sides[q.front], q.door, 0.25), w = walks.find((v) => v.doorstep !== undefined && Math.hypot(v.points[0].x - from.x, v.points[0].z - from.z) < 0.01), to = w?.points[w.points.length - 1];
  const { ring, door, bank } = q.yard ?? {};
  return { points: q.p, floor: cm_(q.floor), ...(bank ? { bank } : {}), ...(ring && door ? { ring: ring.map((r) => r.map(([a, b]): [number, number] => [cm_(a), cm_(b)])), door: { x: cm_(door.x), z: cm_(door.z), y: cm_(door.y), half: door.half } } : {}), ...(to ? { way: { x: to.x, z: to.z, half: w!.half } } : {}), ...(q.dug ? { dug: true } : {}) };
}
