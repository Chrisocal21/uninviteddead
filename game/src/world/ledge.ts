/**
 * Rock that a road was cut through: it stands beside the road in steps, block on block, each a bit further back than the one under it. Pure rules, no drawing: which blocks there are, and what stops you (`schoolView.ts` draws them).
 * The land goes on under it as it is. The top row lies back until the land comes up to it, so no gap shows behind.
 */
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { luck } from './age';

/** One stretch of it, along its foot, the bank to the right-hand side of who walks that way (x east, z south). `top`: how high it stands over the floor of the house there. `lean`: how far it goes back on each meter up. */
export type Ledge = readonly { x: number; z: number; top: number; lean: number }[];
/** One block: its four corners from above (front left and right, seen from the road, then back right and left), its foot, and how high it is in front and at its back. `last`: nothing stands on it. `open`: the land behind it is lower, so one sees its back. `lot`: its number, for its color and its corners. */
export type Block = { points: [Pt, Pt, Pt, Pt]; y0: number; y1: number; y2: number; last: boolean; open: boolean; lot: number };
/** How high a step is (m), and how far a block lies in under the next one. */
const STEP = 1.12, UNDER = 1.9;
type Land = (x: number, z: number) => number;

/** Where one is after `s` meters along the foot, and what holds there (`nx`, `nz`: into the bank). */
export function along(l: Ledge, s: number) {
  let i = 1, left = s; for (; i < l.length - 1; i++) { const d = Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z); if (left <= d) break; left -= d; }
  const a = l[i - 1], b = l[i], d = Math.hypot(b.x - a.x, b.z - a.z), t = Math.min(1, Math.max(0, left / d)), mix = (p: number, q: number) => p + (q - p) * t; return { x: mix(a.x, b.x), z: mix(a.z, b.z), top: mix(a.top, b.top), lean: mix(a.lean, b.lean), nx: (b.z - a.z) / d, nz: -(b.x - a.x) / d };
}
export const longOf = (l: Ledge) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - l[i].x, p.z - l[i].z), 0);

/** All blocks of a stretch. */
export function blocksOf(l: Ledge, groundAt: Land, floor: number): Block[] {
  const out: Block[] = [], long = longOf(l), dice = (r: number, k: number, about: string) => luck(l[0].x * 10 + r * 31.7, l[0].z + k * 5.3, about);
  for (let r = 0; r < 9; r++) {
    let s = r * -0.7, k = 0; while (s < long - 0.35) {
      const wide = 1.35 + dice(r, k, 'wide') * 1.75, a = Math.max(0, s), b = Math.min(long, s + wide); s += wide; k++; if (b - a < 0.5) continue;
      const mid = along(l, (a + b) / 2), foot = groundAt(mid.x, mid.z), high = floor + mid.top - foot, rows = Math.max(1, Math.round(high / STEP)), step = high / rows; if (r >= rows) continue;
      const lot = Math.floor(dice(r, k, 'lot') * 9973), last = r === rows - 1, y1 = foot + (r + 1) * step + (dice(r, k, 'up') - 0.45) * (last ? 0.5 : 0.24), off = r * step * mid.lean + (dice(r, k, 'back') - 0.5) * 0.34, turn = (dice(r, k, 'turn') - 0.5) * 0.3;
      const at = (t: number, o: number): Pt => { const p = along(l, t); return { x: p.x + p.nx * o, z: p.z + p.nz * o }; }, front = [at(a - 0.04, off - turn), at(b + 0.04, off + turn)] as const;
      if (Math.min(...[a, (a + b) / 2, b].map((t) => { const p = at(t, off + 0.15); return groundAt(p.x, p.z); })) > y1 - 0.05) continue; // the land is over it
      // the top row goes back, and down a little, till it meets the land
      let deep = UNDER, open = false; if (last) { open = true; for (deep = 1.2; deep < 3.7; deep += 0.4) { const p = [a, (a + b) / 2, b].map((t) => at(t, off + deep)); if (Math.min(...p.map((q) => groundAt(q.x, q.z))) > y1 - 0.2 - deep * 0.36) { open = false; break; } } if (open) deep = 2 + dice(r, k, 'deep') * 0.8; }
      const y2 = !last ? y1 : open ? y1 - 0.5 : Math.min(y1 + 0.25, ...[a, b].map((t) => { const p = at(t, off + deep); return groundAt(p.x, p.z) - 0.1; })); out.push({ points: [front[0], front[1], at(b + 0.04, off + deep), at(a - 0.04, off + deep)], y0: Math.min(foot, groundAt(front[0].x, front[0].z), groundAt(front[1].x, front[1].z)) + r * step - 0.5, y1, y2, last, open, lot });
    }
  }
  return out;
}
/** What stops you there: each block. */
export const ledgeSolids = (blocks: readonly Block[]): Solid[] => blocks.map((b) => ({ points: [...b.points], y0: b.y0, y1: Math.max(b.y1, b.y2) }));
