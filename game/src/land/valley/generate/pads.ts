/**
 * The land round the buildings, shaped as a builder would: dug away to a level strip along the wall and a bank behind it, filled up with a bank on the low side, a landing at the street door
 * and an even path to it. What each one needs comes from `world/seat.ts`; here it is only laid into the ground.
 */
import { pointInPolygon } from '../geom';
import type { Pad, Pt } from '../types';
import { near, toSegment } from './places';
import { sampleHeight, type HeightGrid } from './shape';

/** The level strip along a wall, and how steep the bank is beyond it: where the hill was dug away, and where it was filled up. */
export const DUG = { strip: 1.5, bank: 0.7 }, FILLED = { strip: 0.9, bank: 0.5 };
/** How far out from a building its ground may be shaped, and how far under its floor the ground stays (m). */
export const YARD = 15, UNDER = 0.1;
/** The landing in front of a door is level this far out (m). */
const LANDING = 1.3;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** `free`: how much of a spot is the building's to shape, 0 on streets and sidewalks and 1 away from them. */
export function shapePads(g: HeightGrid, pads: readonly Pad[], free: (c: number) => number): void {
  const { size, grid, h, cell } = g, want = new Map<number, { sum: number; weight: number; most: number }>();
  const cellAt = (p: Pt) => { const k = (v: number) => Math.min(grid - 1, Math.max(0, Math.round((v + size / 2) / cell))); return k(p.z) * grid + k(p.x); };
  for (const pad of pads) {
    const { points, floor, ring, door, dug } = pad; if (!ring) continue;
    const n = points.length, fill = pad.bank ?? FILLED.bank, cut = pad.bank ?? DUG.bank;
    // the path: level at the door, then evenly to where the street, or its sidewalk, begins
    let way: { a: Pt; ux: number; uz: number; to: number; y0: number; y1: number; half: number } | null = null;
    if (door) {
      const to = pad.way, L = to ? Math.hypot(to.x - door.x, to.z - door.z) : 0; let end = L, ux = 0, uz = 0;
      if (to && L > 0.3) { ux = (to.x - door.x) / L; uz = (to.z - door.z) / L; end = 0; while (end < L && free(cellAt({ x: door.x + ux * end, z: door.z + uz * end })) > 0.5) end += 0.3; end = Math.min(end, L); }
      way = { a: door, ux, uz, to: end, y0: door.y, y1: end > LANDING + 0.5 ? sampleHeight(g, door.x + ux * end, door.z + uz * end) : door.y, half: Math.max(door.half, pad.way?.half ?? 0) };
    }
    const around = way && way.to > 0 ? [...points, { x: way.a.x + way.ux * way.to, z: way.a.z + way.uz * way.to }] : points;
    near(size, grid, around, YARD, (c, x, z) => {
      let d = Infinity, side = 0, at = 0;
      for (let i = 0; i < n; i++) { const s = toSegment(x, z, points[i], points[(i + 1) % n]); if (s.d < d) { d = s.d; side = i; at = s.t; } }
      const inside = pointInPolygon({ x, z }, points), out = inside ? 0 : d;
      let low = -Infinity, high = Infinity, off = out;
      if (out < YARD) {
        const r = ring[side], k = at * (r.length - 1), j = Math.min(r.length - 2, Math.floor(k)), t = k - j;
        low = mix(r[j][0], r[j + 1][0], t) - fill * Math.max(0, out - FILLED.strip); high = mix(r[j][1], r[j + 1][1], t) + cut * Math.max(0, out - DUG.strip);
        if (inside && !dug) high = Math.min(high, floor - UNDER);
      }
      if (way && !inside) {
        const dx = x - way.a.x, dz = z - way.a.z, along = dx * way.ux + dz * way.uz, on = Math.min(Math.max(along, 0), way.to), e = Math.hypot(dx - way.ux * on, dz - way.uz * on);
        const y = way.to > LANDING + 0.5 ? mix(way.y0, way.y1, Math.max(0, (on - LANDING) / (way.to - LANDING))) : way.y0, over = Math.max(0, e - way.half - 0.35);
        if (e < YARD) { const a = y - fill * over, b = y + cut * over; if (over < 0.3) { low = a; high = b; } else { low = Math.max(low, a); high = Math.min(high, b); } off = Math.min(off, over); }
      }
      if (off >= YARD || (low === -Infinity && high === Infinity)) return;
      const y = low > high ? (low + high) / 2 : Math.min(high, Math.max(low, h[c])), weight = inside ? 1e6 : 1 / (0.2 + off) ** 2, share = inside ? 1 : smooth((YARD - off) / 5);
      const old = want.get(c); if (old) { old.sum += (h[c] + (y - h[c]) * share) * weight; old.weight += weight; old.most = Math.max(old.most, inside ? 1 : 0); } else want.set(c, { sum: (h[c] + (y - h[c]) * share) * weight, weight, most: inside ? 1 : 0 });
    });
  }
  for (const [c, { sum, weight, most }] of want) h[c] += (sum / weight - h[c]) * (most ? 1 : free(c));
}
