/** Draws the boards somebody nailed over a door or a window, as old as they are: they turn gray, run with rust, split, and an end comes down with its nail hanging out. The same material as the walls, in one mesh for each opening. */
import { stepOf } from '../life/boards';
import { look } from './fronts';
import { THICK } from './inside';
import type { Kit, Look, V } from './kit';
import { boardsOf, type Way } from './ways';

const NEW: V[] = [[1, 0.88, 0.72], [0.86, 0.74, 0.6], [0.95, 0.8, 0.62]], PALE: V = [0.76, 0.87, 0.98], DARK: V = [0.38, 0.43, 0.47];
const mix = (a: V, b: V, k: number): Look => look('wood', a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
/** Three boards of each age: new, gray, weak, bad. */
const WOOD: Look[][] = [NEW.map((c) => mix(c, c, 0)), NEW.map((c) => mix(c, PALE, 0.55)), NEW.map((c, i) => mix(c, i === 1 ? DARK : PALE, 0.88)), NEW.map((c, i) => mix(c, i === 0 ? PALE : DARK, i === 0 ? 0.8 : 0.97))];
const NAIL = look('plain', 0.2, 0.2, 0.2, 0.5), RUST = look('plain', 0.24, 0.12, 0.065, 0.95), HOLE = look('plain', 0.03, 0.028, 0.025);
/** How many of them are split, and how many have an end that came down. */
const SPLIT = [0, 0.1, 0.34, 0.6], LOOSE = [0, 0, 0.3, 0.55];
const lucky = (key: string, n: number) => { let h = 2166136261 ^ n; for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** All that are up there, in the frame of the wall: `x` along it, and the room at -z. */
export function nailUp(k: Kit, w: Way) {
  const { from, to } = w.hole, z0 = -THICK - 0.025, age = stepOf(w.old);
  boardsOf(w).forEach(([y0, y1], i) => {
    const n = Math.max(1, Math.round((y1 - y0) / 0.24)), t = (y1 - y0) / n;
    for (let j = 0; j < n; j++) {
      const luck = (m: number) => lucky(w.key, i * 40 + j * 8 + m), split = luck(0) < SPLIT[age], loose = luck(1) < LOOSE[age], side = luck(2) < 0.5 ? -1 : 1, fell = loose ? (age === 3 ? 0.05 + 0.05 * luck(3) : 0.03 + 0.025 * luck(3)) : 0;
      const y = y0 + (j + 0.5) * t, off = ((i * 3 + j * 5) % 7) / 7 - 0.5, tip = off * 0.05, z = z0 - 0.004 * ((i + j) % 2) - (loose ? 0.014 : 0), wood = WOOD[age][(i + j * 2) % 3], a = from - 0.13 + off * 0.06, b = to + 0.13 + off * 0.08, ya = y - tip - (side < 0 ? fell : 0), yb = y + tip - (side > 0 ? fell : 0);
      if (split) { // along the grain, open at one end
        const gap = 0.012 + 0.02 * luck(4) + 0.008 * age, wide = luck(5) < 0.5, h = t * 0.985;
        k.beam([a, ya + h * 0.23, z], [b, yb + h * 0.23, z], 0.035, h * 0.54, wood).beam([a, ya - h * 0.27 - (wide ? gap : 0), z - 0.003], [b, yb - h * 0.27 - (wide ? 0 : gap), z - 0.003], 0.034, h * 0.44, wood);
      } else k.beam([a, ya, z], [b, yb, z], 0.035, t * 0.985, wood);
      for (const s of [-1, 1]) {
        const x = s < 0 ? from - 0.06 : to + 0.06, at = (s < 0 ? ya : yb) - 0.01, out = z - 0.024;
        if (age) k.box(x + 0.003, at - 0.05 - 0.016 * age, z - 0.0185, 0.012 + 0.004 * age, 0.04 + 0.025 * age, 0.002, RUST);
        if (loose && s === side) { k.box(x - 0.012, at + 0.012, z - 0.0185, 0.012, 0.012, 0.002, HOLE); k.beam([x, at, z - 0.016], [x + 0.012, at - 0.034, z - 0.062], 0.007, 0.007, NAIL).box(x + 0.012, at - 0.044, z - 0.066, 0.018, 0.018, 0.008, NAIL); } else k.box(x, at, out, 0.02, 0.02, 0.012, NAIL);
      }
    }
  });
}
