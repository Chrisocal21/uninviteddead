/** Where each road is closed off, just before the edge of the land: concrete barriers right across, striped boards with a sign, and drums on the bigger roads. Pure rules; `closuresView.ts` draws them. */
import { toSegment } from '../land/valley/generate/places';
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';
import { mulberry32 } from '../land/util/rng';
import type { Climb } from './climbs';

export type PartKind = 'barrier' | 'board' | 'drum' | 'bags';
export type Part = Climb & { kind: PartKind; x: number; z: number; yaw: number; long: number; wide: number; seed: number; /** A board that carries the words. */ sign?: true };
/** Along, across and up (m). */
export const SIZES: Record<PartKind, [long: number, wide: number, high: number]> = { barrier: [2.4, 0.56, 0.85], board: [2.4, 0.5, 1.5], drum: [0.56, 0.56, 0.95], bags: [1.5, 0.75, 0.55] };
/** The first and last place along a road a closure may stand: how far in from the edge of the land (m). You are turned back at 12. */
const OUT = 23, IN = 100;

const across = (x: number, z: number, yaw: number, [long, wide]: readonly number[]): Pt[] => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (i * long * c) / 2 + (j * wide * s) / 2, z: z - (i * long * s) / 2 + (j * wide * c) / 2 })); };
/** What stands across a road this wide: across it from the middle, towards you from the first row, and turn. */
function plan(half: number, gravel: boolean, rnd: () => number): { kind: PartKind; a: number; b: number; turn: number; sign?: true }[] {
  const out: ReturnType<typeof plan> = [], big = half > 4, reach = half + (gravel ? 1.2 : 1.8), n = Math.ceil((reach * 2) / 2.5), odd = () => rnd() - 0.5;
  for (let i = 0; i < n; i++) out.push({ kind: 'barrier', a: (i - (n - 1) / 2) * 2.5, b: odd() * 0.16, turn: odd() * 0.06 });
  if (big) { for (const s of [-1, 0, 1]) out.push({ kind: 'barrier', a: s * 3.4 + odd() * 0.4, b: -3 + odd() * 0.8, turn: odd() * 0.5 }); for (const s of [-1, 1]) out.push({ kind: 'board', a: s * 2.1, b: 2 + odd() * 0.3, turn: odd() * 0.16, sign: true }); for (const a of [-half - 0.4, half + 0.2]) out.push({ kind: 'drum', a: a + odd() * 0.4, b: 2.2 + odd(), turn: odd() * 6 }); out.push({ kind: 'drum', a: odd() * 0.6, b: 3.6, turn: odd() * 6 }, { kind: 'bags', a: half - 0.6, b: 0.95, turn: odd() * 0.3 }); }
  else { out.push({ kind: 'board', a: odd() * 0.5, b: 1.5, turn: odd() * 0.2, sign: true }); if (!gravel) out.push({ kind: 'drum', a: half - 0.1, b: 1.3 + odd() * 0.5, turn: odd() * 6 }); }
  return out;
}
/** A closure for every road that runs off the land. It moves in along the road until it is clear of `taken`: cars, houses, poles. `open`: where a road goes on to the next place. */
export function closures(roads: readonly Road[], size: number, taken: readonly Pt[][], groundAt: (x: number, z: number) => number, open: readonly Pt[] = []): Part[] {
  const all: Part[] = [];
  roads.forEach((r, i) => { for (const back of [false, true]) {
    const p = back ? [...r.points].reverse() : r.points, far = (q: Pt) => Math.max(Math.abs(q.x), Math.abs(q.z)); if (r.kind === 'track' || far(p[0]) < size / 2 - 1 || open.some((g) => Math.hypot(p[0].x - g.x, p[0].z - g.z) < 80 && p.some((q, k) => k > 0 && toSegment(g.x, g.z, p[k - 1], q).d < 5))) continue;
    let best: Part[] | null = null;
    walk: for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k], L = Math.hypot(b.x - a.x, b.z - a.z); for (let m = 0; m < L; m += 1) {
      const at = { x: a.x + ((b.x - a.x) * m) / L, z: a.z + ((b.z - a.z) * m) / L }; if (far(at) > size / 2 - OUT) continue; if (far(at) < size / 2 - IN) break walk;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z), c = Math.cos(yaw), s = Math.sin(yaw), rnd = mulberry32(901 + i * 2 + Number(back)); // it faces in, towards you
      const set = plan(r.half, r.kind === 'gravel', rnd).map(({ kind, a: u, b: v, turn, sign }): Part => {
        const x = at.x + u * c + v * s, z = at.z - u * s + v * c, points = across(x, z, yaw + turn, SIZES[kind]), low = Math.min(groundAt(x, z), ...points.map((q) => groundAt(q.x, q.z)));
        return { kind, x, z, yaw: yaw + turn, long: SIZES[kind][0], wide: SIZES[kind][1], y0: low - 0.04, y1: low + SIZES[kind][2], points, seed: Math.floor(rnd() * 1e6), ...(sign ? { sign } : {}) };
      });
      best ??= set; if (set.every((q) => far(q) < size / 2 - 14 && taken.every((t) => Math.hypot(t[0].x - q.x, t[0].z - q.z) > 60 || (sdPolygon(q, t) > q.long / 2 + 0.3 && t.every((e) => sdPolygon(e, q.points) > 0.2))))) { best = set; break walk; }
    } }
    if (best) all.push(...best);
  } });
  return all;
}
