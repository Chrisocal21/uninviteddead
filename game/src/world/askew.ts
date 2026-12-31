/** What no longer hangs or stands straight after the years: poles that lean, wires that came down, signs, gutters, pipes and shutters that hold on by one end. Which ones and how far. Pure rules, no drawing (`junk.ts`, `facade.ts` and `fronts.ts` draw it). */
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { happened, luck, type Years } from './age';
import type { Item } from './clutter';
import type { Plot } from './plots';

/** How far a pole has gone over (radians), and which way, along the ground. */
export type Lean = { by: number; x: number; z: number };
export const UPRIGHT: Lean = { by: 0, x: 1, z: 0 };
const LEANS = 0.42, LEAST = 4, MOST = 12, DEG = Math.PI / 180;
/** Where a wire sits: this far under the top of the pole, and out on its arm to both sides (m). */
export const UNDER = 0.28, ARM = [-0.92, 0.92];

/** Where a spot on a pole is that leans, from its foot: `up` along it and `across` on its arm. */
export function onPole(it: { yaw: number }, { by, x, z }: Lean, up: number, across: number) {
  const ax = across * Math.sin(it.yaw), az = across * Math.cos(it.yaw), k = ax * x + az * z, s = Math.sin(by), c = Math.cos(by), out = up * s + k * (c - 1);
  return { x: ax + x * out, y: up * c - k * s, z: az + z * out };
}
const near = (plots: Plot[], p: Pt, m = 60) => plots.filter((q) => Math.abs(q.p[0].x - p.x) < m && Math.abs(q.p[0].z - p.z) < m);
/** The poles that lean. Whichever way they go, they and their arms keep off the buildings. */
export function leansOf(poles: Item[], plots: Plot[], age: number): Map<Item, Lean> {
  const out = new Map<Item, Lean>();
  for (const it of poles) {
    if (it.kind !== 'pole' || !happened(age, luck(it.x, it.z, 'leans'), LEANS)) continue; const about = near(plots, it), by = (LEAST + (MOST - LEAST) * luck(it.x, it.z, 'how far')) * DEG, first = luck(it.x, it.z, 'which way') * Math.PI * 2;
    for (let k = 0; k < 8; k++) {
      const a = first + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (Math.PI / 4), lean = { by, x: Math.cos(a), z: Math.sin(a) };
      if ([0.35, 0.7, 1].some((h) => [0, ...(h === 1 ? ARM : [])].some((v) => { const o = onPole(it, lean, it.high * h, v); return about.some((q) => sdPolygon({ x: it.x + o.x, z: it.z + o.z }, q.p) < 0.4); }))) continue;
      out.set(it, lean); break;
    }
  }
  return out;
}

/** What became of one wire between two poles. `low`: it hangs in a loop, `sag` meters deep. `torn`: it holds on at the pole `from` and lies on the ground along `path`, from the foot of that pole. */
export type Strand = { how: 'up' } | { how: 'low'; sag: number } | { how: 'torn'; from: 0 | 1; path: Pt[]; /** How much still hangs from the other pole (m). */ stub: number };
const LOW = 0.2, TORN = 0.15;
export function strandOf(a: Item, b: Item, k: number, plots: Plot[], age: number): Strand {
  const about = `wire ${k}`, lot = luck(a.x, a.z, about); if (happened(age, lot, LOW)) return { how: 'low', sag: 3.6 + 3.2 * luck(b.x, b.z, about) };
  if (!happened(age, 1 - lot, TORN)) return { how: 'up' };
  const from = luck(a.x, a.z, `${about} end`) < 0.5 ? 0 : 1, [p, q] = from ? [b, a] : [a, b], L = Math.hypot(q.x - p.x, q.z - p.z), road = p.road ?? { x: 1, z: 0 }, wide = Math.hypot(road.x, road.z), back = Math.sign(road.z * (q.x - p.x) - road.x * (q.z - p.z)) || 1, ux = (road.z / wide) * back, uz = (-road.x / wide) * back;
  // across the road it fell over, on along it, and back a little: as much of it as there was
  const long = L * (0.55 + 0.3 * luck(p.x, p.z, about)), over = wide * (1.35 + 0.6 * luck(q.x, q.z, `${about} far`)), turn = luck(p.x, p.z, `${about} turn`) * 6, N = 16, path: Pt[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N, s = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * over + Math.sin(t * 9 + turn) * 0.5 * t, f = 0.5 + long * t * (0.35 + 0.65 * t) + Math.sin(t * 6 + turn) * 0.4 * t; path.push({ x: p.x + ux * f + (road.x / wide) * s, z: p.z + uz * f + (road.z / wide) * s }); }
  const about_ = near(plots, p, 90); return path.some((o) => about_.some((v) => sdPolygon(o, v.p) < 0.4)) ? { how: 'low', sag: 5 } : { how: 'torn', from, path, stub: 0.8 + 2.4 * luck(q.x, q.z, about) };
}

/** What holds on by one end only: of all such things on a quiet building this share, and far more where something fell. */
const LOOSE = { sign: 0.3, blade: 0.42, gutter: 0.24, pipe: 0.24, shutter: 0.24, antenna: 0.55 };
/** Did this one come loose? Not on a building somebody looked after. */
export const loose = (years: Years | undefined, x: number, z: number, what: keyof typeof LOOSE, nth = 0) => !!years && years.fate !== 'kept' && happened(years.age, luck(x, z, `${what} ${nth}`), Math.min(0.85, LOOSE[what] * (years.fate === 'fallen' ? 2.8 : 1)));
