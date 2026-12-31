/**
 * The cement silos by the highway: five round cells in one row, poured in one piece, with a long low gallery on top and a tower at the east end. What is left of the plant, and the highest thing in town. Pure rules, no drawing (`silosView.ts`).
 * It is built round the middle of the five cells: x runs east along the row, z south to the highway, and 0 is the top of the foot it stands on. Where it stands and how big it is was measured in the aerial photo (its shadow, its roof) and in pictures from both sides.
 */
import type { Bare } from '../land/index';
import type { Solid } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { luck, since } from './age';
import { cut, written, type Slab } from './painted';

/** Its middle in the town, and how high its foot is there. `dig`: how far down it goes, on ground that falls away to the south. */
export const SILOS = { x: -875.5, z: 414.7, y: 19.5, dig: 5 } as const;
/** The cells: how round, how far apart, how wide the flat strip between two of them is, and how high they are. */
export const CELLS = { r: 6.25, apart: 8.4, strip: 1, count: 5, high: 29.6 } as const;
/** The gallery on top, where the cement was let into them, and the tower where it went up. */
export const GALLERY = { x0: -22.3, x1: 22.4, z: 2.7, high: 4.6, /** Its roof climbs over this stretch before the tower, by this. */ climb: 4.6, by: 1.2 } as const;
export const TOWER = { x0: 22.2, x1: 28, z0: -6.25, z1: 0.85, high: 39.2, /** What joins it to the last cell. */ neck: 18.6 } as const;
/** What sticks out all round the top of the cells, with the railing on it, and the foot. */
export const LIP = { out: 0.45, thick: 0.4, rail: 1 } as const, FOOT = { out: 1, thick: 0.75 } as const;

const { r: R, apart, strip, count, high } = CELLS, HALF = ((count - 1) * apart) / 2, TURN = Math.asin((apart - strip) / 2 / R);
/** How far out the flat strips lie. */
const IN = R * Math.cos(TURN);
/** One flat piece of the wall, seen from outside from left to right: where it starts and ends, how far along the wall that is, and which way its two ends look. `strip`: it is flat, between two cells. */
export type Side = { a: Pt; b: Pt; s: number; e: number; na: Pt; nb: Pt; strip: boolean; /** 1: it looks to the highway, -1: to the town. */ to: 1 | -1 };
/** All the way round: along the highway from west to east, round the east end, back along the town's side, and round the west end. */
export const WALL: readonly Side[] = (() => {
  const out: Side[] = []; let s = 0;
  const add = (a: Pt, b: Pt, na: Pt, nb: Pt, flat: boolean) => { const L = Math.hypot(b.x - a.x, b.z - a.z); out.push({ a, b, s, e: s + L, na, nb, strip: flat, to: a.z + b.z > 0 ? 1 : -1 }); s += L; };
  const arc = (c: number, from: number, to: number, n: number) => { const on = (k: number) => { const t = from + ((to - from) * k) / n; return { x: Math.sin(t), z: Math.cos(t) }; }; for (let k = 0; k < n; k++) { const p = on(k), q = on(k + 1); add({ x: c + p.x * R, z: p.z * R }, { x: c + q.x * R, z: q.z * R }, p, q, false); } };
  for (const to of [1, -1]) {
    for (let i = 0; i < count; i++) {
      const c = to * (-HALF + i * apart), last = i === count - 1, base = to > 0 ? 0 : Math.PI; arc(c, base - TURN, base + (last ? Math.PI - TURN : TURN), last ? 28 : 8);
      if (!last) { const x = c + to * (apart / 2 - strip / 2), n = { x: 0, z: to }; add({ x, z: to * IN }, { x: x + to * strip, z: to * IN }, n, n, true); }
    }
  }
  return out;
})();
/** How far out the wall is over a spot along the row, to either side; 0 past its ends. */
export function reach(x: number): number { let out = 0; for (let i = 0; i < count; i++) { const d = x - (-HALF + i * apart); if (Math.abs(d) <= R) out = Math.max(out, Math.sqrt(R * R - d * d)); } return Math.abs(x) <= HALF ? Math.max(out, IN) : out; }

/** What is painted on the side to the highway. Our own words: big enough to read from the road. */
export const WORDS = [{ text: 'GLAD YOU', x: 1.2, y: 19, high: 2, step: 2.55 }, { text: 'FOUND', x: 1.2, y: 15.9, high: 2, step: 2.55 }, { text: 'CONCRETE', x: 0.6, y: 12.1, high: 3.4, step: 4.3 }] as const;
const PAINT = WORDS.flatMap((w, row) => written(w.text, w.x, w.y, w.high, w.step).map((s) => ({ ...s, row })));

/** A dark run down the wall, `wide` at its widest and `at` meters along the wall at its top. `lean`: how far its lower end has gone sideways, `low`: how far down it has come after eighteen years, `slim`: how much of its width is left there, `dark`: how much of the light it takes. `point`: it begins as a point, and not under the whole lip. */
export type Run = { at: number; wide: number; lean: number; low: number; slim: number; dark: number; top: number; point: boolean };
/** Where the rain runs down it: from the lip in a few long tongues on the side to the highway, and on the town's side, which never dries, in broad bands beside every strip with black tongues in them. */
export const RUNS: readonly Run[] = (() => {
  const out: Run[] = [], ask = (s: number, about: string) => luck(SILOS.x + s, SILOS.z, about);
  const spot = (x: number) => { const p = WALL.find((q) => q.to > 0 && x >= q.a.x && x <= q.b.x)!; return p.s + ((x - p.a.x) / (p.b.x - p.a.x)) * (p.e - p.s); };
  for (const [x, wide, low, lean, dark] of [[-19.2, 0.6, 24, 1.9, 0.4], [-15.4, 1.25, 21.5, 2.2, 0.58], [-4.2, 0.8, 27, 0.35, 0.68], [19.3, 1, 25, 0.4, 0.45], [9.6, 0.5, 12, 0.1, 0.3]]) out.push({ at: spot(x), wide, lean, low, slim: 0.3, dark, top: high, point: true });
  for (const p of WALL) if (p.strip && p.to < 0) {
    const wide = 2.4 + ask(p.s, 'wide') * 1.3; out.push({ at: p.s + wide / 2 - 0.1, wide, lean: 0.4 * ask(p.s, 'off') - 0.2, low: high * (0.75 + 0.5 * ask(p.s, 'far')), slim: 0.75 + 0.35 * ask(p.s, 'slim'), dark: 0.34 + 0.16 * ask(p.s, 'dim'), top: high - 0.2, point: false });
    if (ask(p.s, 'black') < 0.8) out.push({ at: p.e + 0.7 + 1.4 * ask(p.s, 'side'), wide: 0.8 + 1 * ask(p.s, 'broad'), lean: 1.2 * ask(p.s, 'lean') - 0.6, low: 15 + 12 * ask(p.s, 'low'), slim: 0.7 + 0.5 * ask(p.s, 'foot'), dark: 0.5 + 0.2 * ask(p.s, 'ink'), top: high - 0.8 - 4 * ask(p.s, 'start'), point: true });
  }
  return out;
})();
/** A run at this age, as stretches of its own edge, which is never straight; and round it a wider one that is fainter. */
function runs(age: number): (Slab & { dim: number })[] {
  const N = 7, out: (Slab & { dim: number })[] = [];
  for (const [r, run] of RUNS.entries()) {
    const down = Math.min(run.top, run.low * age); if (down < 0.5) continue; const lot = (i: number, about: string) => luck(r, i, about) - 0.5;
    const node = (i: number, more: number) => { const t = i / N, open = run.point ? Math.min(1, 0.06 + t * 3.2) : Math.min(1, 0.86 + t), w = (run.wide / 2) * open * (1 - (1 - run.slim) * t * t), m = run.at + run.lean * t * t, on = i > 0 && i < N ? 1 : 0.3; return { y: run.top - down * t, l: m - w - more + lot(i, 'left') * 0.4 * run.wide ** 0.5 * on, r: m + w + more + lot(i, 'right') * 0.4 * run.wide ** 0.5 * on }; };
    for (const [more, part] of [[0, 0.62], [0.16 + run.wide * 0.1, 0.38]] as const) for (let i = 0; i < N; i++) { const a = node(i, more), b = node(i + 1, more); out.push({ y0: b.y, y1: a.y, l0: Math.min(b.l, b.r - 0.02), r0: b.r, l1: Math.min(a.l, a.r - 0.02), r1: a.r, dim: 1 - (1 - (1 - run.dark) ** part) * since(age, 0, 0.8) }); }
  }
  return out;
}

/** One flat piece of the wall in one color: which side it is on, its four corners as parts of that side's width (lower left, lower right, upper right, upper left), and how it is colored. */
export type Patch = { side: number; y0: number; y1: number; at: readonly [number, number, number, number]; tint: [number, number, number]; paint: boolean };
/** The concrete as it was poured, on the picture of plain plaster, and the red the words were painted in. */
export const POURED = [0.68, 0.665, 0.61] as const; const RED = [0.52, 0.075, 0.035] as const;
/** So high was one day's pour, and so wide the roller the words were painted with. */
export const POUR = 2.47, STROKE = 0.27;
/** The whole wall at this age. New, it is pale and the words are red; later they have faded, in places down to the concrete, and the runs have come down over them. */
export function wallAt(age: number): Patch[] {
  const out: Patch[] = [], bands = Array.from({ length: 11 }, (_, i) => (i + 1) * POUR), rows = [...bands, ...WORDS.flatMap((w) => Array.from({ length: Math.ceil(w.high / STROKE) }, (_, i) => w.y - w.high / 2 + i * STROKE))], shade = (i: number) => 0.965 + 0.07 * luck(i, 7, 'pour');
  const dark = runs(age);
  WALL.forEach((p, side) => {
    const L = p.e - p.s, front = p.to > 0 && p.b.x - p.a.x > 1e-6 && p.a.z > 0 && p.b.z > 0, along = (x: number) => p.s + ((x - p.a.x) / (p.b.x - p.a.x)) * L;
    const words = front ? PAINT.filter((s) => Math.max(s.r0, s.r1) > p.a.x && Math.min(s.l0, s.l1) < p.b.x).map((s) => ({ ...s, l0: along(s.l0), r0: along(s.r0), l1: along(s.l1), r1: along(s.r1) })) : [];
    for (const c of cut<Slab & { dim?: number; n?: number; row?: number }>(p.s, p.e, 0, high, [...words, ...dark], words.length && age > 0 ? rows : bands)) {
      const y = (c.y0 + c.y1) / 2, band = Math.min(11, Math.floor(y / POUR)), word = c.of.find((s) => s.n !== undefined), dim = c.of.reduce((d, s) => d * (s.dim ?? 1), 1);
      // the paint comes off in bands, the way it was rolled on; two or three letters have lost the most
      const id = word ? word.n! + word.row! * 20 : 0, old = word ? age * (0.2 + 0.14 * luck(id, 1, 'letter') + 0.46 * luck(id, Math.floor(y / STROKE + 0.01), 'paint')) : 1, bare = word ? old > 0.72 : true;
      const tint = POURED.map((v, i) => (bare ? v : RED[i] + (v - RED[i]) * old * 0.72) * shade(band) * dim * (p.strip && !word ? 0.96 : 1)) as Patch['tint'], u = (s: number) => (s - p.s) / L;
      out.push({ side, y0: c.y0, y1: c.y1, at: [u(c.l0), u(c.r0), u(c.r1), u(c.l1)], tint, paint: !!word && !bare });
    }
  });
  return out;
}

const box = (x0: number, x1: number, z0: number, z1: number): Pt[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], here = (p: Pt): Pt => ({ x: SILOS.x + p.x, z: SILOS.z + p.z });
/** What stops you, trucks, bullets and the dead, in the town's own meters: each cell for itself, what is between them, the tower, and the gallery. */
export function silosSolids(): Solid[] {
  const y0 = SILOS.y - SILOS.dig, top = SILOS.y + high, out: Solid[] = [];
  for (let i = 0; i < count; i++) { const c = -HALF + i * apart; out.push({ points: Array.from({ length: 16 }, (_, k) => { const t = ((k + 0.5) / 16) * Math.PI * 2; return here({ x: c + Math.sin(t) * R * 1.01, z: Math.cos(t) * R * 1.01 }); }), y0, y1: top }); }
  out.push({ points: box(-HALF, HALF, -IN, IN).map(here), y0, y1: top }, { points: box(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1).map(here), y0, y1: SILOS.y + TOWER.high }, { points: box(TOWER.neck, TOWER.x0, -4.6, 0).map(here), y0, y1: top });
  out.push({ points: box(GALLERY.x0, GALLERY.x1, -GALLERY.z, GALLERY.z).map(here), y0: top, y1: top + GALLERY.high });
  return out;
}
/** All the ground it takes, with its foot, for whoever must keep off. */
export const SILOS_ROUND: Pt[] = box(-HALF - R - 1.3, TOWER.x1 + 0.3, -R - 1.3, R + 1.3).map(here);
/** No trees and no grass where it stands. */
export const silosGround = (): Bare[] => { const [a, , c] = SILOS_ROUND; return [{ x0: a.x, x1: c.x, z0: a.z, z1: c.z }]; };
