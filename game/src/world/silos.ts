/**
 * The cement silos by the highway: five round cells in one row, poured in one piece, with a long low gallery on top and a tower at the east end. What is left of the plant, and the highest thing in town. Pure rules, no drawing (`silosView.ts`).
 * It is built round the middle of the five cells: x runs east along the row, z south to the highway, and 0 is the top of the foot it stands on. Where it stands and how big it is was measured in the aerial photo (its shadow, its roof) and in pictures from both sides.
 */
import type { Bare } from '../land/index';
import type { Solid } from '../gun/cast';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { luck, since } from './age';
import type { Climb } from './climbs';
import { OURS } from './names';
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
const TOWN = OURS.Concrete.toUpperCase(), /** From one letter of it to the next: as far apart as the row has room for. */ STEP = Math.min(4.3, 33 / (TOWN.length - 1));
export const WORDS = [{ text: 'GLAD YOU', x: 1.2, y: 19, high: 2, step: 2.55 }, { text: 'FOUND', x: 1.2, y: 15.9, high: 2, step: 2.55 }, { text: TOWN, x: 0.6, y: 12.1, high: STEP * 0.79, step: STEP }];
const PAINT = WORDS.flatMap((w, row) => written(w.text, w.x, w.y, w.high, w.step).map((s) => ({ ...s, row })));

type Rgb = readonly [number, number, number];
/** The concrete as it was poured, on the picture of plain plaster, and the red the words were painted in. */
export const POURED = [0.68, 0.665, 0.61] as const; const RED = [0.52, 0.075, 0.035] as const;
/** So high was one day's pour, and so wide the roller the words were painted with. */
export const POUR = 2.47, STROKE = 0.27;
/** What a run leaves on the wall, as how much of each color it takes: soot and black growth, rust from a pipe or a post, and green where it stays wet. */
const SOOT: Rgb = [1, 1, 0.98], RUST: Rgb = [0.5, 0.95, 1.3], MOSS: Rgb = [1.06, 0.92, 1.14];
/** Water that runs down the wall, always from something: a post of the railing, a crack, a pipe, the lip. `at`: where along the wall, `wide` at its widest, `lean`: how far its lower end has gone sideways, `low`: how far down it comes after eighteen years, `slim`: how much of its width is left there, `dark`: how much of the light it takes in its middle; to its sides and its end it fades out. `point`: it begins narrow, and not under the whole lip. */
export type Run = { at: number; wide: number; lean: number; low: number; slim: number; dark: number; top: number; point: boolean; hue: Rgb };
/** The flat strips between the cells: where along the wall the middle of each is. The cells stand deepest there, and there it is darkest. */
const GROOVES = WALL.filter((p) => p.strip).map((p) => ({ at: (p.s + p.e) / 2, to: p.to }));
/** Where along the side to the highway a spot of the row is. */
const spotAt = (x: number) => { const p = WALL.find((q) => q.to > 0 && x >= q.a.x && x <= q.b.x)!; return p.s + ((x - p.a.x) / (p.b.x - p.a.x)) * (p.e - p.s); };
/** The stubs of pipe by each hatch on that side, from the middle of its cell: how far along, how high, how long. */
export const STUBS = [[1.1, 3.7, 0.3], [-1.6, 4.1, 0.22], [0.2, 5.2, 0.18]] as const;
/** The pipes that bring the rain down from the roof: on the side to the highway where the first two cells meet, and one on the town's side that has broken off. `x`: along the row, `from` and `to`: how high it still hangs. */
export const DRAINS = [{ x: -2 * apart + apart / 2, to: 1, y0: 0, y1: high - 0.4 }, { x: apart / 2, to: -1, y0: 17.4, y1: high - 0.4 }] as const;
export const RUNS: readonly Run[] = (() => {
  const out: Run[] = [], ask = (s: number, about: string) => luck(SILOS.x + s, SILOS.z, about);
  // the two everybody knows, on the cell at the western end
  for (const [x, wide, low, lean, dark] of [[-19.4, 1.5, 25, 2.1, 0.42], [-15.2, 2, 22, 2.3, 0.5]]) out.push({ at: spotAt(x), wide, lean, low, slim: 0.4, dark, top: high, point: true, hue: SOOT });
  WALL.forEach((p, i) => { // from every other post of the railing, mostly faint
    if (p.to < 0 || i % 2 || ask(p.s, 'post') > 0.66) return; const much = ask(p.s, 'much'), h = ask(p.s, 'hue');
    out.push({ at: p.s, wide: 0.9 + 1.5 * ask(p.s, 'wide'), lean: 1.1 * ask(p.s, 'lean') - 0.55, low: 4 + 23 * ask(p.s, 'low') ** 1.3, slim: 0.35 + 0.8 * ask(p.s, 'slim'), dark: 0.1 + 0.26 * much * much, top: high, point: true, hue: h < 0.5 ? SOOT : h < 0.8 ? RUST : MOSS });
  });
  for (let i = 0; i < 9; i++) { const x = -19 + 38 * ask(i, 'crack x'), top = 6 + 19 * ask(i, 'crack y'); out.push({ at: spotAt(x), wide: 0.8 + 0.8 * ask(i, 'crack wide'), lean: 0.3 * ask(i, 'crack lean') - 0.15, low: 3 + 7 * ask(i, 'crack low'), slim: 0.7, dark: 0.18 + 0.16 * ask(i, 'crack dark'), top, point: true, hue: i % 3 ? SOOT : RUST }); }
  for (let i = 0; i < count; i++) for (const [u, y] of STUBS) out.push({ at: spotAt(-HALF + i * apart + u), wide: 0.75, lean: 0, low: y - 0.2, slim: 1, dark: 0.34, top: y, point: true, hue: RUST });
  for (const g of GROOVES) if (g.to < 0) { // the town's side never dries: broad bands in the grooves, and black tongues beside them
    out.push({ at: g.at + 0.5 * ask(g.at, 'off') - 0.25, wide: 3.6 + 1.2 * ask(g.at, 'wide'), lean: 0.4 * ask(g.at, 'lean') - 0.2, low: high * (0.9 + 0.3 * ask(g.at, 'far')), slim: 0.8 + 0.3 * ask(g.at, 'slim'), dark: 0.5 + 0.14 * ask(g.at, 'dim'), top: high, point: false, hue: SOOT });
    for (const k of [0, 1]) if (ask(g.at + k, 'black') < 0.75) out.push({ at: g.at + (k ? 1 : -1) * (1.2 + 1.5 * ask(g.at + k, 'side')), wide: 1 + 1.2 * ask(g.at + k, 'broad'), lean: 1.2 * ask(g.at + k, 'way') - 0.6, low: 11 + 15 * ask(g.at + k, 'deep'), slim: 0.5 + 0.5 * ask(g.at + k, 'foot'), dark: 0.38 + 0.24 * ask(g.at + k, 'ink'), top: high - 0.8 - 4 * ask(g.at + k, 'start'), point: true, hue: k ? SOOT : MOSS });
  }
  { const d = DRAINS[1], p = WALL.find((q) => q.strip && q.to < 0 && Math.abs((q.a.x + q.b.x) / 2 - d.x) < 0.1)!; out.push({ at: (p.s + p.e) / 2, wide: 2.2, lean: 0.3, low: d.y0 + 1, slim: 1.2, dark: 0.55, top: d.y0, point: true, hue: MOSS }); }
  return out;
})();

const soft = (t: number) => t * t * (3 - 2 * t), hill = (v: number, a: number, b: number) => soft(Math.min(1, Math.max(0, (v - a) / (b - a))));
/** Cloudy from spot to spot, 0 to 1. */
function cloud(x: number, y: number, about: string): number { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j), n = (a: number, b: number) => luck(a, b, about); return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v; }
/** How much all the water has left at a spot of the wall, for each color: 1 is nothing. */
function washed(s: number, y: number, age: number): [number, number, number] {
  const out: [number, number, number] = [1, 1, 1], k = since(age, 0, 0.8); if (!k) return out;
  for (const [i, r] of RUNS.entries()) {
    const t = (r.top - y) / Math.min(r.top, r.low * age); if (t < 0 || t > 1 || Math.abs(s - r.at) > r.wide + Math.abs(r.lean) + 0.4) continue;
    const mid = r.at + r.lean * t * t + (cloud(y * 0.45, i, 'sway') - 0.5) * 0.5 * Math.sqrt(r.wide), w = (r.wide / 2) * (r.point ? Math.min(1, 0.3 + t * 3) : 1) * (1 - (1 - r.slim) * t) * (0.75 + 0.5 * cloud(y * 0.8, i, 'edge')), x = (s - mid) / w; if (x * x >= 1) continue;
    const dark = r.dark * k * (1 - x * x) ** 1.4 * (1 - hill(t, 0.55, 1)); for (let c = 0; c < 3; c++) out[c] *= 1 - Math.min(0.92, dark * r.hue[c]);
  }
  return out;
}
/** How light the wall is at a spot for how it was made and where it lies: each day's pour came out a little different, and where two cells meet hardly any sky gets in. */
function lies(s: number, y: number, age: number): number {
  const near = Math.min(...GROOVES.map((g) => Math.max(0, Math.abs(s - g.at) - strip / 2))), deep = 0.05 + 0.33 * age;
  return (1.03 - deep * Math.exp(-((near / 1.35) ** 1.25))) * (0.955 + 0.075 * luck(Math.min(11, Math.floor(y / POUR + 1e-6)), 7, 'pour'));
}
/** The bare wall at a spot, `up` being the way it is seen from: just over or just under a line between two pours. */
export function wallColor(p: Side, s: number, y: number, age: number, mid = y): [number, number, number] {
  const k = lies(s, mid, age), w = washed(s, y, age), low = age * (1 - hill(y, 1.5, 4.5)), crust = p.to > 0 ? low * hill(cloud(s * 0.8, y * 0.7, 'crust'), 0.45, 0.8) : 0, green = p.to < 0 ? age * (1 - hill(y, 1, 7)) * hill(cloud(s * 0.5, y * 0.35, 'green'), 0.3, 0.8) : 0, damp = 1 - 0.3 * age * hill(y, 0.2, 2.2) * (1 - hill(y, 3, 6.5)) * cloud(s * 0.6, y * 0.5, 'damp');
  return POURED.map((v, i) => { const c = v * k * w[i] * damp; return c + (([0.84, 0.83, 0.78][i] * k - c) * 0.75 * crust) + (([0.17, 0.185, 0.12][i] - c) * 0.6 * green); }) as [number, number, number];
}
/** Where the paint has come off down to the concrete: flakes with crooked edges, small ones everywhere and big ones where the water runs. */
function flakes(age: number): (Slab & { off: true })[] {
  const out: (Slab & { off: true })[] = []; if (age <= 0) return out;
  for (const [row, w] of WORDS.entries()) {
    const half = ((w.text.length - 1) * w.step + w.high * 0.74) / 2, n = Math.round(half * 2 * w.high * 1.8);
    for (let i = 0; i < n; i++) {
      const ask = (about: string) => luck(row * 1000 + i, 3, about), x = w.x - half + 2 * half * ask('flake x'), y = w.y - w.high / 2 + w.high * ask('flake y'), wet = 1 - washed(spotAt(x), y, 1)[1], r = (0.05 + 0.34 * ask('flake r') ** 2.4 + 0.5 * wet * ask('flake wet')) * age; if (ask('flake') > 0.35 + 0.35 * age + 1.5 * wet) continue;
      const ys = [-1, -0.3, 0.4, 1].map((v, k) => y + r * (1.1 + 0.9 * ask('flake tall') + 0.6 * wet) * (v + 0.3 * (ask(`flake y${k}`) - 0.5))), at = ys.map((_, k) => { const wide = [0.1, 0.45, 0.45, 0.12][k] * (0.6 + 0.9 * ask(`flake w${k}`)) * r, m = x + (ask(`flake m${k}`) - 0.5) * r * 0.9; return [m - wide, m + wide]; });
      for (let k = 1; k < ys.length; k++) out.push({ y0: ys[k - 1], y1: ys[k], l0: at[k - 1][0], r0: at[k - 1][1], l1: at[k][0], r1: at[k][1], off: true });
    }
  }
  return out;
}

/** One flat piece of the wall: which side it is on, its four corners as parts of that side's width (lower left, lower right, upper right, upper left), and the color at each. */
export type Patch = { side: number; y0: number; y1: number; at: readonly [number, number, number, number]; tints: readonly [V3, V3, V3, V3]; paint: boolean };
type V3 = [number, number, number];
/** The whole wall at this age. New, it is pale and the words are red; later they have faded, in places down to the concrete, and the water has come down over them. */
export function wallAt(age: number): Patch[] {
  const out: Patch[] = [], rows = Array.from({ length: Math.ceil(high / (POUR / 3)) - 1 }, (_, i) => ((i + 1) * POUR) / 3), off = flakes(age);
  WALL.forEach((p, side) => {
    const L = p.e - p.s, front = p.to > 0 && p.b.x - p.a.x > 1e-6 && p.a.z > 0 && p.b.z > 0, along = (x: number) => p.s + ((x - p.a.x) / (p.b.x - p.a.x)) * L, n = Math.max(1, Math.round(L / 0.5));
    const mine = (all: readonly Slab[]) => all.filter((s) => Math.max(s.r0, s.r1) > p.a.x && Math.min(s.l0, s.l1) < p.b.x).map((s) => ({ ...s, l0: along(s.l0), r0: along(s.r0), l1: along(s.l1), r1: along(s.r1) })), words: (Slab & { n?: number; row?: number; off?: true })[] = front ? [...mine(PAINT), ...mine(off)] : [], u = (s: number) => (s - p.s) / L;
    for (let k = 0; k < n; k++) {
      const a = p.s + (L * k) / n, b = p.s + (L * (k + 1)) / n, near = words.filter((w) => Math.max(w.r0, w.r1) > a && Math.min(w.l0, w.l1) < b);
      for (const c of cut<Slab & { n?: number; row?: number; off?: true }>(a, b, 0, high, near.filter((w) => w.n !== undefined || near.some((o) => o.n !== undefined && o.y0 < w.y1 && o.y1 > w.y0)), rows)) {
        const word = c.of.find((s) => s.n !== undefined), paint = !!word && !c.of.some((s) => s.off), mid = (c.y0 + c.y1) / 2, lost = word ? luck(word.n! + word.row! * 20, 1, 'letter') : 0;
        const tint = (s: number, y: number): V3 => { const bare = wallColor(p, s, y, age, mid); if (!paint) return bare; const old = Math.min(1, age * (0.3 + 0.2 * lost + 0.5 * cloud(s * 1.6, y * 1.6, 'fade'))); return bare.map((v, i) => v * ((RED[i] + (POURED[i] - RED[i]) * old * 0.6) / POURED[i])) as V3; };
        out.push({ side, y0: c.y0, y1: c.y1, at: [u(c.l0), u(c.r0), u(c.r1), u(c.l1)], tints: [tint(c.l0, c.y0), tint(c.r0, c.y0), tint(c.r1, c.y1), tint(c.l1, c.y1)], paint });
      }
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
/** The gravel round it, with an edge the grass has eaten into, wider where trucks stood: before the ramp and before the hatches. */
const YARD: Pt[] = [[-25.5, 8.6], [-18, 10.2], [-9, 9.4], [1, 10.8], [10, 9.6], [18, 10.4], [25, 9.4], [30.6, 8.2], [30.2, -5], [28.9, -8.6], [20, -8.4], [10, -9.3], [4.5, -11.6], [-5, -12.6], [-14, -11.8], [-16.5, -8.6], [-24.6, -8.3], [-26, -1]].map(([x, z]) => here({ x, z }));
/** No trees and no grass where it stands and on its gravel. */
export const silosGround = (): Bare[] => { const xs = YARD.map((p) => p.x), zs = YARD.map((p) => p.z); return [{ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), inside: (x, z) => sdPolygon({ x, z }, YARD) < 0, gravel: YARD }]; };
/** What has grown up along the edge of it. */
export const silosWeeds = (): { x: number; z: number; size: number; grows: 'bush' }[] => ([[-26.8, 6.4, 1.1], [-22, 10.6, 0.8], [-6.2, 10.8, 0.9], [5.4, 11.4, 0.7], [21.6, 10, 1.2], [31.6, 1.2, 1], [30.4, -9.4, 1.3], [14.6, -10, 0.9], [-18.2, -10, 1.2], [-25.8, -9, 1]] as const).map(([x, z, size]) => ({ ...here({ x, z }), size, grows: 'bush' }));

/** The ramp on the town's side, where sacks were loaded: a deck of concrete before a steel door in the second cell, and a slope up to it from the east. On that side the ground is over two meters higher than by the highway. `low`: how high the slope begins. */
export const DOCK = { x0: -12, x1: -4.8, z0: -9.6, top: 3.6, door: { x: -8.4, half: 1.05, high: 2.4 }, frame: { z: -6.95, wide: 0.3 }, ramp: { x1: 1.8, z1: -7, low: 2.72, n: 8 } } as const;
/** The door at the foot of the tower, on the side to the highway, with its step, and the ladder in a cage that goes up beside it to the roof of the cells. Its lowest part has been taken away. */
export const DOOR = { x: 26.4, half: 0.5, y: 1.75, high: 2.1, step: 1.1 } as const, LADDER = { x: 23.95, half: 0.23, y0: 4.6, y1: 30.8, cage: 6.8 } as const;
/** What of that can be climbed and stops you. */
export function silosTops(): (Solid & Climb)[] {
  const y0 = SILOS.y - SILOS.dig, { ramp: r, door: d, frame: f } = DOCK, put = (x0: number, x1: number, z0: number, z1: number, y: number, stair?: true) => ({ points: box(x0, x1, z0, z1).map(here), y0, y1: SILOS.y + y, ...(stair ? { stair } : {}) }), wide = (r.x1 - DOCK.x1) / r.n;
  return [put(DOCK.x0, DOCK.x1, DOCK.z0, -IN + 0.2, DOCK.top, true), ...Array.from({ length: r.n }, (_, i) => put(DOCK.x1 + i * wide, DOCK.x1 + (i + 1) * wide, DOCK.z0, r.z1, DOCK.top - ((i + 0.5) / r.n) * (DOCK.top - r.low), true)),
    ...[-1, 1].map((k) => put(d.x + k * (d.half + f.wide / 2) - f.wide / 2, d.x + k * (d.half + f.wide / 2) + f.wide / 2, f.z, -5.9, DOCK.top + d.high + 0.35)), put(DOOR.x - 0.75, DOOR.x + 0.75, TOWER.z1, TOWER.z1 + DOOR.step, DOOR.y, true)];
}
/** Broken concrete that has come off the edge of the foot and lies round it: where, how big, and how it lies. */
export const RUBBLE = Array.from({ length: 64 }, (_, i) => { const ask = (about: string) => luck(i, 11, about), t = ask('rubble t'), big = ask('rubble big') ** 3, out = 0.5 + 1.9 * ask('rubble out') ** 2; return { ...(i < 44 ? { x: -22 + 44 * t, z: Math.max(3, reach(-22 + 44 * t)) + out } : i < 54 ? { x: -23.05 - out, z: -4 + 9 * t } : { x: -13 + 15 * t, z: DOCK.z0 - 0.1 - out * 0.7 }), w: 0.14 + 0.5 * big, h: 0.1 + 0.24 * big, d: 0.12 + 0.34 * big, yaw: ask('rubble yaw') * 6, tip: 0.5 * ask('rubble tip') - 0.25 }; });
