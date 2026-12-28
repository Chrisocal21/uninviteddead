/** The shop you can go into: its walls with real openings, its rooms and what stands in them. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';
import { along, type Plot, type Side } from './plots';

/** A solid box in the shop's own frame: `x` along the front, `d` into the building, `y` over the floor. */
export type Block = { what: 'wall' | 'inner' | 'counter' | 'shelf' | 'crate' | 'bench' | 'boards'; x0: number; x1: number; d0: number; d1: number; y0: number; y1: number };
export type Hole = { from: number; to: number; y0: number; y1: number };
export type Shop = {
  front: Side; W: number; D: number; floor: number; blocks: Block[];
  windows: { wall: 'front' | 'left' | 'right'; hole: Hole }[]; doors: { d: number; out: -1 | 1; hole: Hole }[];
  at(x: number, d: number): Pt; outline(b: Block): Pt[];
  /** The floor or the doorstep here, or -Infinity. */
  floorAt(x: number, z: number): number;
  roofAt(x: number, z: number, feet: number): number;
};
export const CEILING = 3.3, PARAPET = 4.35, THICK = 0.22;
/** How far a doorstep slopes out from a door (m). */
const STEP = 1.3;

/** A wall from 0 to `length` with holes in it, as pieces: [from, to, bottom, top]. */
function pierced(length: number, holes: Hole[], top: number): number[][] {
  const out: number[][] = []; let at = 0;
  for (const h of [...holes].sort((a, b) => a.from - b.from)) {
    out.push([at, h.from, 0, top]);
    if (h.y0 > 0) out.push([h.from, h.to, 0, h.y0]);
    out.push([h.from, h.to, h.y1, top]);
    at = h.to;
  }
  return [...out, [at, length, 0, top]].filter(([a, b]) => b - a > 1e-3);
}

/** `side`: which wall of the plot is the street front. */
export function shopOf(plot: Plot, side: number, groundAt: (x: number, z: number) => number): Shop {
  const front = plot.sides[side], n = plot.sides.length, W = front.L, D = Math.min(plot.sides[(side + 1) % n].L, plot.sides[(side + n - 1) % n].L);
  const at = (x: number, d: number) => along(front, x, -d), blocks: Block[] = [], mid = W / 2;
  let high = -Infinity;
  for (let x = 0; x <= W; x += 0.5) for (let d = 0; d <= D; d += 0.5) { const p = at(x, d); high = Math.max(high, groundAt(p.x, p.z)); }
  const floor = high + 0.06, T = THICK;
  const door: Hole = { from: mid - 0.65, to: mid + 0.65, y0: 0, y1: 2.2 }, back: Hole = { from: 1.1, to: 2.3, y0: 0, y1: 2.1 }, inner: Hole = { from: W - 2.6, to: W - 1.3, y0: 0, y1: 2.1 };
  const shown: Hole[] = [{ from: 0.7, to: mid - 1.1, y0: 0.7, y1: 2.5 }, { from: mid + 1.1, to: W - 0.7, y0: 0.7, y1: 2.5 }];
  const lights = [0.2, 0.36, 0.52, 0.8].map((k): Hole => ({ from: D * k - 0.6, to: D * k + 0.6, y0: 1.55, y1: 2.5 })), split = Math.min(D * 0.66, 18);
  const row = (d0: number, d1: number, holes: Hole[], top: number, what: Block['what']) => { for (const [a, b, y0, y1] of pierced(W, holes, top)) blocks.push({ what, x0: a, x1: b, d0, d1, y0, y1 }); };
  row(0, T, [door, ...shown], PARAPET, 'wall');
  row(D - T, D, [back], PARAPET, 'wall');
  row(split, split + 0.14, [inner], CEILING, 'inner');
  for (const x of [0, W - T]) for (const [a, b, y0, y1] of pierced(D, lights, PARAPET)) blocks.push({ what: 'wall', x0: x, x1: x + T, d0: a, d1: b, y0, y1 });
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, y0 = 0) => blocks.push({ what, x0, x1, d0, d1, y0, y1 });
  put('counter', W - 3.2, W - T, 3.2, 3.9, 1.05);
  for (const x of [2.1, W - 3.1]) { put('shelf', x, x + 0.6, 6, 10.2, 1.7); put('shelf', x, x + 0.6, 11.8, split - 1.6, 1.7); }
  put('shelf', T, T + 0.42, 3, split - 2, 2.1);
  put('bench', T, T + 0.8, split + 1, split + 4, 0.95);
  put('crate', W - 1.5, W - 0.5, D - 2.1, D - 1.1, 0.9); put('crate', W - 1.35, W - 0.65, D - 3, D - 2.3, 0.65); put('crate', W - 1.4, W - 0.7, D - 1.95, D - 1.25, 1.55, 0.9);
  put('boards', shown[0].from, shown[0].to, -0.12, -0.08, shown[0].y1, shown[0].y0);
  const doors: Shop['doors'] = [{ d: 0, out: -1, hole: door }, { d: D, out: 1, hole: back }];
  const into = (x: number, z: number) => { const dx = x - front.a.x, dz = z - front.a.z; return { x: dx * front.ux + dz * front.uz, d: dx * front.uz - dz * front.ux }; };
  const inside = (p: { x: number; d: number }) => p.x >= 0 && p.x <= W && p.d >= 0 && p.d <= D;
  return {
    front, W, D, floor, blocks, at, doors,
    windows: [...shown.map((hole) => ({ wall: 'front' as const, hole })), ...lights.flatMap((hole) => [{ wall: 'left' as const, hole }, { wall: 'right' as const, hole }])],
    outline: (b) => [at(b.x0, b.d0), at(b.x1, b.d0), at(b.x1, b.d1), at(b.x0, b.d1)],
    floorAt(x, z) {
      const p = into(x, z);
      if (inside(p)) return floor;
      for (const { d, out, hole } of doors) {
        const off = (p.d - d) * out;
        if (off >= 0 && off < STEP && p.x > hole.from - 0.3 && p.x < hole.to + 0.3) return Math.max(-Infinity, floor + (groundAt(x, z) - floor) * (off / STEP));
      }
      return -Infinity;
    },
    roofAt: (x, z, feet) => (feet > floor - 1 && feet < floor + CEILING && inside(into(x, z)) ? floor + CEILING : Infinity),
  };
}
